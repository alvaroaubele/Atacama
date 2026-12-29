---
name: pantanillos-site-intelligence
description: Multi-disciplinary geospatial, topographic DEM, 5-year wind/climate reanalysis, and dual-sensor sub-meter satellite due-diligence workflow for compact forestry and renewable-energy estates (calibrated on Fundo Pantanillos, Constitución, Maule, Chile). Use when analyzing estate boundaries, wind-farm ridge siting, coastal-batholith geology, gully erosion/hydrology, wildfire risk, or heritage/biodiversity SEIA constraints.
---
# Fundo Pantanillos Multi-Disciplinary Site Intelligence Skill

## Workflow
1. **Generate Shared Quantitative Baseline**:
   - `python3 scripts/terrain_dem.py` → builds AWS Terrarium DEM, slope, aspect, TWI, RUSLE LS, and ranked hilltop peaks (`data/terrain_metrics.json` + 3 maps under `discoveries/baseline/`).
   - `python3 scripts/wind_climate.py` → fetches 5-year (2021–2025) hourly ERA5 100 m & 10 m wind + precipitation + radiation (`data/wind_climate_report.json` + dashboard chart).
2. **High-Resolution Dual-Sensor Visual Inspection**:
   - `python3 scripts/imagery_inspector.py --lat <LAT> --lon <LON> --id <ID> --out-dir discoveries/<domain>/checks`
   - Always inspect BOTH Google Satellite (`z18`/`z19 CLAHE`) and Esri World Imagery (`z17`/`z18`) via `view_file` to catch multi-epoch changes (new met-masts, recent clearcuts, expanding *cárcavas*).
3. **Adversarial Cross-Domain Reconciliation**:
   - Cross-check wind ridge siting against steep *maicillo* erosion slopes, *Bosque Maulino* PAS 148 native forest canyons, *Buteo ventralis* / *Lapageria rosea* constraints, and *Parque Eólico El Guanaco / El Maucho* (`RCA 20240700182/2024`) overlap.
