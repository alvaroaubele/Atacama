# Recursive Prompt Architecture Evolution — Fundo Pantanillos (`v0` -> `v1` -> `v2` -> `v3 SOTA`)

This document records the 4-pass recursive prompt-engineering transformation adapting our SOTA remote-sensing swarm methodology from a **broad 105,000 km² single-domain discovery sweep (Atacama)** into a **hyper-focused 1,100 ha multi-disciplinary estate intelligence & technical due-diligence swarm** for **Fundo Pantanillos** (Constitución, Región del Maule, Chile; reference pin `-35.443841, -72.333293`).

---

## Pass 0 — Raw Request Failure-Mode Audit (`v0`)

### Raw Objective
> *"Repeat the Atacama swarm on Fundo Pantanillos (~1,100 ha west of Estación Experimental Dr. Justo Pastor León, extending north of the road). Look online for exact dimensions/coordinates; study every viable topic (geology, minerals, erosion, wind/eolic development with hilltop towers, archaeology, ecology); recursively improve the prompt to SOTA."*

### Six Structural Failure Modes When Naively Porting a Desert-Discovery Prompt to a 1,100 ha Coastal-Range Forestry Estate
1. **Scale Inversion Error (Wide-Search vs. Deep-Stack):** At 105,000 km², the bottleneck is *spatial recall*. At **1,100 ha (~11 km²)**, every single hectare can be inspected at `0.25–0.50 m/px`; the real bottleneck is **cross-disciplinary quantitative depth** (DEM slopes, 5-year hourly wind roses, RUSLE erosion factors, SEIA regulatory constraints, and geotechnical bedrock/saprolite limits).
2. **Cadastre & Boundary Hallucination Trap:** Private rural Chilean *fundos* rarely publish full CBR (*Conservador de Bienes Raíces*) polygon shapefiles on the open web. An unconstrained agent either invents fake parcel vertices or conflates the **~380–410 ha Estación Experimental Dr. Justo Pastor León** (donated 1978 to Universidad de Chile) with the remaining **~1,100 ha León family Fundo Pantanillos** (straddling Ruta L-30-M to the north and Cerro Pantanillos to the south).
3. **Unquantified "Hand-Wavy" Domain Claims:** Without live numerical telemetry (AWS Terrarium DEM + ERA5 100 m hourly wind/precipitation archive), agents write generic textbook prose ("Constitución has good wind and granitic erosion") instead of site-calibrated elevation peaks, Weibull `k/c` parameters, wind power density (`W/m²`), RUSLE topographic LS hotspots, and exact coordinates of visible ridge towers and active gullies (*cárcavas*).
4. **Siloed Discipline Blindness (Missing Cross-Domain Conflicts):** On a 1,100 ha forestry + wind-development estate, the highest-value insights live at **domain intersections**:
   - *Wind × Geology/Erosion:* Ridge-top turbine pads and 15 m-wide crane access roads cut into deeply weathered coastal granite (*maicillo/grus*) can trigger catastrophic gully erosion (*cárcavas*) and foundation settlement if sited on high-LS slopes without drainage engineering.
   - *Wind × Ecology/SEIA:* Native *Bosque Maulino* remnants (*Nothofagus glauca* / hualo, *N. alessandrii* / ruil, *Lapageria rosea* / copihue) and raptor nesting corridors (*Buteo ventralis*) directly govern PAS 148/149 permits and DIA vs. EIA pathways (as proven by the July 2026 *Viento Pacífico Verde* EIA and the approved *Parque Eólico El Guanaco / El Maucho* RCA `20240700182/2024` centered at `-35.4550, -72.3344`).
   - *Forestry × Wildfire × Wind:* Post-2017 *Las Máquinas / Santa Olga* megafire pine regeneration creates severe fuel continuity across ridge corridors unless managed via strategic fuelbreaks integrated with wind-farm road networks.
5. **Single-Date Optical Blindness in Forested Terrain:** Unlike hyper-arid desert rock, temperate coastal forestry estates change rapidly via timber harvesting, post-fire regrowth, and road construction. Multi-epoch comparison between **Google Satellite** and **Esri World Imagery** reveals recent clearcuts, new met-mast pads, and active erosion progression!
6. **Uncorrelated Verification Bias:** Without an independent red-team auditor checking specialist claims against raw `z18`/`z19` crops, DEM arrays, and public SEIA/academic sources, optimistic engineering or mineral claims slip through unchallenged.

---

## Pass 1 — Multi-Disciplinary Swarm Topology & Gemini-4 Calibration (`v1`)

### Architecture Shift: Geographic Sharding → Functional Domain Sharding + Shared Quantitative Baseline
Instead of splitting the 1,100 ha estate into 4 geographic quadrants (which would fragment watersheds, wind corridors, and geological units), we pre-compute a **shared deterministic quantitative baseline** (`terrain_metrics.json`, `wind_climate_report.json`, calibrated DEM/slope/TWI maps) and fan out **5 domain-specialist workers** in parallel (`workspace: inherit`, strictly disjoint folders under `discoveries/<domain>/`):

| Worker | Discipline Owned | Core Empirical Inputs |
| :--- | :--- | :--- |
| `spec-cadastre` | Boundaries, Cadastre & Land-Use Geometry | Online U. de Chile/SEIA/CBR clues + `z14`–`z17` Google/Esri multi-epoch mapping + DEM watershed divides |
| `spec-wind` | Eolic Resource, Ridge Towers & Turbine Siting | 5-yr ERA5 100 m wind rose/Weibull + DEM ridge speed-up + `z19` hilltop met-mast/pad visual scan + `El Guanaco / El Maucho` RCA `20240700182/2024` |
| `spec-geology` | Geology, Mineralogy & Geotechnics | Coastal Batholith (*Batolito Costero*) / *grus-maicillo* literature (`Invest. Geogr. 2000`) + `z18/z19` outcrop/quarry/borrow-pit audit + industrial mineral & foundation assessment |
| `spec-erosion` | Erosion, Hydrology, Soils & Wildfire Hazard | DEM RUSLE LS + TWI + ERA5 storm rainfall + `z18/z19` visual gully (*cárcava*), clearcut, *pantanillo* wetland & post-2017 firebreak audit |
| `spec-heritage-eco` | Archaeology, Heritage & Biodiversity / SEIA | `z18/z19` historic structure/heritage scan + native *Bosque Maulino* canyon refugia mapping + SEIA PAS 148/149/156/CMN & avifauna/carbon-credit audit |
| `verifier-pantanillos` | Independent Red-Team & Cross-Domain Synthesizer | Fresh-context audit of all 5 reports, visual spot-checks of reported lat/lons, confidence grading (`VERIFIED` / `INFERRED` / `NEEDS_FIELD_CHECK`), and Cross-Domain Conflict/Synergy Matrix |

---

## Pass 2 — Empirical Grounding & Epistemic Calibration (`v2`)

### Hard Epistemic Tiering (Anti-Hallucination Contract)
Every factual claim across all 5 domains MUST carry an explicit evidence tier:
- **`[OBS-SAT]`** — Directly observed and coordinate-pinned on fetched `z18`/`z19` Google Satellite and/or Esri World Imagery tiles (`view_file` verified).
- **`[CALC-DEM]` / `[CALC-ERA5]`** — Mathematically computed from live AWS Terrarium elevation rasters or 5-year (2021–2025) Open-Meteo ERA5 hourly reanalysis arrays.
- **`[LIT-SEIA]`** — Sourced from verified public records (SEIA RCA `20240700182/2024`, Universidad de Chile theses, *Investigaciones Geográficas*, SERNAGEOMIN, Reforestemos).
- **`[HYP-FIELD]`** — Scientifically grounded hypothesis requiring on-site measurement (e.g., CBR title deeds/SII shapefile for exact legal fence line, borehole SPT for turbine foundations, mast-calibrated wind shear, or ground pedestrian survey for *ruil* / *piedras tacitas*).

### Boundary Honesty Rule
Because private Chilean rural CBR polygons are behind paywalled notary/SII registries, `spec-cadastre` MUST explicitly distinguish:
1. **Verified Legal/Historical Anchors** (1,500 ha historic León family estate minus 380–410 ha 1978 donation to U. de Chile = ~1,100 ha remaining; Ruta L-30-M corridor; Santa Olga / La Pitra / San Ramón / Cerro Pantanillos / Río Purapel).
2. **High-Confidence Visual Operational Footprint** (delineated from clearcut harvest blocks, perimeter firebreaks, ridge boundaries, and contrast with the U. de Chile restoration block to the east and San Ramón parcels to the NW — clearly labeled as an *estimated operational polygon pending CBR/SII ROL verification*).

---

## Pass 3 — SOTA Executable Estate-Intelligence System (`v3`)

Fuses the production `/swarm` master prompt (`prompts/sota_swarm_prompt.md`) with three deterministic Python scientific modules (`scripts/terrain_dem.py`, `scripts/wind_climate.py`, `scripts/imagery_inspector.py`), `AGENTS.md`, and a reusable Antigravity skill (`.agents/skills/pantanillos-site-intelligence/SKILL.md`), transforming a 1,100 ha forestry estate into a **quantitative, investment- and engineering-grade digital twin** in one autonomous swarm run.
