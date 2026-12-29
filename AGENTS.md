# Fundo Pantanillos Geospatial Intelligence — Repository Rules

- **Evidence-tier every claim:** Tag every metric/finding with `[OBS-SAT]`, `[CALC-DEM]`, `[CALC-ERA5]`, `[LIT-SEIA]`, or `[HYP-FIELD]`.
- **Never hallucinate legal boundaries or subsurface grades:** Distinguish visually inferred operational parcel boundaries from official CBR/SII ROL polygons, and distinguish surface geological potential from drilled mineral assays.
- **Coordinate grounding:** Every point of interest MUST come from a live fetched satellite tile (`scripts/imagery_inspector.py`) or calibrated DEM peak/grid (`scripts/terrain_dem.py`) and be visually verified via `view_file`.
- **Disjoint swarm ownership:** Use `workspace: inherit`; each specialist writes strictly inside `discoveries/<domain>/`, and only `verifier-pantanillos` writes `discoveries/verified_synthesis.json`.
- **Exact Google Maps satellite links:** `https://www.google.com/maps/@<lat>,<lon>,<span_m>m/data=!3m1!1e3`.
