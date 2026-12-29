#!/usr/bin/env python3
"""
Fundo Pantanillos — High-Definition 3D Data Bundle Builder (256x256 DEM + Baked AO + 2048px z15 Satellite).

Fetches live z13 AWS Terrarium DEM and z15 Google Satellite tiles (~3.6 m/px crisp orthophoto!)
over the Fundo Pantanillos study box, computes 8-direction Horizon-Based Ambient Occlusion (HBAO),
slope, and valley concavity, and writes models/pantanillos_3d_hd_payload.json for the
WebGL2 PBR hyperrealistic 3D viewer.
"""

from __future__ import annotations

import base64
import concurrent.futures
import io
import json
import math
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent.parent
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"

BBOX = {
    "lat_min": -35.474,
    "lat_max": -35.404,
    "lon_min": -72.368,
    "lon_max": -72.288,
}


def latlon_to_tile_xy(lat: float, lon: float, z: int) -> Tuple[float, float]:
    lat_rad = math.radians(lat)
    n = 2.0 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return x, y


def fetch_bbox_raster_parallel(bbox: Dict[str, float], z: int, mode: str) -> np.ndarray:
    x0, y0 = latlon_to_tile_xy(bbox["lat_max"], bbox["lon_min"], z)
    x1, y1 = latlon_to_tile_xy(bbox["lat_min"], bbox["lon_max"], z)
    tx0, tx1 = int(math.floor(x0)), int(math.floor(x1))
    ty0, ty1 = int(math.floor(y0)), int(math.floor(y1))
    wt, ht = tx1 - tx0 + 1, ty1 - ty0 + 1

    if mode == "dem":
        canvas = np.zeros((ht * 256, wt * 256), dtype=np.float32)
    else:
        canvas = np.zeros((ht * 256, wt * 256, 3), dtype=np.uint8)

    jobs = [(tx, ty) for ty in range(ty0, ty1 + 1) for tx in range(tx0, tx1 + 1)]

    def _get(item: Tuple[int, int]) -> Tuple[int, int, np.ndarray]:
        tx, ty = item
        if mode == "dem":
            url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png"
        else:
            url = f"https://mt{(tx + ty) % 4}.google.com/vt/lyrs=s&x={tx}&y={ty}&z={z}"
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=14) as r:
            arr = np.array(Image.open(io.BytesIO(r.read())).convert("RGB"))
        return tx, ty, arr

    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for tx, ty, arr in pool.map(_get, jobs):
            ox, oy = (tx - tx0) * 256, (ty - ty0) * 256
            if mode == "dem":
                f = arr.astype(np.float32)
                canvas[oy : oy + 256, ox : ox + 256] = (f[:, :, 0] * 256.0 + f[:, :, 1] + f[:, :, 2] / 256.0) - 32768.0
            else:
                canvas[oy : oy + 256, ox : ox + 256] = arr

    px0 = max(0, int(round((x0 - tx0) * 256)))
    py0 = max(0, int(round((y0 - ty0) * 256)))
    px1 = min(canvas.shape[1], int(round((x1 - tx0) * 256)))
    py1 = min(canvas.shape[0], int(round((y1 - ty0) * 256)))
    return canvas[py0:py1, px0:px1]


def compute_horizon_ao(dem: np.ndarray, cell_m: float) -> np.ndarray:
    """Compute fast 8-direction Horizon-Based Ambient Occlusion (0.35..1.0) for deep ravine realism."""
    h, w = dem.shape
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)]
    occ = np.zeros((h, w), dtype=np.float32)
    radii = [1, 2, 4, 7, 12]
    for dx, dy in dirs:
        step_len = math.hypot(dx, dy) * cell_m
        max_sin = np.zeros((h, w), dtype=np.float32)
        for r in radii:
            shifted = np.roll(np.roll(dem, -dy * r, axis=0), -dx * r, axis=1)
            dh = shifted - dem
            dist = r * step_len
            sin_ang = dh / np.hypot(dh, dist)
            max_sin = np.maximum(max_sin, np.clip(sin_ang, 0.0, 1.0))
        occ += max_sin
    ao = 1.0 - (occ / len(dirs)) * 1.15
    # Subtle smooth & border cleanup
    ao = cv2.GaussianBlur(np.clip(ao, 0.38, 1.0), (3, 3), 0.7)
    return ao


def main() -> None:
    base_payload = json.loads((BASE_DIR / "models" / "pantanillos_3d_payload.json").read_text())

    # 1. Fetch high-res DEM (z13, ~15m/px -> resample cleanly to 256x256 = 65,536 vertices, 130,050 tris!)
    print("Fetching z13 AWS Terrarium DEM...")
    dem_raw = fetch_bbox_raster_parallel(BBOX, z=13, mode="dem")
    dem_smooth = cv2.bilateralFilter(dem_raw.astype(np.float32), d=5, sigmaColor=14.0, sigmaSpace=2.5)
    grid_n = 256
    dem_256 = cv2.resize(dem_smooth, (grid_n, grid_n), interpolation=cv2.INTER_CUBIC)
    dem_min = float(np.min(dem_256))
    dem_max = float(np.max(dem_256))

    # Bake 8-direction Horizon-Based Ambient Occlusion (uint8, 65 KB raw -> crisp ravine shading!)
    cell_m = base_payload["width_m"] / (grid_n - 1)
    ao_256 = compute_horizon_ao(dem_256, cell_m)
    ao_u8 = np.clip(np.round(ao_256 * 255.0), 0, 255).astype(np.uint8)
    # Save AO as compact lossless PNG data URI (~22 KB!)
    ao_buf = io.BytesIO()
    Image.fromarray(ao_u8, mode="L").save(ao_buf, format="PNG", optimize=True)
    ao_b64 = base64.b64encode(ao_buf.getvalue()).decode("ascii")

    # Quantize 256x256 DEM to 16-bit PNG (~45 KB instead of 175 KB raw base64 — huge compression!)
    q_u16 = np.clip(np.round((dem_256 - dem_min) / (dem_max - dem_min + 1e-6) * 65535.0), 0, 65535).astype(np.uint16)
    # Encode as RG8 PNG (R=high byte, G=low byte, B=AO!) so WebGL/Canvas2D decodes 16-bit DEM + AO in ONE image!
    dem_ao_rgb = np.stack([(q_u16 >> 8).astype(np.uint8), (q_u16 & 0xFF).astype(np.uint8), ao_u8], axis=-1)
    dem_buf = io.BytesIO()
    Image.fromarray(dem_ao_rgb, mode="RGB").save(dem_buf, format="PNG", optimize=True)
    dem_ao_uri = "data:image/png;base64," + base64.b64encode(dem_buf.getvalue()).decode("ascii")

    # 2. Fetch ULTRA-HIGH-DEF z15 Google Satellite Mosaic (~3.6 m/px -> 2048x2048 crisp orthophoto!)
    print("Fetching z15 Google Satellite mosaic (2048x2048 HD)...")
    sat_raw = fetch_bbox_raster_parallel(BBOX, z=15, mode="sat")
    # Mild unsharp mask + subtle natural vibrance boost for rich photorealistic foliage/soil clarity
    sat_2048 = cv2.resize(sat_raw, (2048, 2048), interpolation=cv2.INTER_AREA)
    blur = cv2.GaussianBlur(sat_2048, (0, 0), 1.2)
    sat_sharp = cv2.addWeighted(sat_2048, 1.28, blur, -0.28, 0)
    sat_pil = Image.fromarray(sat_sharp)
    sat_pil.save(BASE_DIR / "models" / "fundo_pantanillos_satellite_hd.jpg", quality=88)

    sat_buf = io.BytesIO()
    sat_pil.save(sat_buf, format="JPEG", quality=80, optimize=True)
    sat_hd_uri = "data:image/jpeg;base64," + base64.b64encode(sat_buf.getvalue()).decode("ascii")

    hd_payload = {
        **base_payload,
        "grid_n": grid_n,
        "dem_min_m": round(dem_min, 1),
        "dem_max_m": round(dem_max, 1),
        "dem_ao_png_uri": dem_ao_uri,
        "sat_jpeg_uri": sat_hd_uri,
    }
    hd_payload.pop("dem_u16_b64", None)

    out_path = BASE_DIR / "models" / "pantanillos_3d_hd_payload.json"
    out_path.write_text(json.dumps(hd_payload, separators=(",", ":")))
    print(
        f"Wrote HD payload: {out_path} ({out_path.stat().st_size / 1024:.1f} KB | "
        f"256x256 DEM+AO PNG={len(dem_ao_uri)/1024:.1f} KB, 2048px z15 Sat={len(sat_hd_uri)/1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()
