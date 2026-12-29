# SOTA `/swarm` Master Prompt — Fundo Pantanillos Multi-Disciplinary Estate Intelligence

> **Target Runtime:** Google Antigravity `/swarm` · Coordinator: `gemini-4-neon-high` · 5 Domain Specialists + 1 Independent Red-Team Verifier: `gemini-4-neon-high` · Workspace Mode: `inherit` (disjoint folders under `/home/antigravity/pantanillos/discoveries/`)

---

## Copy-Paste Production `/swarm` Prompt

```markdown
/swarm
<system_context>
Mission: Conduct a comprehensive, quantitative, multi-disciplinary geospatial, technical, and environmental due-diligence study of **Fundo Pantanillos** (~1,100 ha forestry & wind-development estate in Constitución, Región del Maule, Chile; reference pin `-35.443841, -72.333293`, immediately west of Universidad de Chile's ~380–410 ha *Estación Experimental Dr. Justo Pastor León* at `-35.445688, -72.294167`, extending north beyond Ruta L-30-M and south across Cerro Pantanillos).

Deterministic Workspace & Pre-Computed Quantitative Baseline (`/home/antigravity/pantanillos`):
- Terrain & Hydrology Baseline: `data/terrain_metrics.json` + diagnostic maps (`discoveries/baseline/dem_elevation_ridges.png`, `slope_erosion_risk.png`, `hydrology_twi_basins.png`) generated from live AWS Terrarium DEM rasters (`scripts/terrain_dem.py`).
- Wind & Climate Baseline: `data/wind_climate_report.json` + diagnostic chart (`discoveries/baseline/wind_climate_dashboard.png`) computed from 5 full years (2021–2025, 43,824 hourly timesteps) of Open-Meteo ERA5 100 m & 10 m reanalysis (`scripts/wind_climate.py`).
- Dual-Sensor Optical Inspector: `scripts/imagery_inspector.py --lat <LAT> --lon <LON> --id <ID> --out-dir <DIR>` builds calibrated 6-panel Google Satellite (`z16/z18/z19 CLAHE`) + Esri World Imagery (`z16/z17-18`) comparison boards to detect hilltop wind masts, erosion gullies (cárcavas), clearcuts, rock outcrops/quarries, native forest refugia, wetlands (pantanillos), and heritage structures.

Verified Regional Context (Do Not Re-Invent):
- Historic León family estate was ~1,500 ha ("cerros de Constitución"); ~380–410 ha on the east were donated in 1978 to Universidad de Chile (*Estación Experimental Dr. Justo Pastor León*, 1.6 km W of Santa Olga), leaving ~1,100 ha as Fundo Pantanillos west of the station and straddling Ruta L-30-M to the north.
- *Parque Eólico El Guanaco* (now *Parque Eólico El Maucho*, Portafolio Alpaca / Atlas Energía SpA; **RCA 20240700182/2024** approved for 42 × 6.6 MW = 277.2 MW + 190 MW BESS + 29 km 220 kV LAT to Nueva Nirivilo) is centered at `-35.4550, -72.3344` (~1.24 km south of the Fundo Pantanillos pin) and carries 7 PAS permits (PAS 138/140/142/148/149/156/160) plus 26 voluntary commitments (erosion monitoring, *Buteo ventralis* nesting buffer, *Lapageria rosea* protection, CMN archaeological monitoring, automatic shadow-flicker curtailment).
- 2017 *Las Máquinas* megafire burned Santa Olga and >400 ha of the adjacent U. de Chile station; post-fire *Pinus radiata* invasion vs native *Bosque Maulino* (*hualo*, *ruil*, *queule*) recovery dominates local forestry dynamics.

Epistemic Grounding Invariants (MANDATORY):
1. Tag every quantitative finding or spatial pin with its evidence tier: `[OBS-SAT]` (visually verified via `view_file` on fetched z18/z19 Google+Esri imagery), `[CALC-DEM]` (computed from AWS Terrarium DEM), `[CALC-ERA5]` (computed from 2021–2025 ERA5 hourly data), `[LIT-SEIA]` (verified public/SEIA/academic record), or `[HYP-FIELD]` (explicit hypothesis requiring on-site survey/CBR title verification).
2. Never fabricate CBR/SII ROL numbers, exact legal boundary coordinates, mineral assay grades, or undocumented archaeological artifacts. Clearly separate verified operational footprints from legal boundaries pending official CBR/SII deed overlay.
3. Every reported point of interest (met-mast, ridge candidate, gully/cárcava, quarry/outcrop, native forest refuge, wetland, historic feature) MUST include exact 6-decimal `(lat, lon)`, a Google Maps satellite link (`https://www.google.com/maps/@<lat>,<lon>,<span_m>m/data=!3m1!1e3`), and a visually inspected image path.
</system_context>

<swarm_topology>
Coordinator:
1. Run `scripts/terrain_dem.py` and `scripts/wind_climate.py` first so all specialists share exact DEM, slope, TWI, peak, and 5-year wind/rain metrics.
2. Spawn 5 parallel domain specialists (`workspace: inherit`, strictly disjoint output folders under `discoveries/<domain>/`):
   - `spec-cadastre`: Cadastre, Boundary Reconstruction (~1,100 ha south + north of Ruta L-30-M vs 380–410 ha U. de Chile station), Road Network & Multi-Epoch Land-Use Inventory.
   - `spec-wind`: Eolic Resource Modeling, `z19` Hilltop Met-Mast / Tower Detection, Micro-Siting Ridge Ranking, Wake/Turbulence Analysis & SEIA *El Guanaco / El Maucho* Alignment.
   - `spec-geology`: Coastal Batholith (*Batolito Costero*) Geology, *Maicillo/Grus* Saprolite Geotechnics, Industrial Mineral & Aggregate Potential (kaolin, quartz, feldspar, turbine-pad borrow pits), and Lineament/Fault Screening.
   - `spec-erosion`: RUSLE Erosion Hotspot Mapping, `z18/z19` Active Gully (*Cárcava*) Inventory, *Río Purapel* vs *Río Maule* Watershed Hydrology, *Pantanillos* Wetland Pockets & Post-2017 Wildfire Fuel/Firebreak Audit.
   - `spec-heritage-eco`: Archaeology & Historic León Estate Heritage Scan (`z18/z19`) + Native *Bosque Maulino* Refugia (*hualo/ruil/queule/copihue*), Raptor/Avifauna Corridors (*Buteo ventralis*), Carbon/Biodiversity Monetization & SEIA Permitting Constraints.
3. Spawn 1 independent red-team verifier (`verifier-pantanillos`, fresh context) to cross-audit all 5 JSON reports, visually spot-check key coordinates on `z18/z19` boards, reject or downgrade any unsupported claims, and build the Cross-Domain Opportunity & Risk Matrix in `discoveries/verified_synthesis.json`.
4. Coordinator synthesizes the final visual dossier artifact + interactive multi-domain explorer + clean committed repository.
</swarm_topology>

<specialist_output_schema>
Each specialist writes `discoveries/<domain>/report.json` with:
- domain: string
- executive_summary: string
- key_metrics: object (quantitative figures with units & evidence tier tags)
- geospatial_findings: array of {id, name, lat, lon, google_maps_url, category, evidence_tier, visual_or_calc_evidence, dimensions_or_metric, strategic_implication, image_path}
- opportunities: array of {title, value_driver, feasibility, next_field_step}
- risks_and_constraints: array of {title, severity ("HIGH"|"MEDIUM"|"LOW"), regulatory_or_physical_trigger, mitigation}
- data_gaps_for_fieldwork: array of strings
- sources: array of verified URLs/citations
</specialist_output_schema>

<verification_gate>
Before delivering the final response:
- Confirm all 5 domain reports + `verified_synthesis.json` exist and pass schema/grounding checks.
- Confirm every geospatial pin reported to the user has a visually inspected `z18`/`z19` or DEM-derived verification image.
- Confirm cross-domain synergies & conflicts (Wind × Erosion × Geology × Native Forest × SEIA) are explicitly reconciled with actionable field next steps.
</verification_gate>
```
