# Atacama Geoglyph Discovery — SOTA Multi-Agent Remote-Sensing System

A reproducible, adversarially verified multi-agent satellite remote-sensing architecture for discovering and auditing potentially undocumented pre-Columbian geoglyphs and highland ceremonial earthworks across the hyper-arid **Atacama Desert** (Northern Chile, Southern Peru, and Southwest Bolivia).

---

## Architecture Highlights

1. **Recursive Prompt Architecture (`v0` → `v3 SOTA`)**:
   - [`prompts/architecture_evolution.md`](prompts/architecture_evolution.md) documents the 4-stage recursive engineering audit fixing the 7 structural failure modes of naive LLM geoglyph prompts (coordinate hallucination, unbounded search space, missing archaeomorphological priors, modern-artifact false positives, weak novelty checks, single-sensor fragility, and scout-judge confirmation bias).
   - [`prompts/sota_swarm_prompt.md`](prompts/sota_swarm_prompt.md) provides the copy-paste production `/swarm` master prompt calibrated for **Gemini 4 (`gemini-4-neon-high`)** inside Google Antigravity.
2. **Deterministic Dual-Sensor Tile Harness (`scripts/`)**:
   - [`scripts/tile_engine.py`](scripts/tile_engine.py): Calibrated Web Mercator (`EPSG:3857`) ↔ WGS84 (`EPSG:4326`) fetcher for **Google Satellite** and **Esri World Imagery** with LAB-space CLAHE contrast enhancement, metric scalebars, and Google Maps deep-link generation.
   - [`scripts/scanner.py`](scripts/scanner.py): Multi-tile corridor scanner with OpenCV DoG/Hough/blob pre-screening, automatic exclusion-catalog distance checks, and numbered diagnostic contact sheets.
   - [`scripts/verify_candidate.py`](scripts/verify_candidate.py): Builds 6-panel dual-sensor, multi-zoom (`z16` context, `z18` raw, `z19` CLAHE + Esri `z17→z18` auto-fallback) verification boards against [`data/known_geoglyphs.json`](data/known_geoglyphs.json).
3. **Adversarial Separation of Discovery & Verification**:
   - **6 Regional Scout Sweeps** (Wave 1: `scout-tarapaca`, `scout-loa`, `scout-peru`, `scout-altiplano`; Wave 2: `scout-bolivia-outer`, `scout-chile-peru`) covering >630 km² of high-resolution tiles across Northern Chile, Southern Peru, and SW Bolivia.
   - **Independent Red-Team Verifier** (`verifier`): Re-fetches all proposals from scratch, inspects full-resolution `z15` (2.9 km macro-context) through `z19` CLAHE (0.28 m/px) dual-sensor boards, runs bilingual (`ES`/`EN`) literature & OSM/Wikidata deduplication, and applies a strict 100-point rubric with hard rejection gates.

---

## Verified Discovery Summary (`discoveries/verified_candidates.json`)

| Rank | ID | Site Name | Coordinates | Tradition / Technique | Distance from Nearest Known Complex | Score | Satellite Map |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | **ATC-01** | Opoqueri–Corque Unbuilt Trapezoidal Wedge & Radial *Siq'i* Hub | `-18.569300, -68.010300` | Extractive `complex_panel` (115 m × 14–18 m wedge + >500 m double-line corridor + 4+ km-scale rays) | 105.16 km ESE of Sajama Core | **94 / 100** | [550 m](https://www.google.com/maps/@-18.569300,-68.010300,550m/data=!3m1!1e3) · [250 m](https://www.google.com/maps/@-18.569300,-68.010300,250m/data=!3m1!1e3) |
| 2 | **ATC-02** | Corque–Carangas West Six-Ray Unbuilt *Siq'i* Star Vertex | `-18.550400, -67.968300` | Extractive `linear` (6 rays >2.5 km span converging on unbuilt 6 m × 4 m vertex) | 108.10 km ESE of Sajama Core | **91 / 100** | [550 m](https://www.google.com/maps/@-18.550400,-67.968300,550m/data=!3m1!1e3) · [250 m](https://www.google.com/maps/@-18.550400,-67.968300,250m/data=!3m1!1e3) |
| 3 | **ATC-03** | Macaya–Cosapa Five-Ring Concentric Hilltop *Wak'a* (Ceremonial *Pukara*) | `-18.509600, -68.643450` | Additive `geometric` dry-stone (`pirca`) 5-ring hilltop SCC (140 m × 105 m outer to 22 m × 17 m summit) | 51.03 km SE of Sajama Core | **89 / 100** | [550 m](https://www.google.com/maps/@-18.509600,-68.643450,550m/data=!3m1!1e3) · [250 m](https://www.google.com/maps/@-18.509600,-68.643450,250m/data=!3m1!1e3) |
| 4 | **ATC-04** | Sabaya–Coipasa NW Four-Ring Concentric Volcanic Cone *Wak'a* | `-19.082000, -68.348000` | Additive `geometric` dry-stone (`pirca`) 4-ring volcanic SCC (165 m × 125 m outer + 16 m × 10 m NE annex + radial flank walls) | 121.89 km SE of Sajama Core (~15 km SE of Cerro Pumiri) | **85 / 100** | [550 m](https://www.google.com/maps/@-19.082000,-68.348000,550m/data=!3m1!1e3) · [250 m](https://www.google.com/maps/@-19.082000,-68.348000,250m/data=!3m1!1e3) |

### Red-Team Rejections (Proof of Adversarial Discipline)
- **`ALT-02` (`-18.689550, -68.143850`, 74/100 — REJECTED, modern_exclusion 10/20):** Genuine 10-ray syncretic *calvario* hub, but `z19` CLAHE + Google/Esri epoch comparison revealed an actively maintained/re-roofed modern corrugated-metal (`calamina`) chapel dead-center on the vertex plus a graded road 850 m SE.
- **`ALT-03` (`-18.292150, -68.300750`, 65/100 — REJECTED, modern_exclusion 9/20):** `z19` CLAHE exposed paired parallel 1.6 m-gauge 4×4 vehicle tire ruts along two arms, and `z15` macro-context linked them directly to a paved asphalt highway 1.0 km north and a gravel borrow pit 750 m NNE.
- **Northern Chile & Southern Peru Negative Coverage:** >630 km² scanned across Tarapacá, Río Loa/Antofagasta, Arica-Parinacota, Tacna, Moquegua, and southern Arequipa; every local anomaly drilled to `z18`/`z19` was rigorously excluded as a documented monument (also correcting a 4.9 km coordinate offset for `CL-CHIZA` in `data/known_geoglyphs.json`), 4×4 tracks, mining *calicatas*, informal land-invasion parcel grids (*invasiones*), or non-geoglyph Formative settlements/cemeteries.

---

## Repository Structure

```text
Atacama/
├── AGENTS.md                                  # Lean always-on Antigravity repo grounding rules
├── README.md                                  # Project overview & verified findings
├── prompts/
│   ├── architecture_evolution.md              # Recursive v0 -> v3 SOTA prompt audit
│   └── sota_swarm_prompt.md                   # Production copy-paste /swarm master prompt
├── .agents/skills/atacama-geoglyph-scout/
│   └── SKILL.md                               # Reusable Antigravity scouting & verification skill
├── data/
│   ├── known_geoglyphs.json                   # 20 verified documented complexes + exclusion radii
│   └── target_corridors.json                  # 34 archaeomorphological priority waypoints
├── scripts/
│   ├── tile_engine.py                         # Google + Esri calibrated fetcher, CLAHE, scalebars
│   ├── scanner.py                             # Corridor CV pre-screener & contact-sheet builder
│   └── verify_candidate.py                    # 6-panel dual-sensor verification packet builder
└── discoveries/
    ├── verified_candidates.json               # Authoritative red-team verified catalog
    ├── scouts/*/proposals.json                # Per-sector scout proposals
    └── verification/<ID>/                     # 6-panel boards, z15–z19 crops & packet.json
```

---

## Quick Reproduction

```bash
pip install pillow numpy opencv-python-headless

# Scan a ~1.4 km x 1.4 km corridor at z17 with CV anomaly contact sheet
python3 scripts/scanner.py --lat -18.5693 --lon -68.0103 --zoom 17 --radius 2 --top-k 16 --out-dir /tmp/scan --tag test

# Build a full 6-panel Google + Esri verification board (z16/z18/z19) with exclusion checks
python3 scripts/verify_candidate.py --lat -18.5693 --lon -68.0103 --id TEST-01 --out-dir /tmp/verify
```
