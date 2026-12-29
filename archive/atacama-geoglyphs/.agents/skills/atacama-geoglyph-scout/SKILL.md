---
name: atacama-geoglyph-scout
description: Systematic satellite remote-sensing workflow for discovering and adversarially verifying potentially undocumented pre-Columbian geoglyphs in the Atacama Desert (Northern Chile, Southern Peru, SW Bolivia) using Google Satellite and Esri World Imagery tiles. Use when scouting desert corridors, inspecting satellite contact sheets, or red-team auditing geoglyph candidates. Do not use for general map queries or non-archaeological GIS tasks.
---
# Atacama Geoglyph Scout & Adversarial Verification Skill

## Workflow

### Phase 1 — Reconnaissance Scan (`z=17`)
1. Pick target waypoints from `data/target_corridors.json` (or adjacent 10°–35° dark-varnish slopes along visible paleotrails).
2. Run:
   ```bash
   python3 scripts/scanner.py --lat <LAT> --lon <LON> --zoom 17 --radius 2 --top-k 16 --out-dir discoveries/scouts/<worker> --tag <TAG>
   ```
3. Visually inspect `<TAG>_contact_sheet.png` AND `<TAG>_overview_clahe.png` with `view_file`.
4. Reject obvious mining trenches (*calicatas*), 4×4 tracks, modern roads, and natural alluvial washes immediately.

### Phase 2 — Dual-Sensor High-Resolution Drill-Down (`z=18` & `z=19`)
1. For any promising cell in `<TAG>_index.json`, note its exact `(lat, lon)` (or refine using pixel offsets inside the mosaic) and fetch Google + Esri close-ups:
   ```bash
   python3 scripts/tile_engine.py --lat <LAT> --lon <LON> --zoom 18 --source google --crop 512 --clahe --out <OUT_G>
   python3 scripts/tile_engine.py --lat <LAT> --lon <LON> --zoom 18 --source esri --crop 512 --clahe --out <OUT_E>
   ```
2. Visually inspect BOTH images via `view_file`. Confirm the motif persists across both sensors and is not a shadow, drainage channel, or vehicle scar.
3. Save surviving proposals to `discoveries/scouts/<worker>/proposals.json`.

### Phase 3 — Independent Adversarial Verification
1. Run `scripts/verify_candidate.py --lat <LAT> --lon <LON> --id <CAND_ID>` to generate the 6-panel dual-sensor multi-zoom board (`z16/z18/z19`) and compute distances against `data/known_geoglyphs.json`.
2. Visually inspect `verification_board.png` with `view_file` looking specifically for disqualifiers in `z16` context (nearby mines, roads, drill pads, ruins) and `z19` micro-detail (tire ruts, sharp bulldozer berms).
3. Run Spanish + English web searches for the region/quebrada + "geoglifos" / "geoglyphs" to verify novelty.
4. Score strictly on the 100-point rubric in `prompts/sota_swarm_prompt.md`. Reject anything `< 65/100` or failing a hard gate.
