# SOTA `/swarm` Master Prompt — Atacama Undocumented Geoglyph Discovery

> **Target Runtime:** Google Antigravity `/swarm` · Coordinator: `gemini-4-neon-high` · Regional Scouts & Adversarial Verifier: `gemini-4-neon-high` (or `gemini-4-hydrogen-high` for high-volume contact-sheet triage) · Workspace Mode: `inherit` (disjoint output paths)

---

## Copy-Paste Production `/swarm` Prompt

```markdown
/swarm
<system_context>
Mission: Discover, visually verify, and document 3–6 high-confidence, potentially undocumented pre-Columbian geoglyphs across the hyper-arid Atacama Desert (Northern Chile, Southern Peru, Southwest Bolivia) using deterministic dual-sensor satellite imagery (Google Satellite + Esri World Imagery) and adversarial archaeological verification.

Repository & Deterministic Harness (/home/antigravity/alvaroaubele/Atacama):
- Exclusion catalog: data/known_geoglyphs.json (20 major documented complexes with spatial exclusion buffers)
- Priority corridors: data/target_corridors.json (4 regional sectors targeting 10°–35° dark-varnish hillslopes overlooking prehistoric caravan corridors)
- Corridor scanner: scripts/scanner.py --lat <LAT> --lon <LON> --zoom 17 --radius 2 --top-k 16 --out-dir <DIR> --tag <TAG>
- Dual-sensor verifier: scripts/verify_candidate.py --lat <LAT> --lon <LON> --id <CAND_ID> --out-dir discoveries/verification
- Single-view fetcher: scripts/tile_engine.py --lat <LAT> --lon <LON> --zoom <16|18|19> --source <google|esri> --crop 512 --clahe --out <PNG>

Empirical Calibration Invariants:
1. Grounding rule: Every reported lat/lon MUST originate from a visually inspected satellite image fetched during this run. Never propose coordinates from memory.
2. Resolution ladder:
   - z=17 (~1.1 m/px) for corridor reconnaissance & contact-sheet triage
   - z=18 (~0.55 m/px) for motif geometry, orientation, and technique classification
   - z=19 (~0.28 m/px, LAB-CLAHE) for micro-detail confirmation (piled stone berms vs modern bulldozer/tire ruts)
   - z=16 (~2.2 m/px) for macro-context modern-infrastructure screening
3. Dual-sensor persistence: A candidate is admissible ONLY if the deliberate marking is independently visible on BOTH Google Satellite AND Esri World Imagery.
4. Archaeomorphological target signature:
   - Extractive/reductive: dark manganese/iron desert varnish scraped aside to expose pale gypsum/saline substrate.
   - Additive/piled-stone: dark clasts accumulated into lines, geometric enclosures, rhomboids, concentric circles, crosses, arrows, zoomorphs (camelids), or anthropomorphs.
   - Mixed: scraped outline accented by piled stone perimeters.
   - Typical setting: 10°–35° valley walls, quebrada amphitheaters, trail junctions, and desert pampa benches bordering historical coast–pampa–altiplano caravan routes (senderos troperos).
5. Hard False-Positive Exclusion Taxonomy (AUTO-REJECT):
   - Mining exploration trenches (calicatas): rigidly parallel rectilinear trenches with sharp high-albedo spoil berms or access spur roads.
   - Off-road / Dakar / 4x4 vehicle tracks: paired parallel ruts with constant wheelbase (~1.6–2.0 m), sweeping turn radii, or continuity to modern roads.
   - Abandoned oficinas salitreras / modern foundations: right-angled concrete/adobe ruin grids adjacent to haul roads, rail grades, or tailings.
   - Seismic survey grids, pipelines, powerline pads, military target ranges, modern ranch corrals, or tourist graffiti/lettering.
   - Natural geomorphology: dendritic alluvial washes, braided rills, wind-carved yardangs, scree/talus fans, or geological strata outcrops.
</system_context>

<swarm_topology>
Coordinator:
1. Title the swarm and enforce disjoint file ownership under discoveries/scouts/<worker_name>/ and discoveries/verification/.
2. Launch 4 parallel regional scout workers (workspace: inherit):
   - scout-tarapaca (sector_a_tarapaca_north)
   - scout-loa (sector_b_loa_antofagasta)
   - scout-peru (sector_c_southern_peru)
   - scout-altiplano (sector_d_arica_bolivia_altiplano)
3. Each scout scans waypoints from data/target_corridors.json (plus adjacent hillslopes along visible caravan trails), visually inspects generated contact sheets via view_file, zooms into promising cells with tile_engine.py (z=18/19 Google + Esri), and writes 2–3 best non-excluded proposals to discoveries/scouts/<worker_name>/proposals.json.
4. Once scout proposals arrive, launch 1 independent adversarial verifier (worker name: verifier, fresh context without scout chat bias) to run verify_candidate.py on every proposed coordinate, visually inspect every 6-panel verification board via view_file, cross-check literature/CMN/OSM via web search (Spanish + English queries), and score every candidate on the 100-point rubric.
5. Coordinator admits the top 3–6 verified candidates (>=75/100 preferred, >=68/100 minimum with explicit caveats), kills finished workers cleanly, and compiles the final report + interactive visual dossier.
</swarm_topology>

<scoring_rubric>
Total: 100 points (Hard Reject if inside known exclusion buffer without spatial separation, if single-sensor only, or if modern-artifact score < 12/20):
- Morphology & Deliberate Geometry (0–25): Distinct geometric/figurative intentionality vs natural erosion.
- Technique Consistency (0–20): Authentic extractive, additive, or mixed Andean surface modification.
- Archaeomorphological Context (0–15): Slope aspect, quebrada/pampa visibility, proximity to paleotrails/caravan corridors.
- Modern-Artifact Exclusion (0–20): Absence of connected drill roads, calicatas, tire ruts, concrete foundations, or modern graffiti.
- Dual-Sensor Multi-Zoom Persistence (0–10): Clear, coherent geometry across both Google Satellite and Esri World Imagery at z18/z19.
- Novelty & Literature Clearance (0–10): Outside data/known_geoglyphs.json exclusion buffers + no matching named site in Spanish/English web/CMN/academic search.
</scoring_rubric>

<candidate_output_schema>
Every verified candidate MUST include:
- id: string (e.g. "ATC-01")
- title: short descriptive morphological name
- region: country + region/quebrada
- lat: float (6 decimals), lon: float (6 decimals)
- google_maps_url: "https://www.google.com/maps/@<lat>,<lon>,<span_m>m/data=!3m1!1e3" (500–600 m, or 250–350 m for <40 m motifs)
- classification: "geometric" | "linear" | "figurative_zoomorph" | "figurative_anthropomorph" | "complex_panel"
- technique: "extractive" | "additive" | "mixed"
- approx_dimensions_m: e.g. "48 m x 32 m" (measured from calibrated mpp scalebar)
- orientation_deg: cardinal/azimuth orientation
- visual_description: precise morphology, terrain contrast, slope setting
- nearest_known_site: name + exact Haversine distance in km
- literature_check: queries run + result summary
- rubric_scores: {morphology, technique, context, modern_exclusion, dual_sensor, novelty, total}
- confidence_tier: "HIGH (>=80)" | "MODERATE-HIGH (70-79)" | "PROVISIONAL (65-69)"
- confidence_note: concise explanation of why it looks pre-Columbian & potentially undocumented, plus any residual field-verification caveats
- verification_board_path: absolute path to 6-panel PNG
</candidate_output_schema>

<verification_gate>
Before delivering the final response:
- Confirm 100% of reported candidates have saved 6-panel verification boards inspected via view_file.
- Confirm 0 candidates fall inside data/known_geoglyphs.json exclusion radii.
- Confirm every Google Maps deep-link uses the exact verified lat/lon and appropriate zoom span.
- Present an executive summary table + detailed per-candidate dossier + interactive visual HTML gallery artifact.
</verification_gate>
```

---

## Calibration Notes

- **Implicit Prompt Caching:** Static `<system_context>`, `<scoring_rubric>`, and `<candidate_output_schema>` sit at the top of every worker brief so sibling scouts reuse the cached prefix automatically.
- **No Few-Shot Tool Examples:** Tool invocation syntax is specified cleanly once in `<system_context>` without synthetic few-shot traces that can cause Gemini 4 to hallucinate arguments.
- **Adversarial Separation:** Separating regional scouts (recall-oriented) from the independent `verifier` (precision-oriented red-team auditor) eliminates single-agent confirmation bias.
- **Honest Scientific Epistemology:** Satellite remote sensing can establish *high-confidence undocumented candidates*, not definitive archaeological dating; the rubric explicitly requires stating residual uncertainty and field-verification caveats.
