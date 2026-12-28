# Atacama Geoglyph Discovery — Repository Agent Rules

## Core Grounding Invariants
- **Never hallucinate coordinates.** Every candidate `(lat, lon)` MUST come from a live satellite image fetched by `scripts/scanner.py`, `scripts/tile_engine.py`, or `scripts/verify_candidate.py` and visually inspected via `view_file`.
- **Dual-sensor persistence is mandatory.** Every admitted candidate MUST be visible on BOTH Google Satellite and Esri World Imagery at `z=18` or `z=19`.
- **Run spatial exclusion before claiming novelty.** Always check `data/known_geoglyphs.json` distances and run bilingual (`ES`/`EN`) web searches for the coordinates and nearest named quebrada/cerro.
- **Separate discovery from verification.** Regional scouts write proposals to `discoveries/scouts/<worker>/proposals.json`; only the independent verifier approves final candidates into `discoveries/verified_candidates.json`.

## Workspace & Swarm Hygiene
- Use `workspace: inherit` for all swarm workers; keep file writes strictly disjoint by worker folder.
- Never commit raw high-volume temporary scan caches (`discoveries/scouts/*/tmp*`); keep verified candidate packets, boards, and structured JSON artifacts clean.
- Use exact Google Maps satellite links: `https://www.google.com/maps/@<lat>,<lon>,<span_m>m/data=!3m1!1e3`.
