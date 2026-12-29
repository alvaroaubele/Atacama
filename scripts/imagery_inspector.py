#!/usr/bin/env python3
"""
Fundo Pantanillos — Dual-Sensor Multi-Zoom Optical Inspection Engine (Google Satellite + Esri World Imagery).

Produces calibrated 6-panel inspection boards (Google z16/z18/z19 CLAHE + Esri z16/z17-z18)
with automatic Esri placeholder detection & fallback, metric scalebars, North arrows, and
Google Maps satellite deep-links. Ideal for inspecting ridge-top wind masts, active gullies
(carcavas), clearcuts, outcrops/quarries, native forest refugia, wetlands, and heritage features.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import io
import json
import math
import urllib.request
from pathlib import Path
from typing import Any, Dict, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw

TILE_SIZE = 256
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"


def latlon_to_tile_xy(lat: float, lon: float, z: int) -> Tuple[float, float]:
    lat_rad = math.radians(lat)
    n = 2.0 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return x, y


def meters_per_pixel(lat: float, z: int) -> float:
    return 156543.03392 * math.cos(math.radians(lat)) / (2.0 ** z)


def google_maps_url(lat: float, lon: float, span_m: int = 400) -> str:
    return f"https://www.google.com/maps/@{lat:.6f},{lon:.6f},{span_m}m/data=!3m1!1e3"


def fetch_tile(tx: int, ty: int, z: int, source: str = "google") -> Image.Image:
    if source == "google":
        url = f"https://mt{(tx + ty) % 4}.google.com/vt/lyrs=s&x={tx}&y={ty}&z={z}"
    elif source == "google_hybrid":
        url = f"https://mt{(tx + ty) % 4}.google.com/vt/lyrs=y&x={tx}&y={ty}&z={z}"
    elif source == "esri":
        url = f"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{ty}/{tx}"
    else:
        raise ValueError(source)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=10) as r:
        return Image.open(io.BytesIO(r.read())).convert("RGB")


def fetch_mosaic(lat: float, lon: float, z: int, radius: int = 1, source: str = "google") -> Tuple[Image.Image, Dict[str, Any]]:
    cx, cy = latlon_to_tile_xy(lat, lon, z)
    tx0, ty0 = int(math.floor(cx)), int(math.floor(cy))
    gw = 2 * radius + 1
    canvas = Image.new("RGB", (gw * TILE_SIZE, gw * TILE_SIZE))
    jobs = [(dx, dy, tx0 + dx, ty0 + dy) for dy in range(-radius, radius + 1) for dx in range(-radius, radius + 1)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for dx, dy, tile in pool.map(lambda it: (it[0], it[1], fetch_tile(it[2], it[3], z, source)), jobs):
            canvas.paste(tile, ((dx + radius) * TILE_SIZE, (dy + radius) * TILE_SIZE))
    meta = {
        "source": source,
        "z": z,
        "origin_tx": tx0 - radius,
        "origin_ty": ty0 - radius,
        "center_px": (cx - (tx0 - radius)) * TILE_SIZE,
        "center_py": (cy - (ty0 - radius)) * TILE_SIZE,
        "mpp": meters_per_pixel(lat, z),
    }
    return canvas, meta


def crop_centered(img: Image.Image, meta: Dict[str, Any], crop_size: int = 512) -> Image.Image:
    half = crop_size // 2
    x0 = max(0, min(img.width - crop_size, int(round(meta["center_px"] - half))))
    y0 = max(0, min(img.height - crop_size, int(round(meta["center_py"] - half))))
    return img.crop((x0, y0, x0 + crop_size, y0 + crop_size))


def enhance_clahe(img: Image.Image, clip: float = 2.6) -> Image.Image:
    lab = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)
    l_enh = cv2.createCLAHE(clipLimit=clip, tileGridSize=(8, 8)).apply(l_ch)
    return Image.fromarray(cv2.cvtColor(cv2.merge([l_enh, a_ch, b_ch]), cv2.COLOR_LAB2RGB))


def decorate(img: Image.Image, mpp: float, label: str, crosshair: bool = False) -> Image.Image:
    out = img.copy()
    d = ImageDraw.Draw(out)
    w, h = out.size
    if crosshair:
        cx, cy = w // 2, h // 2
        for seg in [((cx - 14, cy), (cx - 6, cy)), ((cx + 6, cy), (cx + 14, cy)), ((cx, cy - 14), (cx, cy - 6)), ((cx, cy + 6), (cx, cy + 14))]:
            d.line(seg, fill=(255, 70, 70), width=2)
    target_m = w * 0.22 * mpp
    bar_m = min([10, 20, 25, 50, 100, 200, 250, 500], key=lambda v: abs(v - target_m))
    bar_px = max(20, int(round(bar_m / mpp)))
    pad = 14
    yb = h - pad
    d.rectangle([pad - 4, yb - 18, pad + bar_px + 8, yb + 6], fill=(0, 0, 0))
    d.line([(pad, yb), (pad + bar_px, yb)], fill=(255, 255, 255), width=3)
    d.text((pad + 2, yb - 16), f"{bar_m} m", fill=(255, 255, 255))
    nx, ny = w - 24, 24
    d.rectangle([nx - 12, ny - 14, nx + 12, ny + 18], fill=(0, 0, 0))
    d.polygon([(nx, ny - 10), (nx - 6, ny + 4), (nx + 6, ny + 4)], fill=(255, 255, 255))
    d.text((nx - 4, ny + 5), "N", fill=(255, 255, 255))
    d.rectangle([pad - 4, pad - 4, min(w - 44, pad + len(label) * 6 + 10), pad + 14], fill=(0, 0, 0))
    d.text((pad, pad - 2), label, fill=(255, 255, 180))
    return out


def build_board(lat: float, lon: float, item_id: str, out_dir: Path) -> Dict[str, Any]:
    target_dir = out_dir / item_id
    target_dir.mkdir(parents=True, exist_ok=True)
    panel_sz = 512

    g16, m16 = fetch_mosaic(lat, lon, 16, radius=1, source="google")
    g18, m18 = fetch_mosaic(lat, lon, 18, radius=1, source="google")
    g19, m19 = fetch_mosaic(lat, lon, 19, radius=1, source="google")
    e16, em16 = fetch_mosaic(lat, lon, 16, radius=1, source="esri")
    e18, em18 = fetch_mosaic(lat, lon, 18, radius=1, source="esri")

    e18_c = crop_centered(e18, em18, panel_sz)
    arr = np.array(e18_c)
    sat_spread = float(np.mean(np.max(arr, axis=2) - np.min(arr, axis=2)))
    if sat_spread < 3.5:
        e17, em17 = fetch_mosaic(lat, lon, 17, radius=1, source="esri")
        e_base = crop_centered(e17, em17, panel_sz // 2).resize((panel_sz, panel_sz), Image.Resampling.LANCZOS)
        e_mpp = em17["mpp"] / 2.0
        e_lbl = "z17->z18"
    else:
        e_base = e18_c
        e_mpp = em18["mpp"]
        e_lbl = "z18"

    p_g16 = decorate(crop_centered(g16, m16, panel_sz), m16["mpp"], f"{item_id} | GOOGLE z16 Context", True)
    p_g18 = decorate(crop_centered(g18, m18, panel_sz), m18["mpp"], f"{item_id} | GOOGLE z18 Raw", True)
    p_g19 = decorate(enhance_clahe(crop_centered(g19, m19, panel_sz)), m19["mpp"], f"{item_id} | GOOGLE z19 CLAHE", False)
    p_e16 = decorate(crop_centered(e16, em16, panel_sz), em16["mpp"], f"{item_id} | ESRI z16 Context", True)
    p_e18 = decorate(e_base, e_mpp, f"{item_id} | ESRI {e_lbl} Raw", True)
    p_e18c = decorate(enhance_clahe(e_base), e_mpp, f"{item_id} | ESRI {e_lbl} CLAHE", False)

    pad, hh = 8, 36
    board = Image.new("RGB", (3 * panel_sz + 4 * pad, hh + 2 * panel_sz + 3 * pad), (15, 18, 24))
    d = ImageDraw.Draw(board)
    d.text((14, 10), f"{item_id}  |  {lat:.6f}, {lon:.6f}  |  Dual-Sensor Multi-Epoch Inspection (Google vs Esri)", fill=(130, 240, 190))
    for col, row, im in [(0, 0, p_g16), (1, 0, p_g18), (2, 0, p_g19), (0, 1, p_e16), (1, 1, p_e18), (2, 1, p_e18c)]:
        board.paste(im, (pad + col * (panel_sz + pad), hh + pad + row * (panel_sz + pad)))

    board_path = target_dir / "inspection_board.png"
    board.save(board_path)
    p_g19.save(target_dir / "google_z19_clahe.png")
    p_g18.save(target_dir / "google_z18_raw.png")

    res = {
        "id": item_id,
        "lat": round(lat, 6),
        "lon": round(lon, 6),
        "google_maps_url_400m": google_maps_url(lat, lon, 400),
        "google_maps_url_200m": google_maps_url(lat, lon, 200),
        "mpp_z18": round(m18["mpp"], 3),
        "mpp_z19": round(m19["mpp"], 3),
        "board_path": str(board_path),
    }
    (target_dir / "meta.json").write_text(json.dumps(res, indent=2))
    return res


def main() -> None:
    ap = argparse.ArgumentParser(description="Build 6-panel Google+Esri inspection board.")
    ap.add_argument("--lat", type=float, required=True)
    ap.add_argument("--lon", type=float, required=True)
    ap.add_argument("--id", type=str, required=True)
    ap.add_argument("--out-dir", type=str, required=True)
    args = ap.parse_args()
    print(json.dumps(build_board(args.lat, args.lon, args.id, Path(args.out_dir)), indent=2))


if __name__ == "__main__":
    main()
