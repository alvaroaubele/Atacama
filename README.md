# Fundo Pantanillos — Multi-Disciplinary Geospatial, Wind, Geological, Erosion & SEIA Intelligence System

A reproducible, adversarially verified multi-agent remote-sensing and technical due-diligence architecture for **Fundo Pantanillos** (~1,100 ha forestry & wind-development estate in Constitución, Región del Maule, Chile; anchor pin `-35.443841, -72.333293`, immediately west of Universidad de Chile's 392 ha *Estación Experimental Dr. Justo Pastor León* at `-35.445688, -72.294167`, straddling paved Ruta L-30-M).

---

## Executive Snapshot (`discoveries/verified_synthesis.json`)

- **Dimensions & Cadastre (`[LIT-SEIA]` + `[OBS-SAT]`):** Historic 1,500 ha León family mountain estate minus the 1978 U. de Chile donation (392 ha official) = **~1,108 ha** residual estate; visually reconstructed operational envelope = **1,108.9 ha** (`645.7 ha` South of Ruta L-30-M + `463.2 ha` North Block; 13.26 km perimeter; pending official CBR Constitución & SII Roles verification).
- **Wind & Grid Breakthrough (`[OBS-SAT]` + `[CALC-ERA5]` + `[LIT-SEIA]`):**
  - **87.25%** of 5-year hourly ERA5 wind energy lies along a single bimodal **SSE (`41.2%`, `7.36 m/s`) / N (`13.8%`)** axis, peaking in winter (**June `5.90 m/s`, +29.7% power**) with steep forested vertical shear (`α = 0.261`, rewarding `130–148 m` hub heights).
  - Multi-epoch `z19` Google vs. Esri audit caught a **brand-new 2×66 kV steel lattice transmission line (`TWR-N1..N4`, 1,384 m @ 140.1° SE)** actively under construction **inside the North Block** (*Nueva Línea 2×66 kV Nueva Nirivilo–Constitución*, DE 104–168/2025) — sterilizing `PK-12` under a 330 m fall-zone setback (while `PK-11` stays clear) and unlocking `<1.5 km` 66 kV PMGD/hybrid injection potential alongside *Parque Eólico El Guanaco / El Maucho* (`RCA 20240700182/2024`, 42×6.6 MW + 190 MW BESS, centroid `-35.4550, -72.3344` inside the South Block).
- **Geology & Geotechnics (`[LIT-SEIA]` + `[CALC-DEM]` + `[OBS-SAT]`):** Paleozoic *Batolito Costero del Sur* / *Complejo Metamórfico* contact stepped across 3 Miocene–Pliocene etchplains (`278–590 m`), blanketed in friable granitic *maicillo* (*grus*) with spheroidal corestones in **NCh 433 Zona Sísmica 3 (`0.63g` 2010 Maule PGA at Constitución)**. Zero hard-rock granite quarries exist on-site (structural concrete aggregates must be imported); piggybacking 25–40 ICP-MS/XRD assays onto mandatory WTG boreholes screens supergene kaolin & SERNAGEOMIN IR-24-119 ionic-clay REE potential (`[HYP-FIELD]`) for `<USD 25k`.
- **Erosion, Hydrology & Wildfire (`[CALC-DEM]` + `[CALC-ERA5]` + `[OBS-SAT]`):** `990.5 mm/yr` mean rain (`1,502 mm` in 2023; `117.8 mm` 24h peak) on compacted 6.6 MW turbine pads amplifies runoff **3.41×** (`+604 m³/pad`, `155 Pa` outfall shear = **38.7×** bare *maicillo* threshold). Confirmed on-estate perennial reservoir `POND-01` (`-35.4400, -72.3328`, ~105×35 m, 45 m N of L-30-M) as a Tier-1 firefighting helicopter/tanker hub.
- **Heritage, *Bosque Maulino* & SEIA (`[OBS-SAT]` + `[LIT-SEIA]`):** Intact 6-structure traditional *casco de fundo* (`HER-01`), Tier-1 broadleaf canyon refuge (`ECO-01`), and upper Río Purapel riparian gallery (`ECO-02`). Ring-fencing **Zone A** (turnkey CONAF PAS 148 / SBAP Art. 38 wind offsets) from **Zone B** (voluntary Ley 20.930 DRC / ARR carbon & biodiversity credits) complies with **Ley 21.600 Art. 51** no-double-counting rules while insulating against the July 2026 *Viento Pacífico Verde* bird-collision EIA precedent.

---

## Interactive 3D Model, Google Earth KML & Metric 3D Mesh

- **Interactive Layer-by-Layer 3D Terrain Viewer:** [`viewer/index.html`](viewer/index.html) — Self-contained native WebGL 3D digital twin built from live AWS Terrarium DEM (`34–590 m` ASL) + Google Satellite orthophoto + official `SEREMI7_ADMIN` Maule GIS vectors. Supports 6 switchable draped terrain layers (*Satellite*, *Cadastre*, *Wind & 66 kV*, *Geology Etchplains*, *Erosion RUSLE*, *Hydrology & Eco*), 7 toggleable 3D object overlays (animated 140 m wind turbines, erected 2×66 kV steel pylons + 330 m red setback fence, conjugate faults, `POND-01` water prism, `ERO-03` beacon, `HER-01` *casco de fundo*, `ECO-01/02` sanctuaries), vertical exaggeration slider (`1.0×–3.5×`), 6 camera presets, and 12 clickable pins.
- **Google Earth / QGIS Master KML:** [`data/fundo_pantanillos_master.kml`](data/fundo_pantanillos_master.kml) — 5-folder KML combining the ~1,109 ha operational envelope, U. de Chile 392 ha exclusion, 2×66 kV line + 330 m setback polygon, 12 verified pins, conjugate lineaments, and official SEREMI Maule roads & hydrography.
- **Metric 3D Mesh (Blender / QGIS / MeshLab):** [`models/fundo_pantanillos_terrain.obj`](models/fundo_pantanillos_terrain.obj) (+ `.mtl` & `1024×1024` satellite texture).

---

## Repository Structure

```text
Atacama/ (Focused on Fundo Pantanillos)
├── AGENTS.md                                  # Epistemic grounding & workspace rules
├── README.md                                  # Executive summary, 3D viewer & KML guide
├── viewer/
│   ├── index.html                             # Standalone interactive WebGL 3D multi-layer viewer
│   └── template.html                          # Source WebGL 3D engine template
├── models/
│   ├── fundo_pantanillos_terrain.obj/.mtl     # Metric 128x128 3D terrain mesh + satellite texture
│   └── pantanillos_3d_payload.json            # Calibrated DEM + Satellite + vector WebGL bundle
├── prompts/
│   ├── architecture_evolution.md              # Recursive v0 -> v3 SOTA prompt audit
│   └── sota_swarm_prompt.md                   # Production copy-paste /swarm master prompt
├── .agents/skills/pantanillos-site-intelligence/
│   └── SKILL.md                               # Reusable multi-disciplinary estate due-diligence skill
├── data/
│   ├── fundo_pantanillos_master.kml           # Master Google Earth / QGIS KML layer pack
│   ├── seremi_maule_vectors.geojson           # Official SEREMI7_ADMIN Maule roads, rivers & localities
│   ├── terrain_metrics.json                   # AWS Terrarium DEM peaks, slopes, RUSLE LS
│   └── wind_climate_report.json               # 5-yr (2021-2025) ERA5 hourly wind/rain/solar stats
├── scripts/
│   ├── terrain_dem.py                         # AWS Terrarium DEM, slope, TPI, RUSLE LS & TWI engine
│   ├── wind_climate.py                        # 5-yr Open-Meteo ERA5 wind rose, Weibull & storm engine
│   ├── imagery_inspector.py                   # Dual-sensor Google z16/18/19 + Esri z16/17-18 board builder
│   ├── build_3d_model.py                      # KML, metric 3D OBJ mesh & WebGL payload generator
│   └── render_3d_viewer.py                    # Standalone viewer/index.html bundler
├── discoveries/
│   ├── verified_synthesis.json                # Independent red-team cross-domain synthesis
│   ├── baseline/                              # DEM, slope, hydrology & ERA5 wind/climate charts
│   ├── cadastre/report.json                   # Operational boundary & land-use inventory
│   ├── wind/report.json                       # Eolic siting, 66 kV line & pad audit
│   ├── geology/report.json                    # Coastal batholith, geotechnics & mineral screening
│   ├── erosion/report.json                    # RUSLE, watersheds, carcavas & wildfire engineering
│   └── heritage_eco/report.json               # Heritage, Bosque Maulino, SEIA & conservation monetization
└── archive/
    └── atacama-geoglyphs/                     # Earlier Atacama Desert geoglyph discovery project (archived)
```
