#!/usr/bin/env python3
"""
Atacama Geoglyph Discovery — Calibrated Dual-Sensor Satellite Tile Engine.

Provides exact Web Mercator (EPSG:3857) <-> WGS84 (EPSG:4326) projection,
multi-threaded tile fetching from Google Satellite and Esri World Imagery,
CLAHE local contrast enhancement, calibrated scale bars, and Google Maps URLs.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import io
import json
import math
import os
import urllib.request
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

EARTH_RADIUS_M = 6378137.0
TILE_SIZE = 256
USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
)


def latlon_to_tile_xy(lat: float, lon: float, z: int) -> Tuple[float, float]:
    """Convert WGS84 (lat, lon) to fractional Web Mercator tile coordinates."""
    lat_rad = math.radians(lat)
    n = 2.0 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return x, y


def tile_xy_to_latlon(x: float, y: float, z: int) -> Tuple[float, float]:
    """Convert fractional Web Mercator tile coordinates to WGS84 (lat, lon)."""
    n = 2.0 ** z
    lon = x / n * 360.0 - 180.0
    lat_rad = math.atan(math.sinh(math.pi * (1.0 - 2.0 * y / n)))
    lat = math.degrees(lat_rad)
    return lat, lon


def meters_per_pixel(lat: float, z: int) -> float:
    """Ground sample distance (meters/pixel) at given latitude and zoom level."""
    return 156543.03392 * math.cos(math.radians(lat)) / (2.0 ** z)


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in meters between two WGS84 points."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2.0 * EARTH_RADIUS_M * math.asin(min(1.0, math.sqrt(a)))


def google_maps_url(lat: float, lon: float, span_m: int = 500) -> str:
    """Return a Google Maps satellite deep-link zoomed to ~span_m meters."""
    return f"https://www.google.com/maps/@{lat:.6f},{lon:.6f},{span_m}m/data=!3m1!1e3"


def fetch_single_tile(
    tx: int, ty: int, z: int, source: str = "google", timeout: float = 10.0
) -> Image.Image:
    """Fetch a single 256x256 RGB satellite tile from Google or Esri."""
    if source == "google":
        server = (tx + ty) % 4
        url = f"https://mt{server}.google.com/vt/lyrs=s&x={tx}&y={ty}&z={z}"
    elif source == "esri":
        url = (
            f"https://server.arcgisonline.com/ArcGIS/rest/services/"
            f"World_Imagery/MapServer/tile/{z}/{ty}/{tx}"
        )
    else:
        raise ValueError(f"Unsupported tile source: {source}")

    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
    return Image.open(io.BytesIO(data)).convert("RGB")


def fetch_mosaic(
    lat: float,
    lon: float,
    z: int,
    radius: int = 1,
    source: str = "google",
    max_workers: int = 12,
) -> Tuple[Image.Image, Dict[str, float]]:
    """
    Fetch a (2*radius+1) x (2*radius+1) tile mosaic centered on the tile containing (lat, lon).

    Returns (PIL.Image, metadata dict) where metadata enables exact pixel<->latlon conversion.
    """
    cx, cy = latlon_to_tile_xy(lat, lon, z)
    tx0, ty0 = int(math.floor(cx)), int(math.floor(cy))
    grid_w = 2 * radius + 1
    canvas = Image.new("RGB", (grid_w * TILE_SIZE, grid_w * TILE_SIZE))

    coords = [
        (dx, dy, tx0 + dx, ty0 + dy)
        for dy in range(-radius, radius + 1)
        for dx in range(-radius, radius + 1)
    ]

    def _job(item: Tuple[int, int, int, int]) -> Tuple[int, int, Image.Image]:
        dx, dy, tx, ty = item
        tile = fetch_single_tile(tx, ty, z, source=source)
        return dx, dy, tile

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        for dx, dy, tile in pool.map(_job, coords):
            canvas.paste(tile, ((dx + radius) * TILE_SIZE, (dy + radius) * TILE_SIZE))

    origin_tx = tx0 - radius
    origin_ty = ty0 - radius
    nw_lat, nw_lon = tile_xy_to_latlon(origin_tx, origin_ty, z)
    se_lat, se_lon = tile_xy_to_latlon(origin_tx + grid_w, origin_ty + grid_w, z)
    center_px = (cx - origin_tx) * TILE_SIZE
    center_py = (cy - origin_ty) * TILE_SIZE

    meta = {
        "source": source,
        "z": z,
        "radius": radius,
        "origin_tx": origin_tx,
        "origin_ty": origin_ty,
        "width_px": canvas.width,
        "height_px": canvas.height,
        "center_lat": lat,
        "center_lon": lon,
        "center_px": center_px,
        "center_py": center_py,
        "nw_lat": nw_lat,
        "nw_lon": nw_lon,
        "se_lat": se_lat,
        "se_lon": se_lon,
        "mpp": meters_per_pixel(lat, z),
    }
    return canvas, meta


def pixel_to_latlon(px: float, py: float, meta: Dict[str, float]) -> Tuple[float, float]:
    """Convert pixel coordinates inside a fetch_mosaic image to exact WGS84 (lat, lon)."""
    tx = meta["origin_tx"] + px / TILE_SIZE
    ty = meta["origin_ty"] + py / TILE_SIZE
    return tile_xy_to_latlon(tx, ty, int(meta["z"]))


def enhance_clahe(img: Image.Image, clip_limit: float = 3.0, grid: int = 8) -> Image.Image:
    """Apply LAB-space CLAHE local contrast enhancement to highlight subtle desert geoglyphs."""
    rgb = np.array(img)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=(grid, grid))
    l_enh = clahe.apply(l_ch)
    merged = cv2.merge([l_enh, a_ch, b_ch])
    out = cv2.cvtColor(merged, cv2.COLOR_LAB2RGB)
    return Image.fromarray(out)


def crop_centered(
    img: Image.Image,
    meta: Dict[str, float],
    crop_size: int = 512,
    center_px: Optional[float] = None,
    center_py: Optional[float] = None,
) -> Image.Image:
    """Extract a square crop centered on (center_px, center_py) or the mosaic target coordinate."""
    cpx = meta["center_px"] if center_px is None else center_px
    cpy = meta["center_py"] if center_py is None else center_py
    half = crop_size // 2
    x0 = max(0, min(img.width - crop_size, int(round(cpx - half))))
    y0 = max(0, min(img.height - crop_size, int(round(cpy - half))))
    return img.crop((x0, y0, x0 + crop_size, y0 + crop_size))


def draw_scalebar_and_crosshair(
    img: Image.Image,
    mpp: float,
    label: str = "",
    draw_crosshair: bool = True,
) -> Image.Image:
    """Overlay a calibrated metric scale bar, North indicator, and optional target reticle."""
    out = img.copy()
    draw = ImageDraw.Draw(out)
    w, h = out.size

    if draw_crosshair:
        cx, cy = w // 2, h // 2
        r = 14
        gap = 6
        color = (255, 70, 70)
        draw.line([(cx - r, cy), (cx - gap, cy)], fill=color, width=2)
        draw.line([(cx + gap, cy), (cx + r, cy)], fill=color, width=2)
        draw.line([(cx, cy - r), (cx, cy - gap)], fill=color, width=2)
        draw.line([(cx, cy + gap), (cx, cy + r)], fill=color, width=2)

    # Pick a clean metric scale bar length targeting ~20% of image width
    target_m = w * 0.22 * mpp
    nice_lengths = [10, 20, 25, 50, 100, 200, 250, 500, 1000]
    bar_m = min(nice_lengths, key=lambda v: abs(v - target_m))
    bar_px = max(20, int(round(bar_m / mpp)))

    pad = 14
    y_bar = h - pad
    x_start = pad
    x_end = x_start + bar_px
    draw.rectangle([x_start - 4, y_bar - 18, x_end + 8, y_bar + 6], fill=(0, 0, 0))
    draw.line([(x_start, y_bar), (x_end, y_bar)], fill=(255, 255, 255), width=3)
    draw.line([(x_start, y_bar - 5), (x_start, y_bar + 2)], fill=(255, 255, 255), width=2)
    draw.line([(x_end, y_bar - 5), (x_end, y_bar + 2)], fill=(255, 255, 255), width=2)
    draw.text((x_start + 2, y_bar - 16), f"{bar_m} m", fill=(255, 255, 255))

    # North arrow top-right
    nx, ny = w - 24, 24
    draw.rectangle([nx - 12, ny - 14, nx + 12, ny + 18], fill=(0, 0, 0))
    draw.polygon([(nx, ny - 10), (nx - 6, ny + 4), (nx + 6, ny + 4)], fill=(255, 255, 255))
    draw.text((nx - 4, ny + 5), "N", fill=(255, 255, 255))

    if label:
        draw.rectangle([pad - 4, pad - 4, min(w - 44, pad + len(label) * 6 + 10), pad + 14], fill=(0, 0, 0))
        draw.text((pad, pad - 2), label, fill=(255, 255, 180))

    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch calibrated satellite tile mosaics.")
    parser.add_argument("--lat", type=float, required=True)
    parser.add_argument("--lon", type=float, required=True)
    parser.add_argument("--zoom", type=int, default=18)
    parser.add_argument("--radius", type=int, default=1)
    parser.add_argument("--source", choices=["google", "esri"], default="google")
    parser.add_argument("--clahe", action="store_true")
    parser.add_argument("--crop", type=int, default=0, help="Centered crop size in px (0=full mosaic)")
    parser.add_argument("--out", type=str, required=True)
    args = parser.parse_args()

    img, meta = fetch_mosaic(args.lat, args.lon, args.zoom, radius=args.radius, source=args.source)
    if args.crop > 0:
        img = crop_centered(img, meta, crop_size=args.crop)
    if args.clahe:
        img = enhance_clahe(img)
    img = draw_scalebar_and_crosshair(
        img,
        meta["mpp"],
        label=f"{args.source.upper()} z{args.zoom} | {args.lat:.5f}, {args.lon:.5f}",
        draw_crosshair=(args.crop > 0),
    )
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    img.save(args.out)
    print(json.dumps({**meta, "out": args.out, "maps_url": google_maps_url(args.lat, args.lon)}, indent=2))


if __name__ == "__main__":
    main()
