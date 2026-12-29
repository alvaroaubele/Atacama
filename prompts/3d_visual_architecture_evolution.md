# Recursive Visual Prompt & Rendering Architecture — Fundo Pantanillos 3D Digital Twin (`v1` -> `v2` -> `v3 SOTA`)

This document records the iterative visual-engineering refinement applied to elevate the Fundo Pantanillos 3D terrain viewer from a functional GIS prototype (`v1`) to a **hyperrealistic, high-definition, physically-based WebGL2 digital twin (`v3 SOTA`)** with zero external CDN dependencies.

---

## Pass 0 — Adversarial Visual Audit of `v1` (From Chrome QA Screenshots)

| Defect Observed in `v1` | Root Cause | Impact on Realism |
| :--- | :--- | :--- |
| Blurry satellite vegetation & logging roads | `512×512` `z=14` texture (~14 m/px) over `96×96` DEM (`75 m` grid spacing) | Terrain looked low-res and softened sharp quebrada scarps |
| Terrain floating in flat dark void | No sky dome, no atmospheric scattering, no 3D geological base skirt | Felt like a floating cardboard tile rather than a coastal mountain massif |
| Blocky box primitives | Turbines, 66 kV pylons, *casco de fundo*, and *Bosque Maulino* rendered from stretched cubes | Broke photographic immersion on close-up camera presets |
| Flat Lambert shading | Single diffuse dot-product, no valley ambient occlusion, no specular water/metal, no tone mapping | Valleys lacked depth contrast and highlights clipped under strong sun |
| Static fixed sun angle | Hardcoded light vector `[0.58, 0.82, -0.45]` | Could not inspect ridge shading, slope relief, or shadow-flicker azimuths |

---

## Pass 1 — High-Definition Data & Physically-Based WebGL2 Architecture (`v2`)

### 1.1 High-Definition Terrain & Baked Lighting Pipeline (`scripts/build_3d_hd.py`)
- **Mesh Density (7× triangles):** Upgraded from `96×96` (`18,050` triangles) to **`256×256` WebGL2 `Uint32Array` (`130,050` triangles, ~29 m vertex spacing)** directly from live AWS Terrarium `z=13` DEM with gentle noise-preserving bilateral smoothing.
- **Orthophoto Resolution (16× pixels):** Upgraded from `512×512` (`z=14`) to **`2048×2048` crisp `z=15` Google Satellite mosaic (~3.6 m/px)** — resolving individual plantation blocks, clearcut skid trails, paved Ruta L-30-M, `POND-01` water margins, and *casco de fundo* roofs cleanly on close-up fly-ins.
- **Pre-Computed Horizon-Based Ambient Occlusion (HBAO) & Curvature:** Baked multi-directional horizon occlusion directly on the `256×256` DEM so deep Río Purapel and Río Maule ravines carry authentic natural shadow depth while exposed ridges glow in coastal sunlight.
- **Geological Cross-Section Base Skirt:** Extruded all 4 perimeter edges down to a clean geological pedestal (`0 m` sea-level base) with layered coastal-batholith bedrock & *maicillo* strata shading so the estate reads as a museum-grade 3D relief block.

### 1.2 Physically-Based Shaders & Atmosphere (`viewer/template_hd.html`)
- **Rayleigh/Mie Sky Dome:** Full-sphere procedural atmospheric sky with directional sun disk, warm golden-hour Mie glow halo, zenith-to-horizon coastal Maule scattering gradient, and synchronized exponential height-aware aerial perspective fog.
- **Terrain PBR + Micro-Detail Shader:** Combines `2048×2048` draped textures with high-frequency procedural micro-normal grain (eliminates zoomed-in smoothness), baked valley Ambient Occlusion, Fresnel coastal rim scatter, soft height-based valley mist, and **ACES Filmic Tone Mapping + sRGB Gamma Correction**.
- **Interactive Sun / Time-of-Day Control:** Real-time solar elevation (`8°` golden hour → `72°` noon) and azimuth slider allowing users to rake low-angle sunlight across steep gullies (`ERO-03`), structural lineaments, and wind ridges.

### 1.3 High-Detail Procedural 3D Architectural & Engineering Assets
- **140 m Wind Turbines (Animated):** 16-sided tapered cylindrical steel towers, sculpted aerodynamic nacelles + spinners, 3 tapered airfoil-section blades rotating smoothly into the `SSE` dominant wind, pulsing red aviation obstruction beacons, circular concrete pads, and ground shadow discs.
- **Open-Frame 2×66 kV Steel Lattice Pylons (`TWR-N1..N4`):** True 4-legged tapered pyramidal steel frames with X-bracing, twin horizontal double-circuit cross-arms, and 6 metallic catenary conductors + translucent Fresnel red **330 m turbine fall-zone setback volume**.
- **Architectural *Casco de Fundo* (`HER-01`):** L-shaped whitewashed *casa patronal* with pitched terracotta-tile roofs, main barn, courtyard, and auxiliary structures.
- **Animated Specular Water (`POND-01` & Río Maule Gorge):** Animated dual-wave normal shimmer reflecting sky color and warm sun glints.
- **Multi-Canopy *Bosque Maulino* Clusters (`ECO-01`, `ECO-02`):** Organic multi-dome dark-emerald broadleaf clusters tucked inside the shaded ravines.

---

## Pass 2 — Empirical Chrome Visual QA & Shader Polish (`v3 SOTA`)

After compiling `v2`, headless Chrome DevTools screenshots across 4 key viewpoints (*Golden-Hour Satellite Overview*, *North 66 kV Lattice Pylons Close-Up*, *Z1 Wind Spine Close-Up*, *Erosion/Geology Layers*) are inspected via `view_file` to catch and tune any remaining defects in lighting exposure, sky-to-fog horizon blending, turbine/pylon proportions, shadow grounding, or UI readability before shipping the final artifact and committing to `alvaroaubele/Atacama`.
