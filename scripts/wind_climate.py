#!/usr/bin/env python3
"""
Fundo Pantanillos — 5-Year Hourly ERA5 Wind, Energy, Rainfall Erosivity & Wildfire Climate Engine.

Fetches 5 full years (2021-01-01 to 2025-12-31, ~43,824 hourly timesteps) from Open-Meteo ERA5
Reanalysis Archive at Fundo Pantanillos (-35.443841, -72.333293) and computes:
  - 100 m & 10 m wind speed statistics, wind shear exponent (alpha), hub-height (120 m) projection
  - Terrain speed-up adjusted ridge-top wind estimates & illustrative 6.6 MW turbine AEP / CF
  - 16-sector Wind Rose (frequency % and energy share %)
  - Weibull distribution fit (shape k, scale c) and Wind Power Density (W/m^2)
  - Annual & monthly precipitation, erosive heavy-rain days (>20 mm, >40 mm), summer wildfire window
  - Solar GHI resource (kWh/m^2/yr) for hybrid wind+solar/BESS synergy
"""

from __future__ import annotations

import json
import math
import urllib.request
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
from PIL import Image, ImageDraw

BASE_DIR = Path(__file__).resolve().parent.parent
LAT = -35.443841
LON = -72.333293


def fetch_era5_5yr() -> Dict[str, Any]:
    import concurrent.futures

    years = [2021, 2022, 2023, 2024, 2025]
    cols = [
        "time",
        "temperature_2m",
        "relative_humidity_2m",
        "precipitation",
        "shortwave_radiation",
        "wind_speed_10m",
        "wind_speed_100m",
        "wind_direction_100m",
        "wind_gusts_10m",
    ]

    def _get_year(yr: int) -> Dict[str, Any]:
        url = (
            f"https://archive-api.open-meteo.com/v1/archive?"
            f"latitude={LAT}&longitude={LON}"
            f"&start_date={yr}-01-01&end_date={yr}-12-31"
            f"&hourly=temperature_2m,relative_humidity_2m,precipitation,shortwave_radiation,"
            f"wind_speed_10m,wind_speed_100m,wind_direction_100m,wind_gusts_10m"
            f"&wind_speed_unit=ms&timezone=America%2FSantiago"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=25) as r:
            return json.loads(r.read().decode("utf-8"))

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(_get_year, years))

    merged_hourly = {c: [] for c in cols}
    for res in results:
        for c in cols:
            merged_hourly[c].extend(res["hourly"][c])
    return {
        "latitude": results[0].get("latitude"),
        "longitude": results[0].get("longitude"),
        "elevation": results[0].get("elevation"),
        "hourly": merged_hourly,
    }


def fit_weibull(v: np.ndarray) -> Dict[str, float]:
    v_pos = v[v > 0.2]
    mean_v = float(np.mean(v_pos))
    std_v = float(np.std(v_pos))
    # Justus empirical approximation for Weibull k, c
    k = float((std_v / mean_v) ** (-1.086))
    c = float(mean_v / math.gamma(1.0 + 1.0 / k))
    return {"k": round(k, 3), "c_ms": round(c, 3)}


def estimate_turbine_cf(v_hub: np.ndarray, rated_mw: float = 6.6) -> Dict[str, float]:
    """Generic IEC Class II/III 6.6 MW turbine power curve (cut-in 3 m/s, rated 11.5 m/s, cut-out 25 m/s)."""
    p = np.zeros_like(v_hub, dtype=np.float64)
    ramp = (v_hub >= 3.0) & (v_hub < 11.5)
    p[ramp] = rated_mw * ((v_hub[ramp] ** 3 - 3.0 ** 3) / (11.5 ** 3 - 3.0 ** 3))
    rated = (v_hub >= 11.5) & (v_hub <= 25.0)
    p[rated] = rated_mw
    # Apply 12% combined wake, availability, electrical & curtailment losses -> net P50 estimate
    gross_cf = float(np.mean(p) / rated_mw)
    net_cf = gross_cf * 0.88
    net_gwh_per_turbine = net_cf * rated_mw * 8760.0 / 1000.0
    return {
        "gross_cf_pct": round(gross_cf * 100.0, 1),
        "net_cf_pct_est": round(net_cf * 100.0, 1),
        "net_aep_gwh_per_6_6mw_turbine": round(net_gwh_per_turbine, 2),
    }


def draw_dashboard(
    sector_freq: List[float],
    sector_energy: List[float],
    monthly_wind: List[float],
    monthly_rain: List[float],
    summary: Dict[str, Any],
    out_path: Path,
) -> None:
    w, h = 1120, 560
    img = Image.new("RGB", (w, h), (15, 18, 24))
    d = ImageDraw.Draw(img)

    # Header
    d.rectangle([0, 0, w, 46], fill=(22, 28, 38))
    d.text(
        (16, 10),
        f"Fundo Pantanillos — 5-Year ERA5 Reanalysis (2021-2025)  |  100m Mean: {summary['wind_100m_mean_ms']} m/s  |  "
        f"120m Ridge-Adj (1.18x): {summary['ridge_120m_mean_ms_est']} m/s  |  Mean Rain: {summary['annual_precip_mean_mm']} mm/yr",
        fill=(235, 245, 255),
    )
    d.text(
        (16, 28),
        f"Weibull (100m): k={summary['weibull_100m']['k']}, c={summary['weibull_100m']['c_ms']} m/s  |  "
        f"WPD 100m: {summary['wpd_100m_wm2']} W/m2  |  Est. 6.6 MW Ridge Net CF: {summary['turbine_6_6mw_ridge_1_18x']['net_cf_pct_est']}%",
        fill=(145, 210, 255),
    )

    # Panel 1 (Left): 16-Sector Wind Rose
    cx, cy, r_max = 260, 300, 175
    d.text((130, 62), "16-Sector Wind Rose (100 m): Freq (Cyan) vs Energy (Amber)", fill=(220, 230, 240))
    for frac in (0.25, 0.5, 0.75, 1.0):
        rr = int(r_max * frac)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(45, 55, 70), width=1)
    dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    max_val = max(max(sector_freq), max(sector_energy), 1.0)
    for i, lbl in enumerate(dirs):
        ang = math.radians(i * 22.5 - 90.0)
        lx = cx + int((r_max + 20) * math.cos(ang))
        ly = cy + int((r_max + 20) * math.sin(ang))
        if i % 2 == 0:
            d.text((lx - 8, ly - 6), lbl, fill=(180, 195, 210))
        # Energy wedge
        for val, col, span in [(sector_energy[i], (245, 165, 45), 9.0), (sector_freq[i], (65, 200, 245), 5.0)]:
            rr = int(r_max * (val / max_val))
            a1 = math.radians(i * 22.5 - 90.0 - span)
            a2 = math.radians(i * 22.5 - 90.0 + span)
            pts = [(cx, cy), (cx + int(rr * math.cos(a1)), cy + int(rr * math.sin(a1))), (cx + int(rr * math.cos(a2)), cy + int(rr * math.sin(a2)))]
            d.polygon(pts, fill=col)

    # Panel 2 (Top Right): Monthly 100m Wind Speed
    ox, oy, bw, bh = 560, 90, 510, 180
    d.text((ox, oy - 22), "Monthly Mean 100 m Wind Speed (m/s) — Summer Coastal Jet Peak", fill=(220, 230, 240))
    d.rectangle([ox, oy, ox + bw, oy + bh], outline=(50, 62, 78), width=1)
    months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]
    mw_max = max(monthly_wind) * 1.15
    bar_w = bw // 12
    for i, val in enumerate(monthly_wind):
        h_px = int((val / mw_max) * (bh - 28))
        bx0 = ox + i * bar_w + 8
        bx1 = ox + (i + 1) * bar_w - 8
        by0 = oy + bh - 20 - h_px
        by1 = oy + bh - 20
        d.rectangle([bx0, by0, bx1, by1], fill=(70, 195, 240))
        d.text((bx0 + 2, by0 - 13), f"{val:.1f}", fill=(200, 235, 255))
        d.text((bx0 + 8, oy + bh - 15), months[i], fill=(170, 185, 200))

    # Panel 3 (Bottom Right): Monthly Rainfall (Erosion & Wildfire Seasonality)
    oy2 = 335
    d.text((ox, oy2 - 22), "Monthly Mean Rainfall (mm) — Winter Erosion Peak vs Dry Fire Window", fill=(220, 230, 240))
    d.rectangle([ox, oy2, ox + bw, oy2 + bh], outline=(50, 62, 78), width=1)
    mr_max = max(monthly_rain) * 1.18
    for i, val in enumerate(monthly_rain):
        h_px = int((val / mr_max) * (bh - 28))
        bx0 = ox + i * bar_w + 8
        bx1 = ox + (i + 1) * bar_w - 8
        by0 = oy2 + bh - 20 - h_px
        by1 = oy2 + bh - 20
        col = (240, 100, 80) if val < 25.0 else (90, 165, 255)
        d.rectangle([bx0, by0, bx1, by1], fill=col)
        d.text((bx0, by0 - 13), f"{val:.0f}", fill=(230, 235, 245))
        d.text((bx0 + 8, oy2 + bh - 15), months[i], fill=(170, 185, 200))

    img.save(out_path)


def main() -> None:
    raw = fetch_era5_5yr()
    h = raw["hourly"]
    times = h["time"]
    v10 = np.array([x if x is not None else np.nan for x in h["wind_speed_10m"]], dtype=np.float64)
    v100 = np.array([x if x is not None else np.nan for x in h["wind_speed_100m"]], dtype=np.float64)
    d100 = np.array([x if x is not None else np.nan for x in h["wind_direction_100m"]], dtype=np.float64)
    gust = np.array([x if x is not None else np.nan for x in h["wind_gusts_10m"]], dtype=np.float64)
    rain = np.array([x if x is not None else 0.0 for x in h["precipitation"]], dtype=np.float64)
    temp = np.array([x if x is not None else np.nan for x in h["temperature_2m"]], dtype=np.float64)
    rh = np.array([x if x is not None else np.nan for x in h["relative_humidity_2m"]], dtype=np.float64)
    rad = np.array([x if x is not None else 0.0 for x in h["shortwave_radiation"]], dtype=np.float64)

    valid = ~np.isnan(v100) & ~np.isnan(v10) & ~np.isnan(d100)
    v10_v, v100_v, d100_v = v10[valid], v100[valid], d100[valid]

    # Mean shear exponent alpha = ln(v100/v10) / ln(100/10)
    mask_sh = (v10_v > 1.5) & (v100_v > 1.5)
    alpha = float(np.median(np.log(v100_v[mask_sh] / v10_v[mask_sh]) / math.log(10.0)))
    v120 = v100_v * ((120.0 / 100.0) ** alpha)

    # Coastal-range hilltop topographic speed-up (conservative 1.15x - 1.20x over 9km ERA5 cell)
    v120_ridge = v120 * 1.18

    # Wind power density (rho = 1.18 kg/m3 at ~450m ASL)
    rho = 1.18
    wpd_100 = float(0.5 * rho * np.mean(v100_v ** 3))
    wpd_ridge_120 = float(0.5 * rho * np.mean(v120_ridge ** 3))

    # 16-sector Wind Rose
    dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    sec_idx = ((d100_v + 11.25) % 360.0 // 22.5).astype(int)
    tot_n = len(v100_v)
    tot_e = float(np.sum(v100_v ** 3))
    wind_rose = []
    sec_freq, sec_energy = [], []
    for i, name in enumerate(dirs):
        m = sec_idx == i
        f = float(np.sum(m) / tot_n * 100.0)
        e = float(np.sum(v100_v[m] ** 3) / tot_e * 100.0) if np.any(m) else 0.0
        mv = float(np.mean(v100_v[m])) if np.any(m) else 0.0
        sec_freq.append(round(f, 2))
        sec_energy.append(round(e, 2))
        wind_rose.append({"sector": name, "freq_pct": round(f, 2), "energy_share_pct": round(e, 2), "mean_ms": round(mv, 2)})

    # Monthly & annual breakdowns
    months = np.array([int(t[5:7]) for t in times])
    years = np.array([int(t[0:4]) for t in times])
    monthly_wind = [round(float(np.nanmean(v100[months == m])), 2) for m in range(1, 13)]
    monthly_rain = [round(float(np.sum(rain[months == m]) / 5.0), 1) for m in range(1, 13)]
    annual_rain_by_yr = {str(y): round(float(np.sum(rain[years == y])), 1) for y in range(2021, 2026)}

    # Daily rainfall erosivity counts (>20 mm and >40 mm/day)
    n_days = len(rain) // 24
    daily_rain = rain[: n_days * 24].reshape(n_days, 24).sum(axis=1)
    days_gt_20 = round(float(np.sum(daily_rain >= 20.0) / 5.0), 1)
    days_gt_40 = round(float(np.sum(daily_rain >= 40.0) / 5.0), 1)
    max_daily_rain = round(float(np.max(daily_rain)), 1)

    # Wildfire heat/aridity stress hours (T > 28 C & RH < 35% & wind10m > 4 m/s)
    fire_hrs_yr = round(float(np.sum((temp > 28.0) & (rh < 35.0) & (v10 > 4.0)) / 5.0), 1)
    # Solar GHI kWh/m2/yr
    ghi_kwh_yr = round(float(np.sum(rad) / 1000.0 / 5.0), 1)

    report = {
        "evidence_tier": "[CALC-ERA5]",
        "source": "Open-Meteo ERA5 Reanalysis Archive (2021-01-01 to 2025-12-31, 43,824 hourly steps)",
        "grid_point": {"lat": raw.get("latitude"), "lon": raw.get("longitude"), "elevation_m": raw.get("elevation")},
        "wind_10m_mean_ms": round(float(np.mean(v10_v)), 2),
        "wind_100m_mean_ms": round(float(np.mean(v100_v)), 2),
        "wind_100m_p90_ms": round(float(np.percentile(v100_v, 90)), 2),
        "max_10m_gust_ms": round(float(np.nanmax(gust)), 1),
        "shear_exponent_alpha": round(alpha, 3),
        "wind_120m_unadjusted_mean_ms": round(float(np.mean(v120)), 2),
        "ridge_120m_mean_ms_est": round(float(np.mean(v120_ridge)), 2),
        "weibull_100m": fit_weibull(v100_v),
        "wpd_100m_wm2": round(wpd_100, 1),
        "wpd_ridge_120m_wm2_est": round(wpd_ridge_120, 1),
        "turbine_6_6mw_unadjusted_120m": estimate_turbine_cf(v120, 6.6),
        "turbine_6_6mw_ridge_1_18x": estimate_turbine_cf(v120_ridge, 6.6),
        "dominant_energy_sectors": sorted(wind_rose, key=lambda x: x["energy_share_pct"], reverse=True)[:4],
        "wind_rose_16": wind_rose,
        "monthly_wind_100m_ms": monthly_wind,
        "annual_precip_mean_mm": round(float(np.sum(rain) / 5.0), 1),
        "annual_precip_by_year_mm": annual_rain_by_yr,
        "monthly_precip_mean_mm": monthly_rain,
        "erosive_rain_days_gt20mm_per_yr": days_gt_20,
        "extreme_rain_days_gt40mm_per_yr": days_gt_40,
        "max_24h_storm_mm_2021_2025": max_daily_rain,
        "high_wildfire_weather_hours_per_yr": fire_hrs_yr,
        "annual_solar_ghi_kwh_m2": ghi_kwh_yr,
        "caveat": "ERA5 reanalysis (~9-11 km grid) smooths coastal-range ridge speed-up; site-specific hilltop anemometer masts are required for bankable P50/P90 yield.",
    }

    out_json = BASE_DIR / "data" / "wind_climate_report.json"
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(report, indent=2))

    out_png = BASE_DIR / "discoveries" / "baseline" / "wind_climate_dashboard.png"
    out_png.parent.mkdir(parents=True, exist_ok=True)
    draw_dashboard(sec_freq, sec_energy, monthly_wind, monthly_rain, report, out_png)

    print(json.dumps({k: v for k, v in report.items() if k != "wind_rose_16"}, indent=2))
    print(f"Saved dashboard to {out_png}")


if __name__ == "__main__":
    main()
