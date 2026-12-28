#!/usr/bin/env python3
"""
Atacama Geoglyph Discovery — High-Speed Corridor Scanner & Contact-Sheet Builder.

Fetches multi-tile mosaics along a corridor or around a waypoint at z=17 (~1.1 m/px),
computes computer-vision anomaly scores (local high-contrast scraped/piled patches +
geometric line/contour density while down-weighting flat sterile sand), and outputs:
  1. Numbered diagnostic contact sheet (CLAHE-enhanced crops with exact lat/lon & cell ID)
  2. JSON index mapping every cell ID to exact WGS84 coordinates & Google Maps URL.

Agents visually inspect the contact sheet via view_file, pick promising cell IDs,
and then zoom in with verify_candidate.py at z=18/z=19 across Google + Esri.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tile_engine import (
    enhance_clahe,
    fetch_mosaic,
    google_maps_url,
    haversine_m,
    pixel_to_latlon,
)


def score_patch(patch_rgb: np.ndarray) -> Dict[str, float]:
    """
    Heuristic archaeomorphological pre-filter score (0..100).
    Rewards:
      - Moderate-to-high local tonal contrast (dark desert varnish + pale scraped substrate)
      - Compact structured contours / geometric edges (circles, rhomboids, stepped shapes, straight lines)
    Penalizes:
      - Flat featureless salt flats / sand sheets (very low variance)
      - Extreme urban/road clutter (excessive dense edge noise)
    """
    gray = cv2.cvtColor(patch_rgb, cv2.COLOR_RGB2GRAY)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    eq = clahe.apply(gray)

    std_raw = float(np.std(gray))
    if std_raw < 7.0:
        return {"score": 0.0, "std": std_raw, "lines": 0.0, "blobs": 0.0}

    # Multi-scale Difference of Gaussians highlights 4-35 px scraped/piled motifs
    g1 = cv2.GaussianBlur(eq, (5, 5), 1.0)
    g2 = cv2.GaussianBlur(eq, (21, 21), 5.0)
    dog = cv2.absdiff(g1, g2)
    dog_energy = float(np.mean(dog > 24))

    # Straight geometric line segments (HoughLinesP)
    edges = cv2.Canny(g1, 45, 130)
    edge_density = float(np.mean(edges > 0))
    lines = cv2.HoughLinesP(
        edges, rho=1, theta=np.pi / 180, threshold=28, minLineLength=16, maxLineGap=6
    )
    n_lines = 0 if lines is None else len(lines)

    # Compact high-contrast blobs (potential zoomorphic/anthropomorphic/geometric panels)
    _, thresh_hi = cv2.threshold(dog, 28, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(thresh_hi, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    mid_blobs = sum(1 for c in contours if 25 <= cv2.contourArea(c) <= 4500)

    # Penalty if overly noisy (steep rocky talus/urban)
    clutter_penalty = max(0.0, (edge_density - 0.16) * 220.0)
    raw_score = (
        min(35.0, std_raw * 0.9)
        + min(30.0, dog_energy * 260.0)
        + min(20.0, n_lines * 1.4)
        + min(25.0, mid_blobs * 1.2)
        - clutter_penalty
    )
    return {
        "score": round(max(0.0, min(100.0, raw_score)), 2),
        "std": round(std_raw, 2),
        "lines": float(n_lines),
        "blobs": float(mid_blobs),
    }


def load_known_sites(catalog_path: Path) -> List[Dict[str, Any]]:
    if not catalog_path.exists():
        return []
    return json.loads(catalog_path.read_text()).get("sites", [])


def nearest_known_site(lat: float, lon: float, sites: List[Dict[str, Any]]) -> Tuple[str, float, bool]:
    best_name, best_dist, excluded = "none", 1e9, False
    for s in sites:
        d = haversine_m(lat, lon, s["lat"], s["lon"])
        if d < best_dist:
            best_dist = d
            best_name = s["name"]
            excluded = d <= s.get("exclusion_radius_m", 2000)
    return best_name, round(best_dist, 1), excluded


def scan_area(
    lat: float,
    lon: float,
    z: int,
    radius: int,
    source: str,
    patch_px: int,
    stride_px: int,
    top_k: int,
    out_dir: Path,
    tag: str,
    catalog_path: Path,
) -> Dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    mosaic, meta = fetch_mosaic(lat, lon, z, radius=radius, source=source)
    mosaic_enh = enhance_clahe(mosaic, clip_limit=2.8, grid=8)
    arr = np.array(mosaic)

    known_sites = load_known_sites(catalog_path)
    patches: List[Dict[str, Any]] = []
    w, h = mosaic.size

    for y in range(0, h - patch_px + 1, stride_px):
        for x in range(0, w - patch_px + 1, stride_px):
            crop_arr = arr[y : y + patch_px, x : x + patch_px]
            metrics = score_patch(crop_arr)
            c_lat, c_lon = pixel_to_latlon(x + patch_px / 2.0, y + patch_px / 2.0, meta)
            k_name, k_dist, k_excl = nearest_known_site(c_lat, c_lon, known_sites)
            patches.append(
                {
                    "x": x,
                    "y": y,
                    "lat": round(c_lat, 6),
                    "lon": round(c_lon, 6),
                    "maps_url": google_maps_url(c_lat, c_lon, 500),
                    "nearest_known": k_name,
                    "nearest_known_m": k_dist,
                    "inside_exclusion": k_excl,
                    **metrics,
                }
            )

    # Sort descending by anomaly score, preferring non-excluded patches
    patches.sort(key=lambda p: (not p["inside_exclusion"], p["score"]), reverse=True)
    selected = patches[:top_k]

    # Render numbered contact sheet (4 columns)
    cols = 4
    rows = max(1, math.ceil(len(selected) / cols))
    cell_w, cell_h = 280, 304
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (18, 18, 22))
    draw = ImageDraw.Draw(sheet)

    indexed: List[Dict[str, Any]] = []
    for idx, p in enumerate(selected, start=1):
        r = (idx - 1) // cols
        c = (idx - 1) % cols
        ox, oy = c * cell_w, r * cell_h
        crop = mosaic_enh.crop((p["x"], p["y"], p["x"] + patch_px, p["y"] + patch_px)).resize(
            (cell_w - 8, cell_w - 8), Image.Resampling.LANCZOS
        )
        sheet.paste(crop, (ox + 4, oy + 4))
        label = f"#{idx:02d} S={p['score']:.0f} ({p['lat']:.4f},{p['lon']:.4f})"
        draw.rectangle([ox + 4, oy + cell_w - 2, ox + cell_w - 4, oy + cell_h - 2], fill=(24, 24, 30))
        color = (255, 110, 110) if p["inside_exclusion"] else (130, 255, 170)
        draw.text((ox + 8, oy + cell_w + 4), label, fill=color)
        indexed.append({"cell_id": idx, **p})

    sheet_path = out_dir / f"{tag}_contact_sheet.png"
    mosaic_path = out_dir / f"{tag}_overview_clahe.png"
    index_path = out_dir / f"{tag}_index.json"

    sheet.save(sheet_path)
    # Save downscaled overview for quick terrain/corridor context
    overview = mosaic_enh.resize((min(1024, w), min(1024, h)), Image.Resampling.LANCZOS)
    overview.save(mosaic_path)

    payload = {
        "tag": tag,
        "center": {"lat": lat, "lon": lon},
        "zoom": z,
        "radius": radius,
        "source": source,
        "mpp": round(meta["mpp"], 3),
        "coverage_m": round(w * meta["mpp"], 1),
        "contact_sheet": str(sheet_path),
        "overview": str(mosaic_path),
        "cells": indexed,
    }
    index_path.write_text(json.dumps(payload, indent=2))
    return payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Scan a desert area and produce a contact sheet.")
    parser.add_argument("--lat", type=float, required=True)
    parser.add_argument("--lon", type=float, required=True)
    parser.add_argument("--zoom", type=int, default=17)
    parser.add_argument("--radius", type=int, default=2, help="2 => 5x5 tiles (~1.4km x 1.4km at z17)")
    parser.add_argument("--source", choices=["google", "esri"], default="google")
    parser.add_argument("--patch-px", type=int, default=256)
    parser.add_argument("--stride-px", type=int, default=192)
    parser.add_argument("--top-k", type=int, default=16)
    parser.add_argument("--out-dir", type=str, required=True)
    parser.add_argument("--tag", type=str, required=True)
    parser.add_argument(
        "--catalog",
        type=str,
        default=str(Path(__file__).resolve().parent.parent / "data" / "known_geoglyphs.json"),
    )
    args = parser.parse_args()

    res = scan_area(
        lat=args.lat,
        lon=args.lon,
        z=args.zoom,
        radius=args.radius,
        source=args.source,
        patch_px=args.patch_px,
        stride_px=args.stride_px,
        top_k=args.top_k,
        out_dir=Path(args.out_dir),
        tag=args.tag,
        catalog_path=Path(args.catalog),
    )
    print(json.dumps({k: v for k, v in res.items() if k != "cells"}, indent=2))
    print(f"Top 5 cells saved to {args.out_dir}/{args.tag}_index.json")
    for c in res["cells"][:5]:
        print(f"  #{c['cell_id']:02d} score={c['score']} ({c['lat']}, {c['lon']}) nearest_known={c['nearest_known']} ({c['nearest_known_m']}m)")


if __name__ == "__main__":
    main()
