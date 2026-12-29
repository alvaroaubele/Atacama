#!/usr/bin/env python3
"""
Atacama Geoglyph Discovery — Dual-Sensor, Multi-Zoom Adversarial Verification Packet Builder.

For any proposed (lat, lon), generates a 6-panel verification board across:
  - Google Satellite: z16 wide context (~1.2 km), z18 raw (~280 m), z19 CLAHE micro-detail (~140 m)
  - Esri World Imagery: z16 wide context, z18 raw, z18 CLAHE enhanced
and computes exact spatial distances against data/known_geoglyphs.json.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tile_engine import (
    crop_centered,
    draw_scalebar_and_crosshair,
    enhance_clahe,
    fetch_mosaic,
    google_maps_url,
    haversine_m,
)


def build_verification_packet(
    lat: float,
    lon: float,
    candidate_id: str,
    out_dir: Path,
    catalog_path: Path,
) -> Dict[str, Any]:
    cand_dir = out_dir / candidate_id
    cand_dir.mkdir(parents=True, exist_ok=True)

    # 1. Check exclusion catalog
    sites = json.loads(catalog_path.read_text()).get("sites", []) if catalog_path.exists() else []
    dists = []
    for s in sites:
        d = haversine_m(lat, lon, s["lat"], s["lon"])
        dists.append(
            {
                "id": s["id"],
                "name": s["name"],
                "distance_m": round(d, 1),
                "exclusion_radius_m": s.get("exclusion_radius_m", 2000),
                "inside_exclusion": d <= s.get("exclusion_radius_m", 2000),
            }
        )
    dists.sort(key=lambda x: x["distance_m"])
    nearest_3 = dists[:3]
    excluded = any(x["inside_exclusion"] for x in nearest_3)

    # 2. Fetch dual-sensor, multi-zoom imagery
    g16_img, g16_meta = fetch_mosaic(lat, lon, 16, radius=1, source="google")
    g18_img, g18_meta = fetch_mosaic(lat, lon, 18, radius=1, source="google")
    g19_img, g19_meta = fetch_mosaic(lat, lon, 19, radius=1, source="google")

    e16_img, e16_meta = fetch_mosaic(lat, lon, 16, radius=1, source="esri")
    e18_img, e18_meta = fetch_mosaic(lat, lon, 18, radius=1, source="esri")

    panel_sz = 512
    # Esri World Imagery max native zoom in remote Atacama is often z17; z18 returns
    # a flat gray "Map data not yet available" placeholder tile. Detect & fallback cleanly.
    import numpy as np
    e18_crop_test = crop_centered(e18_img, e18_meta, panel_sz)
    e18_arr = np.array(e18_crop_test)
    # Gray placeholder has near-zero color saturation across almost all pixels
    sat_spread = float(np.mean(np.max(e18_arr, axis=2) - np.min(e18_arr, axis=2)))
    if sat_spread < 3.5:
        e17_img, e17_meta = fetch_mosaic(lat, lon, 17, radius=1, source="esri")
        # Crop 256x256 at z17 (= exact same ground footprint as 512x512 at z18) and upscale
        e_base = crop_centered(e17_img, e17_meta, panel_sz // 2).resize(
            (panel_sz, panel_sz), Image.Resampling.LANCZOS
        )
        e_mpp = e17_meta["mpp"] / 2.0
        e_zoom_label = "z17->z18"
    else:
        e_base = e18_crop_test
        e_mpp = e18_meta["mpp"]
        e_zoom_label = "z18"

    p_g16 = draw_scalebar_and_crosshair(
        crop_centered(g16_img, g16_meta, panel_sz),
        g16_meta["mpp"],
        label=f"{candidate_id} | GOOGLE z16 Context",
        draw_crosshair=True,
    )
    p_g18_raw = draw_scalebar_and_crosshair(
        crop_centered(g18_img, g18_meta, panel_sz),
        g18_meta["mpp"],
        label=f"{candidate_id} | GOOGLE z18 Raw",
        draw_crosshair=False,
    )
    p_g19_clahe = draw_scalebar_and_crosshair(
        enhance_clahe(crop_centered(g19_img, g19_meta, panel_sz), clip_limit=3.0),
        g19_meta["mpp"],
        label=f"{candidate_id} | GOOGLE z19 CLAHE",
        draw_crosshair=False,
    )

    p_e16 = draw_scalebar_and_crosshair(
        crop_centered(e16_img, e16_meta, panel_sz),
        e16_meta["mpp"],
        label=f"{candidate_id} | ESRI z16 Context",
        draw_crosshair=True,
    )
    p_e18_raw = draw_scalebar_and_crosshair(
        e_base,
        e_mpp,
        label=f"{candidate_id} | ESRI {e_zoom_label} Raw",
        draw_crosshair=False,
    )
    p_e18_clahe = draw_scalebar_and_crosshair(
        enhance_clahe(e_base, clip_limit=3.0),
        e_mpp,
        label=f"{candidate_id} | ESRI {e_zoom_label} CLAHE",
        draw_crosshair=False,
    )

    # Save individual clean high-res panels
    p_g16.save(cand_dir / "google_z16_context.png")
    p_g18_raw.save(cand_dir / "google_z18_raw.png")
    p_g19_clahe.save(cand_dir / "google_z19_clahe.png")
    p_e18_raw.save(cand_dir / "esri_z18_raw.png")
    p_e18_clahe.save(cand_dir / "esri_z18_clahe.png")

    # Assemble 3x2 diagnostic verification board
    pad = 8
    header_h = 38
    board_w = 3 * panel_sz + 4 * pad
    board_h = header_h + 2 * panel_sz + 3 * pad
    board = Image.new("RGB", (board_w, board_h), (16, 18, 22))
    draw = ImageDraw.Draw(board)
    status_txt = "WARNING: INSIDE KNOWN EXCLUSION" if excluded else "OUTSIDE KNOWN EXCLUSION BUFFERS"
    header_col = (255, 100, 100) if excluded else (120, 255, 175)
    nearest_str = f"Nearest known: {nearest_3[0]['name']} ({nearest_3[0]['distance_m']} m)" if nearest_3 else ""
    draw.text(
        (14, 11),
        f"{candidate_id}  |  {lat:.6f}, {lon:.6f}  |  {status_txt}  |  {nearest_str}",
        fill=header_col,
    )

    panels = [
        (0, 0, p_g16),
        (1, 0, p_g18_raw),
        (2, 0, p_g19_clahe),
        (0, 1, p_e16),
        (1, 1, p_e18_raw),
        (2, 1, p_e18_clahe),
    ]
    for col, row, im in panels:
        x = pad + col * (panel_sz + pad)
        y = header_h + pad + row * (panel_sz + pad)
        board.paste(im, (x, y))

    board_path = cand_dir / "verification_board.png"
    board.save(board_path)

    packet = {
        "candidate_id": candidate_id,
        "lat": round(lat, 6),
        "lon": round(lon, 6),
        "maps_url_550m": google_maps_url(lat, lon, 550),
        "maps_url_250m": google_maps_url(lat, lon, 250),
        "inside_known_exclusion": excluded,
        "nearest_known_sites": nearest_3,
        "mpp_z18": round(g18_meta["mpp"], 3),
        "mpp_z19": round(g19_meta["mpp"], 3),
        "board_path": str(board_path),
        "panels": {
            "google_z16_context": str(cand_dir / "google_z16_context.png"),
            "google_z18_raw": str(cand_dir / "google_z18_raw.png"),
            "google_z19_clahe": str(cand_dir / "google_z19_clahe.png"),
            "esri_z18_raw": str(cand_dir / "esri_z18_raw.png"),
            "esri_z18_clahe": str(cand_dir / "esri_z18_clahe.png"),
        },
    }
    (cand_dir / "packet.json").write_text(json.dumps(packet, indent=2))
    return packet


def main() -> None:
    parser = argparse.ArgumentParser(description="Build dual-sensor multi-zoom verification packet.")
    parser.add_argument("--lat", type=float, required=True)
    parser.add_argument("--lon", type=float, required=True)
    parser.add_argument("--id", type=str, required=True)
    parser.add_argument(
        "--out-dir",
        type=str,
        default=str(Path(__file__).resolve().parent.parent / "discoveries" / "verification"),
    )
    parser.add_argument(
        "--catalog",
        type=str,
        default=str(Path(__file__).resolve().parent.parent / "data" / "known_geoglyphs.json"),
    )
    args = parser.parse_args()

    pkt = build_verification_packet(
        lat=args.lat,
        lon=args.lon,
        candidate_id=args.id,
        out_dir=Path(args.out_dir),
        catalog_path=Path(args.catalog),
    )
    print(json.dumps(pkt, indent=2))


if __name__ == "__main__":
    main()
