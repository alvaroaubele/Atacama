#!/usr/bin/env python3
"""
Fundo Pantanillos — Calibrated AWS Terrarium DEM, Slope, Ridge-Peak, RUSLE LS & Hydrology Engine.

Fetches live AWS Terrarium elevation tiles (elevation = R*256 + G + B/256 - 32768) covering
Fundo Pantanillos (~1,100 ha) + Estacion Experimental Dr. Justo Pastor Leon + surrounding ridges
(-35.478..-35.402, -72.370..-72.285), computes quantitative topographic layers, locates the
top distinct ridge summits for wind-tower inspection, and renders calibrated diagnostic maps.
"""

from __future__ import annotations

import io
import json
import math
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw

USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"
BASE_DIR = Path(__file__).resolve().parent.parent

# Anchor coordinates
PIN_FUNDO = (-35.443841, -72.333293)
PIN_ESTACION = (-35.445688, -72.294167)
PIN_EL_GUANACO = (-35.455000, -72.334400)


def latlon_to_tile_xy(lat: float, lon: float, z: int) -> Tuple[float, float]:
    lat_rad = math.radians(lat)
    n = 2.0 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return x, y


def tile_xy_to_latlon(x: float, y: float, z: int) -> Tuple[float, float]:
    n = 2.0 ** z
    lon = x / n * 360.0 - 180.0
    lat = math.degrees(math.atan(math.sinh(math.pi * (1.0 - 2.0 * y / n))))
    return lat, lon


def meters_per_pixel(lat: float, z: int) -> float:
    return 156543.03392 * math.cos(math.radians(lat)) / (2.0 ** z)


def maps_url(lat: float, lon: float, span_m: int = 500) -> str:
    return f"https://www.google.com/maps/@{lat:.6f},{lon:.6f},{span_m}m/data=!3m1!1e3"


def fetch_terrarium_dem(
    lat_min: float, lat_max: float, lon_min: float, lon_max: float, z: int = 13
) -> Tuple[np.ndarray, Dict[str, Any]]:
    x0, y0 = latlon_to_tile_xy(lat_max, lon_min, z)  # NW
    x1, y1 = latlon_to_tile_xy(lat_min, lon_max, z)  # SE
    tx_min, tx_max = int(math.floor(x0)), int(math.floor(x1))
    ty_min, ty_max = int(math.floor(y0)), int(math.floor(y1))

    w_tiles = tx_max - tx_min + 1
    h_tiles = ty_max - ty_min + 1
    dem = np.zeros((h_tiles * 256, w_tiles * 256), dtype=np.float32)

    for ty in range(ty_min, ty_max + 1):
        for tx in range(tx_min, tx_max + 1):
            url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png"
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=10) as r:
                arr = np.array(Image.open(io.BytesIO(r.read())).convert("RGB"), dtype=np.float32)
            elev = (arr[:, :, 0] * 256.0 + arr[:, :, 1] + arr[:, :, 2] / 256.0) - 32768.0
            ox = (tx - tx_min) * 256
            oy = (ty - ty_min) * 256
            dem[oy : oy + 256, ox : ox + 256] = elev

    # Crop tightly to requested bounding box
    px0 = int(round((x0 - tx_min) * 256))
    py0 = int(round((y0 - ty_min) * 256))
    px1 = int(round((x1 - tx_min) * 256))
    py1 = int(round((y1 - ty_min) * 256))
    dem_crop = dem[py0:py1, px0:px1]

    meta = {
        "z": z,
        "origin_tx_frac": tx_min + px0 / 256.0,
        "origin_ty_frac": ty_min + py0 / 256.0,
        "width_px": int(dem_crop.shape[1]),
        "height_px": int(dem_crop.shape[0]),
        "mpp": meters_per_pixel((lat_min + lat_max) / 2.0, z),
        "bbox": {"lat_min": lat_min, "lat_max": lat_max, "lon_min": lon_min, "lon_max": lon_max},
    }
    return dem_crop, meta


def px_to_latlon(px: float, py: float, meta: Dict[str, Any]) -> Tuple[float, float]:
    tx = meta["origin_tx_frac"] + px / 256.0
    ty = meta["origin_ty_frac"] + py / 256.0
    return tile_xy_to_latlon(tx, ty, int(meta["z"]))


def latlon_to_px(lat: float, lon: float, meta: Dict[str, Any]) -> Tuple[float, float]:
    tx, ty = latlon_to_tile_xy(lat, lon, int(meta["z"]))
    px = (tx - meta["origin_tx_frac"]) * 256.0
    py = (ty - meta["origin_ty_frac"]) * 256.0
    return px, py


def compute_hillshade(dem: np.ndarray, mpp: float, az_deg: float = 315.0, alt_deg: float = 45.0) -> np.ndarray:
    gy, gx = np.gradient(dem, mpp)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    az = math.radians(az_deg)
    alt = math.radians(alt_deg)
    hs = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    return np.clip(hs, 0.0, 1.0)


def annotate_map(
    rgb: np.ndarray,
    meta: Dict[str, Any],
    title: str,
    peaks: List[Dict[str, Any]],
    legend_text: str,
    scale_up: int = 2,
) -> Image.Image:
    h, w, _ = rgb.shape
    img = Image.fromarray(rgb).resize((w * scale_up, h * scale_up), Image.Resampling.BICUBIC)
    draw = ImageDraw.Draw(img)

    # Header bar
    draw.rectangle([0, 0, img.width, 32], fill=(14, 18, 24))
    draw.text((10, 9), f"{title}  |  {legend_text}", fill=(240, 245, 255))

    # Draw anchor pins
    anchors = [
        ("Fundo Pin", PIN_FUNDO[0], PIN_FUNDO[1], (255, 80, 80)),
        ("U.Chile Est.", PIN_ESTACION[0], PIN_ESTACION[1], (70, 255, 160)),
        ("El Guanaco Ctr", PIN_EL_GUANACO[0], PIN_EL_GUANACO[1], (255, 220, 70)),
    ]
    for name, lat, lon, col in anchors:
        px, py = latlon_to_px(lat, lon, meta)
        sx, sy = int(px * scale_up), int(py * scale_up)
        draw.ellipse((sx - 7, sy - 7, sx + 7, sy + 7), outline=col, width=3)
        draw.rectangle((sx + 9, sy - 8, sx + 9 + len(name) * 6 + 6, sy + 6), fill=(10, 12, 16))
        draw.text((sx + 12, sy - 6), name, fill=col)

    # Draw numbered hilltop peaks
    for p in peaks[:12]:
        px, py = latlon_to_px(p["lat"], p["lon"], meta)
        sx, sy = int(px * scale_up), int(py * scale_up)
        draw.polygon([(sx, sy - 6), (sx - 5, sy + 4), (sx + 5, sy + 4)], fill=(255, 255, 255), outline=(0, 0, 0))
        lbl = f"{p['id']} ({int(round(p['elev_m']))}m)"
        draw.rectangle((sx + 7, sy - 6, sx + 7 + len(lbl) * 6 + 4, sy + 7), fill=(0, 0, 0))
        draw.text((sx + 9, sy - 5), lbl, fill=(255, 255, 180))

    # Scale bar (1 km)
    bar_px = int(round(1000.0 / meta["mpp"] * scale_up))
    y_b = img.height - 20
    draw.rectangle([12, y_b - 18, 22 + bar_px, y_b + 8], fill=(10, 12, 16))
    draw.line([(16, y_b), (16 + bar_px, y_b)], fill=(255, 255, 255), width=3)
    draw.text((18, y_b - 15), "1,000 m (1 km)", fill=(255, 255, 255))

    return img


def main() -> None:
    # Full study box (~7.7 km E-W x ~8.4 km N-S) covering Fundo Pantanillos (south & north of Ruta L-30-M) + Estacion Experimental
    lat_min, lat_max = -35.478, -35.402
    lon_min, lon_max = -72.372, -72.286

    dem, meta = fetch_terrarium_dem(lat_min, lat_max, lon_min, lon_max, z=13)
    mpp = meta["mpp"]

    # Smooth slight quantization noise (sigma=1.0 px ~ 15m)
    dem_s = cv2.GaussianBlur(dem, (3, 3), 0.8)
    gy, gx = np.gradient(dem_s, mpp)
    slope_rad = np.arctan(np.hypot(gx, gy))
    slope_deg = np.degrees(slope_rad)
    aspect_deg = (np.degrees(np.arctan2(-gx, gy)) + 360.0) % 360.0

    # Topographic Position Index (TPI) over ~450m radius (ridge prominence -> wind speed-up)
    k_tpi = max(3, int(round(900.0 / mpp)) | 1)
    mean_local = cv2.GaussianBlur(dem_s, (k_tpi, k_tpi), k_tpi / 4.0)
    tpi = dem_s - mean_local

    # RUSLE Topographic LS-factor proxy (22.13 m unit slope length, local flow slope length proxy)
    sin_s = np.sin(slope_rad)
    # Standard McCool/Wischmeier S factor proxy + slope-length scaling (using 50m hillslope segment proxy)
    ls_factor = np.power(50.0 / 22.13, 0.5) * (65.41 * sin_s * sin_s + 4.56 * sin_s + 0.065)

    # Topographic Wetness / Valley Concavity proxy (-TPI over 180m normalized by tan(slope))
    k_val = max(3, int(round(360.0 / mpp)) | 1)
    concavity = cv2.GaussianBlur(dem_s, (k_val, k_val), k_val / 4.0) - dem_s
    twi_proxy = np.log1p(np.maximum(0.0, concavity) * 20.0) / (np.tan(slope_rad) + 0.08)

    # Focus zone for Fundo Pantanillos operational box (west of U.Chile station -72.303, extending north beyond Ruta L-30-M to -35.412 and south to -35.468)
    peaks: List[Dict[str, Any]] = []
    # Local maxima over ~350m neighborhood
    rad_px = max(3, int(round(350.0 / mpp)))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rad_px + 1, 2 * rad_px + 1))
    dilated = cv2.dilate(dem_s, kernel)
    is_peak = (dem_s == dilated) & (dem_s >= 320.0) & (tpi >= 12.0)

    ys, xs = np.where(is_peak)
    cand_peaks = []
    for y, x in zip(ys, xs):
        lat, lon = px_to_latlon(float(x), float(y), meta)
        # Filter inside extended Fundo Pantanillos study envelope (west of -72.302)
        if -35.472 <= lat <= -35.408 and -72.365 <= lon <= -72.302:
            # Estimate rough wind speed-up multiplier from ridge TPI (Jackson-Hunt coastal ridge proxy, capped at 1.25)
            speedup = min(1.25, 1.0 + max(0.0, float(tpi[y, x])) * 0.0028)
            sector = "North of Ruta L-30-M" if lat > -35.442 else "South of Ruta L-30-M (Cerro Pantanillos)"
            cand_peaks.append(
                {
                    "lat": round(lat, 6),
                    "lon": round(lon, 6),
                    "elev_m": round(float(dem[y, x]), 1),
                    "tpi_450m_m": round(float(tpi[y, x]), 1),
                    "slope_deg": round(float(slope_deg[y, x]), 1),
                    "aspect_deg": round(float(aspect_deg[y, x]), 1),
                    "est_ridge_speedup": round(speedup, 3),
                    "sector": sector,
                    "google_maps_url": maps_url(lat, lon, 400),
                }
            )
    cand_peaks.sort(key=lambda p: (p["elev_m"] + p["tpi_450m_m"] * 1.5), reverse=True)
    for i, p in enumerate(cand_peaks[:15], start=1):
        p["id"] = f"PK-{i:02d}"
        peaks.append(p)

    # Compute core estate-envelope statistics (-35.468..-35.414, -72.362..-72.304 ~ 2,800 ha bounding box enclosing the ~1,100 ha Fundo)
    p_x0, p_y0 = latlon_to_px(-35.414, -72.362, meta)
    p_x1, p_y1 = latlon_to_px(-35.468, -72.304, meta)
    ix0, ix1 = max(0, int(p_x0)), min(dem.shape[1], int(p_x1))
    iy0, iy1 = max(0, int(p_y0)), min(dem.shape[0], int(p_y1))
    sub_dem = dem[iy0:iy1, ix0:ix1]
    sub_slope = slope_deg[iy0:iy1, ix0:ix1]
    sub_ls = ls_factor[iy0:iy1, ix0:ix1]

    # Top erosion hotspots (highest LS factor inside Pantanillos study envelope)
    rad_e = max(3, int(round(380.0 / mpp)))
    k_e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rad_e + 1, 2 * rad_e + 1))
    ls_dil = cv2.dilate(ls_factor, k_e)
    is_ero = (ls_factor == ls_dil) & (slope_deg >= 24.0)
    eys, exs = np.where(is_ero)
    ero_hotspots = []
    for y, x in zip(eys, exs):
        lat, lon = px_to_latlon(float(x), float(y), meta)
        if -35.468 <= lat <= -35.414 and -72.362 <= lon <= -72.304:
            ero_hotspots.append(
                {
                    "lat": round(lat, 6),
                    "lon": round(lon, 6),
                    "elev_m": round(float(dem[y, x]), 1),
                    "slope_deg": round(float(slope_deg[y, x]), 1),
                    "rusle_ls": round(float(ls_factor[y, x]), 2),
                    "aspect_deg": round(float(aspect_deg[y, x]), 1),
                    "google_maps_url": maps_url(lat, lon, 350),
                }
            )
    ero_hotspots.sort(key=lambda e: e["rusle_ls"], reverse=True)
    for i, e in enumerate(ero_hotspots[:10], start=1):
        e["id"] = f"ERO-{i:02d}"
    ero_hotspots = ero_hotspots[:10]

    # Render 3 calibrated diagnostic maps
    out_dir = BASE_DIR / "discoveries" / "baseline"
    out_dir.mkdir(parents=True, exist_ok=True)
    hs = compute_hillshade(dem_s, mpp)

    # 1. Elevation + Ridge Peaks
    e_norm = np.clip((dem_s - np.percentile(dem_s, 2)) / (np.percentile(dem_s, 99) - np.percentile(dem_s, 2) + 1e-6), 0, 1)
    e_col = cv2.cvtColor(cv2.applyColorMap((e_norm * 255).astype(np.uint8), cv2.COLORMAP_TURBO), cv2.COLOR_BGR2RGB)
    e_shaded = np.clip(e_col.astype(np.float32) * (0.45 + 0.65 * hs[:, :, None]), 0, 255).astype(np.uint8)
    annotate_map(
        e_shaded,
        meta,
        "Fundo Pantanillos — AWS Terrarium DEM & Top Ridge Summits",
        peaks,
        f"Elev: {dem.min():.0f}m - {dem.max():.0f}m | mpp={mpp:.1f}m",
    ).save(out_dir / "dem_elevation_ridges.png")

    # 2. Slope & RUSLE Erosion Risk
    s_norm = np.clip(slope_deg / 35.0, 0, 1)
    s_col = cv2.cvtColor(cv2.applyColorMap((s_norm * 255).astype(np.uint8), cv2.COLORMAP_INFERNO), cv2.COLOR_BGR2RGB)
    s_shaded = np.clip(s_col.astype(np.float32) * (0.45 + 0.65 * hs[:, :, None]), 0, 255).astype(np.uint8)
    annotate_map(
        s_shaded,
        meta,
        "Fundo Pantanillos — Slope & RUSLE Erosion Susceptibility",
        peaks[:6],
        f"Bright/Yellow >25 deg steep maicillo slopes | Mean={sub_slope.mean():.1f} deg",
    ).save(out_dir / "slope_erosion_risk.png")

    # 3. Hydrology / TWI / Pantanillos Wetness & Drainage Channels
    t_norm = np.clip(twi_proxy / np.percentile(twi_proxy, 98), 0, 1)
    t_col = cv2.cvtColor(cv2.applyColorMap((t_norm * 255).astype(np.uint8), cv2.COLORMAP_OCEAN), cv2.COLOR_BGR2RGB)
    t_shaded = np.clip(t_col.astype(np.float32) * (0.45 + 0.65 * hs[:, :, None]), 0, 255).astype(np.uint8)
    annotate_map(
        t_shaded,
        meta,
        "Fundo Pantanillos — Drainage Concavity & Wetland (Pantanillos) Index",
        peaks[:6],
        "Bright Cyan/White = moist quebrada floors, pantanillos & headwaters",
    ).save(out_dir / "hydrology_twi_basins.png")

    # Save structured metrics JSON
    metrics = {
        "evidence_tier": "[CALC-DEM]",
        "source": "AWS Terrarium Elevation Tiles (z=13)",
        "resolution_m_per_px": round(mpp, 2),
        "study_bbox": meta["bbox"],
        "anchor_elevations_m": {
            "fundo_pantanillos_pin": round(float(dem[int(latlon_to_px(*PIN_FUNDO, meta)[1]), int(latlon_to_px(*PIN_FUNDO, meta)[0])]), 1),
            "estacion_justo_pastor_leon_pin": round(float(dem[int(latlon_to_px(*PIN_ESTACION, meta)[1]), int(latlon_to_px(*PIN_ESTACION, meta)[0])]), 1),
            "parque_eolico_el_guanaco_center": round(float(dem[int(latlon_to_px(*PIN_EL_GUANACO, meta)[1]), int(latlon_to_px(*PIN_EL_GUANACO, meta)[0])]), 1),
        },
        "estate_envelope_stats": {
            "elev_min_m": round(float(sub_dem.min()), 1),
            "elev_max_m": round(float(sub_dem.max()), 1),
            "elev_mean_m": round(float(sub_dem.mean()), 1),
            "elev_p90_m": round(float(np.percentile(sub_dem, 90)), 1),
            "slope_mean_deg": round(float(sub_slope.mean()), 2),
            "slope_p90_deg": round(float(np.percentile(sub_slope, 90)), 2),
            "pct_area_slope_gt_15deg": round(float(np.mean(sub_slope > 15.0) * 100.0), 1),
            "pct_area_slope_gt_25deg": round(float(np.mean(sub_slope > 25.0) * 100.0), 1),
            "rusle_ls_mean": round(float(sub_ls.mean()), 2),
            "rusle_ls_p90": round(float(np.percentile(sub_ls, 90)), 2),
        },
        "top_ridge_peaks": peaks,
        "top_erosion_hotspots": ero_hotspots,
        "maps": {
            "elevation_ridges": str(out_dir / "dem_elevation_ridges.png"),
            "slope_erosion": str(out_dir / "slope_erosion_risk.png"),
            "hydrology_twi": str(out_dir / "hydrology_twi_basins.png"),
        },
    }
    out_json = BASE_DIR / "data" / "terrain_metrics.json"
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(metrics, indent=2))
    print(json.dumps({k: v for k, v in metrics.items() if k not in ("top_ridge_peaks", "top_erosion_hotspots")}, indent=2))
    print(f"Saved {len(peaks)} ridge peaks and {len(ero_hotspots)} erosion hotspots to {out_json}")
    for p in peaks[:8]:
        print(f"  {p['id']} elev={p['elev_m']}m TPI={p['tpi_450m_m']}m speedup={p['est_ridge_speedup']}x ({p['lat']}, {p['lon']}) [{p['sector']}]")


if __name__ == "__main__":
    main()
