# Fundo Pantanillos 3D Digital Twin — Multi-Expert Visualization & Family UX Consensus (`v4 Hyper-Real`)

Settled specification produced by a 4-specialist visualization panel addressing photorealism, dynamic physics visualizations, and non-technical family accessibility across all 6 thematic layers.

---

## 1. 3D Art Direction & WebGL2 PBR Overhaul (Expert #1)
- **Root Diagnosis of `v3` "Toy" Appearance:** Procedural assets were 2×–10× oversized relative to the `1 unit = 1 km` terrain scale, lacked cast terrain shadows, and used bright single-color primitives.
- **Terrain Raymarched Cast Shadows (`uDemTex`):** Upload `dem_ao.png` on `TEXTURE1` with `gl.NEAREST` (preventing 16-bit R+G carry corruption) and run a 16-step jittered heightfield shadow raymarch toward `uSunDir` (`raymarchTerrainShadow`) with soft coastal penumbra + slope-aware granite/*maicillo* micro-detail + optional GPU screen-space `10 m / 50 m` contours.
- **True 1:1 Metric Photorealistic Assets:**
  - **140 m Wind Turbines:** Beveled `52×38 m` gravel crane hardstand, octagonal concrete plinth, base steel flange + door, 20-sided tapered off-white tower (`140 m` hub), contoured nacelle with rear cooler louvers + met-mast + ICAO strobe, ogive nose spinner, 3 twisted NACA airfoil blades (`82 m` each) with red aviation tip bands rotating at realistic ~8 RPM, plus subtle terrain-grounded contact & sun-tracked tower shadow.
  - **2×66 kV Lattice Pylons (`TWR-N1..N4`):** Authentic `38.5 m` Eiffel-waist weathered galvanized steel (`[0.44, 0.47, 0.50]`, `metallic=0.72`), gravel pad + 4 concrete piers, 3-tier double-circuit arms, 6 dark ceramic insulator strings, and 7 fine metallic ACSR catenary wires (6 phase + 1 OPGW ground wire).
  - **Chilean *Casco de Fundo* (`HER-01`):** `~108×78 m` compound with compacted earth courtyard, perimeter adobe wall, single-story cream-adobe L-shaped *casa patronal* (`4 m` walls), recessed dark timber veranda (*corredor*) + 14 wooden posts, overhanging weathered *teja* clay-terracotta roofs, separate weathered zinc-roof forestry *galpón*, and caretaker cottage.
  - ***Bosque Maulino* (`ECO-01`/`ECO-02`):** 115 instanced terrain-hugging multi-lobe native crowns (1 WebGL2 instanced draw call) with vertex-baked canopy AO in authentic muted z15 satellite *hualo/peumo* forest hues (`[0.05..0.13, 0.11..0.16, 0.06..0.08]`).
  - **`POND-01` Reservoir (*Tranque*):** Grounded `105×32 m` recessed basin with sloped earthen embankment berm, damp dark-clay littoral margin, deep slate-teal/olive natural water, Schlick Fresnel (`F0=0.02`), and fine capillary wind ripples + solar glint.

## 2. Wind Resource & 3D Fluid-Flow Animation (Expert #2)
- **Physics-Calibrated 140 m Wind Field (`256×256` grid):** Computes `TPI_450`, ERA5 vertical shear (`α = 0.261`), coastal elevation gain, ridge speed-up, gully sheltering, and `SSE→NNW` (`158°→338°`) windward/leeward aspect modulation (`3.5 m/s` gullies → `8.3+ m/s` exposed ridges).
- **360 Animated Terrain-Hugging Wind Streamlines (`progWindStream`):** Glowing tapered ribbons skimming `15–55 m` above the 3D terrain; velocity & color dynamically follow local wind intensity (`<4.5 m/s` teal → `5.5 m/s` cyan → `7.2–8.5+ m/s` amber/gold).
- **Helical Turbine Wake Plumes (`progWake`) & 330 m Capsule Setback:** Subtle translucent downwind wakes synced to blade rotation + true rounded 330 m stadium capsule around `TWR-N1..N4` with `45°` safety hatching and `PK-12` (blocked) vs `PK-11` (clear) indicator rings.
- **Live Cursor Terrain & Wind Probe:** Hovering over the 3D landscape displays instantaneous Elevation (m), Estimated 140 m Wind (m/s), and Slope (°) in the HUD.

## 3. Cadastre, Structural Geology & Erosion Upgrades (Expert #3)
- **Cadastre (~1,109 ha):** Marching-squares `50 m` contours, 3-pass paved Ruta L-30-M highway styling, cased Cyan/Gold block boundaries, `45°` emerald hatched U. de Chile exclusion, and lowered `22 m` laser boundary ribbons + corner survey beacons.
- **Geology & 3-Tier Etchplains:** Luminance-preserving translucent hypsometric tinting preserving satellite foliage/roads underneath, `25 m`/`50 m` contours, `75°` dipping 3D structural fault planes with strike-slip chevrons, spheroidal *maicillo* corestones in the pedestal skirt, and an inline *Batolito Costero* strata legend.
- **Erosion & RUSLE Slope Risk:** Thresholded hazard mask (`<15°` safe ridges remain 100% pure satellite; `18°–38°+` scarps glow amber→crimson), **animated downhill storm-runoff streaks** (`progRunoff`) down `ERO-03`/`ERO-02`, and a terrain-conformed engineering caliper radar ring replacing the old red lollipop.

## 4. Hydrology, Ecology & Bilingual (`ES`/`EN`) Family UX (Expert #4)
- **Hydrology & Wildfire Defense:** Downhill-oriented **animated luminous stream pulses** (`progHydroFlow`) along all 13 SEREMI rivers/quebradas, radial emerald *Bosque Maulino* buffer auras (`ECO-01`/`ECO-02`), and a **1.5 km helicopter/tanker wildfire response radius ring** around `POND-01`.
- **Bilingual (`ES` / `EN`) 6-Step Guided Family Tour:** Smooth automated camera flights + layer switches + warm plain-language narration for every family member, plus a **"¿Qué significa? / Glossary"** visual modal, gradient colorbars per active layer, depth-sorted pin decluttering, and mobile bottom-sheet inspector.
