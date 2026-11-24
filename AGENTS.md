# AGENTS.md — CUENCA / Urban Diorama

## 1. Mission

Build an exceptional, browser-based, interactive miniature of Parque Calderón and its surrounding historic blocks in Cuenca, Ecuador. Combine the visual sophistication of a premium architectural scale model, the liveliness of a city-building simulation, and the interface quality of an award-winning experimental website.

This is a working application, not a static render, generic city generator, dashboard template, or proof of concept. Prioritize architectural recognizability, visual craft, interaction, and coherent engineering over feature count. The user knows Cuenca personally and will judge the result against the real place.

Working title: **CUENCA — Urban Diorama**. UI language: Spanish (Ecuador). Code, identifiers and engineering documentation may be in English.

## 2. Agent operating protocol

- Inspect the repository, installed tools, runtime and existing changes before editing. If empty, scaffold the application. Preserve unrelated user work.
- Own the implementation end to end: research, design, code, run, inspect, test, refine. Do not stop after producing a plan or skeleton.
- Use available web, image-reference, browser and terminal tools when appropriate. Do not claim to have inspected a reference, screenshot or runtime unless you actually did.
- Make reasonable technical and artistic decisions autonomously. Ask only when a consequential blocker cannot be resolved safely. Clearly disclose missing tools, unavailable references and incomplete features.
- Work in vertical slices that leave a runnable application. Quality matters more than conserving tokens; runtime performance and maintainability still matter.
- Do not install global software, expose secrets, deploy publicly, or perform destructive repository operations without authorization.
- Maintain `docs/PROGRESS.md` with completed work, known problems, next priorities and exact run/test commands. Update it at meaningful checkpoints so another session can resume without repeating work.

## 3. Non-negotiable creative constraints

- All principal buildings, terrain, streets, monuments, vegetation, vehicles and people must be generated from code. No downloaded GLB/GLTF/FBX/OBJ models, premade city packs or photogrammetry substitutes for the scene.
- Reference photographs, maps and lawful geographic data are encouraged. Photographs are research references, not substitutes for 3D geometry. Generate essential surface textures procedurally using shaders, CanvasTexture or geometry.
- No video backgrounds, static city renders, fake 3D via CSS, or screenshots masquerading as an interactive scene.
- Avoid generic low-poly blocks, toy-like primitive-only architecture, excessive neon, indiscriminate glassmorphism, excessive bloom and generic component-library styling.
- The application must remain recognizably Cuenca from multiple camera angles. Architecture must be authored specifically for the site, not generated from interchangeable European town templates.
- Every exposed control must work. Hide unfinished controls or explicitly mark them as unavailable. Never fabricate live statistics, map accuracy, or completed tests.

## 4. Research and geographic fidelity

Start with a reference pass. Research current or clearly dated overhead imagery, street-level photographs, architectural photographs and reliable descriptions of the site. Use multiple views for each landmark where available. Respect site terms, image licensing and data attribution; do not bypass access restrictions.

Core footprint: Parque Calderón, bounded by Simón Bolívar, Benigno Malo, Mariscal Sucre and Luis Cordero, plus the adjacent built frontage. Extend outward selectively to include nearby landmarks where it improves continuity. The expanded boundary should be driven by verified geography, not an arbitrary square grid.

Primary landmarks:

| Landmark | Modeling priority |
| --- | --- |
| Catedral de la Inmaculada Concepción (Catedral Nueva) | Highest fidelity; blue domes, masonry, towers, portals, rose window, arches, roof volumes and silhouette |
| Parque Calderón | Actual paths, planting layout, mature trees, benches, monument to Abdón Calderón and other verified features |
| Catedral Vieja / Iglesia del Sagrario | Distinct white historic facade, roof and tower proportions based on reference |
| Seminario San Luis | Courtyard, arcades and street frontage where verified |
| Municipal and judicial buildings | Distinct facade rhythms, cornices, windows and roof forms, based on verified identification |
| Calle Santa Ana and Plaza de las Flores | Spatial continuity, narrow passages, flower stalls and surrounding architecture where in scope |
| Historic surrounding buildings | Individual footprints, heights, balconies, timber doors, plaster, masonry, terracotta roofs and shopfronts |

Do not assume an ornamental structure, kiosk, planting layout, street direction or building detail exists simply because it appeared in an initial project concept. Verify it; omit or label uncertain elements. Do not present guessed measurements as survey-grade data.

Prefer OpenStreetMap/GeoJSON for building footprints, road centerlines and available mapped features. Convert WGS84 coordinates into a local metric coordinate system (e.g. local ENU or suitable UTM projection). Use a consistent world convention: +Y up, +X east, -Z north, one unit = one meter. Store origin, projection, scale and source metadata. Preserve relative orientation, road widths and landmark placement. If reliable data cannot be retrieved, use a documented approximate layout and continue; never silently claim geographic accuracy.

Create `docs/REFERENCES.md` containing source URLs, access dates, attribution/license notes, what each source establishes, and unresolved uncertainties. Keep permitted geographic inputs or derived data locally so the running app does not depend on fragile third-party requests. Follow OSM attribution and applicable ODbL obligations when using its data.

## 5. Art direction

Aim for an intricate, handcrafted architectural miniature: realistic enough to identify specific buildings, stylized enough to remain cohesive and readable at city scale. Think premium museum diorama, tilt-shift architectural photography and historic city simulation, rather than a game asset demo.

- Palette: weathered terracotta, ivory plaster, warm stone, deep cathedral blue, mature botanical greens, charcoal paving and warm brass details. Derive landmark-specific colors from references.
- Lighting: physically plausible sun/sky, warm indirect-light approximation, soft contact shadows, restrained ambient occlusion, carefully controlled exposure and color grading.
- Geometry: believable facade depth, recessed windows, layered cornices, pilasters, arch voussoirs, roof ridges, tile patterns, gutters, doors and balconies. Use real silhouettes before adding microdetail.
- Materials: subtle procedural roughness variation, brick bonds, mortar joints, plaster aging, stone joints, roof tiles, wood grain and pavement. Avoid noisy textures and uniform plastic surfaces.
- Composition: orthographic or near-orthographic three-quarter hero view showing the square and cathedral. Provide a rotating view, close architectural inspection and a reset-to-hero camera action.
- Diorama: a restrained, elegant base with a coherent site boundary. Do not let blank surroundings dominate the composition.
- Motion: calm, continuous and purposeful. Camera transitions, walking, traffic, flags or foliage should reinforce scale.
- Postprocessing: tasteful ambient occlusion, anti-aliasing, optional subtle tilt-shift depth of field; avoid blurred UI, excessive vignette and obscured architecture.

## 6. Technical architecture

Preferred baseline: Vite + React + TypeScript (strict) + Three.js + React Three Fiber + Drei, Zustand, native CSS and GLSL. Use compatible postprocessing libraries when beneficial. GSAP is optional for cinematic camera transitions. Use deterministic graph-based simulation rather than a heavyweight physics engine unless justified. Choose exact dependency versions based on the environment and verify compatibility; lock them.

Suggested structure (adapt to the existing repository if appropriate):

```text
src/
  app/                  # Shell and lifecycle
  scene/                # Camera, lighting, environment, render quality
  geography/            # Projection, site data, footprints, roads
  architecture/         # Procedural geometry primitives and facade systems
  landmarks/            # Individually authored landmark builders
  vegetation/           # Trees, shrubs, planting, wind
  materials/            # Procedural textures and GLSL
  simulation/           # Fixed-step time, agents, traffic, weather
  ui/                   # HUD, panels, controls, accessibility
  state/                # Shared application state
  styles/               # Design tokens, layout, component CSS
  utils/
public/data/
docs/
tests/
```

Separate render objects from simulation state. Use seeded random generators for reproducible geometry and agent populations. Cache and reuse meshes/materials; dispose of resources correctly. Use stable identifiers and typed data models. Avoid per-frame React state updates, repeated mesh allocation and duplicated simulation loops. Use delta time, a bounded fixed timestep for simulation, and interpolation for rendering.

## 7. Procedural architecture system

Create reusable geometry utilities for extruded footprints, pitched and hipped roofs, arches, columns, pilasters, trim, windows, doors, balconies, stairs and repeated details. Use instancing or merged static geometry where appropriate. Avoid expensive runtime CSG when a simpler parametric mesh will suffice.

### Catedral Nueva — flagship asset

This asset is the visual benchmark for the whole project. Research the cathedral independently before modeling it. Establish the footprint, main volumes, facade orientation and actual roof/dome placement first. Then implement its landmark silhouette and identifiable facade. Use lathe or parametric surfaces for dome profiles, segmented ribs or appropriate decorative geometry, supporting drums, roof volumes, towers, arched openings, rose window tracery, layered cornices, masonry patterns, buttresses and other verified features. Derive proportions from multiple reference views rather than inventing a generic cathedral.

Make architecture genuinely three-dimensional: windows and portals should have depth, details should cast shadows, and rear/side views should remain credible. At far zoom, use efficient simplified geometry; at close zoom, reveal finer details. Do not sacrifice the overall silhouette for ornamental density.

### Park and surrounding blocks

Build paths and lawns from the geographic layout. Model the monument, seating, lighting and other verified elements. Use seeded botanical variation for mature trees, including distinctive species where identifiable. Create historic buildings from footprint-aware facade modules with individually authored variations for prominent frontages. Respect topography and grade where sufficiently known; document approximations.

## 8. Living city simulation

Implement a modest but believable simulation; all displayed metrics must derive from actual simulation state, not random decorative counters.

- **Time:** pause, play, speed controls (1x/2x/5x or similar), time-of-day scrubber, smoothly interpolated sun and sky, night lighting and illuminated landmarks.
- **Pedestrians:** walkable graph, destinations, deterministic spawning, A* or equivalent pathfinding, local avoidance and behavior states (walking, waiting, sitting where implemented). Prevent crossing buildings and planted areas arbitrarily. Use instanced stylized miniature characters with visible walking motion.
- **Traffic:** directed lane graph, valid turns, safe following, stopping and intersection rules. Include miniature cars and yellow taxis. Use actual one-way directions where verified; otherwise label them modeled assumptions. Do not force traffic into verified pedestrian-only areas.
- **Weather:** clear, overcast and rain presets; gradual transitions, GPU-friendly rain, wind response, wet pavement material response and appropriate visibility changes. These are simulation presets, not live Cuenca weather.
- **City management:** reversible, sandbox-only actions such as pedestrianizing a supported street segment, changing traffic intensity, adding benches or organizing a plaza event. Rebuild affected routing where necessary. Clearly distinguish the modeled baseline from user modifications. Provide reset/undo for supported edits.
- **Metrics:** active pedestrians, vehicles, simulation time, congestion or other explicitly defined modeled measures. No unsupported real-world predictions.

If tradeoffs are necessary, prioritize convincing architecture and a polished core scene over a broad but superficial management system.

## 9. Interface and advanced CSS

Design a full-viewport, professional urban simulation interface in Spanish. The 3D viewport is the protagonist; controls should frame rather than cover it. No generic SaaS dashboard, Bootstrap, shadcn, or prebuilt UI kit. Use semantic HTML and original CSS.

Design system: CSS custom properties, fluid type with `clamp()`, CSS Grid, logical properties, container queries where helpful, layered panel surfaces, restrained translucent overlays, precise spacing and deliberate typography. Define hover, focus-visible, pressed, disabled and selected states. Build meaningful transitions, not ornamental motion everywhere.

Core UI:

- Top bar: CUENCA identity, simulated date/time, play/pause, time scale, weather and quality controls.
- Compact mode toolbar: Explorar, Movilidad, Entorno, Gestión; only include implemented modes.
- Contextual inspector: selected landmark name, verified or clearly qualified information, and available actions. Click/select in the scene via raycasting; use stable IDs.
- Bottom status area: real simulation counts, camera controls, unobtrusive navigation hints and optional diagnostics.
- Optional minimap derived from the same geographic dataset, with orientation and camera footprint if implemented accurately.
- Fullscreen, camera reset, orbit/pan/zoom and touch-friendly interaction. Do not hijack browser shortcuts or trap keyboard focus.
- Responsive layouts for desktop and smaller screens; collapsible panels rather than overlapping controls. Accessible labels, keyboard operation for UI, sufficient contrast, and `prefers-reduced-motion` support. Provide a clear WebGL failure message and recovery guidance.
- Loading screen should report genuine loading/initialization state, not fabricated progress.

Visual bar: coherent editorial typography, restrained colors, carefully designed icons, elegant data readouts, generous hierarchy and no excessive pill-shaped cards. The interface should look intentionally designed for this particular city.

## 10. Performance and reliability

Target smooth interaction on a typical modern desktop GPU, with a usable lower-quality preset for weaker machines. Aim for 60 FPS at 1080p on capable hardware and a practical 30 FPS fallback; report actual observed measurements and test conditions, not guarantees.

Use instanced meshes, material sharing, static batching, sensible shadow-map bounds, adaptive DPR, quality presets, LOD, frustum culling and bounded agent/particle counts. Avoid geometry explosions from roof tiles, bricks or vegetation: use shaders or instancing for repeated microdetails. Cap DPR and expensive postprocessing. Pause or throttle nonessential work when hidden. Avoid memory leaks on remount and reset.

Test camera movement, close-up rendering, rain/night modes and agent-heavy scenes. If GPU/browser inspection is unavailable, record the limitation and do not claim measured performance.

## 11. Delivery phases

These phases are designed for multiple coding sessions. Complete as much as possible in each session without compromising the working baseline. Do not interpret a phase as permission to stop prematurely if capacity remains.

### Phase 1 — Geographic foundation and flagship architecture

Research references, establish metric geography, scaffold the app, implement camera and lighting, build the park and Catedral Nueva, then place surrounding buildings. Deliver a coherent hero view and inspect it in a real browser. Prioritize the cathedral silhouette and actual spatial relationships. No empty placeholder dashboard.

### Phase 2 — Architectural fidelity and art direction

Refine landmark geometry and facades; implement Catedral Vieja and surrounding key frontages; add procedural materials, trees, street furniture, paving, scene boundary and cinematic lighting. Inspect wide and close camera views, including opposite angles. Correct discrepancies against references.

### Phase 3 — Living city

Implement time, day/night, pedestrian and vehicle routing, weather, real counters and limited city-management actions. Validate agent behavior and routing against the site graph. Preserve visual coherence and performance.

### Phase 4 — Product-level polish

Complete the custom CSS interface, responsive behavior, accessibility, camera transitions, performance presets, error handling, documentation and regression tests. Perform a final visual review across camera angles, time presets and viewport sizes. Refine the weakest visible elements rather than adding unnecessary features.

## 12. Verification and acceptance criteria

At every substantial milestone, run the app and applicable build/typecheck/lint/test commands. Add targeted tests for coordinate transforms, deterministic generation, pathfinding, time progression and reversible actions. Add Playwright smoke tests if a compatible browser is available. Use actual rendered screenshots to evaluate composition and defects; a successful build alone is not visual validation.

Final acceptance checklist:

- [ ] App starts from documented commands and production build succeeds.
- [ ] Parque Calderón and Catedral Nueva are recognizable without relying on labels.
- [ ] Landmark orientation and placement agree with documented sources or explicitly stated approximations.
- [ ] Principal scene assets are generated procedurally, with no imported 3D substitutes.
- [ ] Scene has convincing depth, materials, lighting and architectural details from multiple views.
- [ ] Orbit, pan, zoom, landmark selection and camera reset work.
- [ ] Time controls and implemented day/night/weather modes visibly affect the scene.
- [ ] Implemented agents move on appropriate paths and displayed counts reflect state.
- [ ] Supported management actions change the simulation and can be reverted.
- [ ] UI is coherent, responsive and accessible; no dead controls.
- [ ] No known unhandled runtime errors in tested flows.
- [ ] Performance has been inspected and results or limitations documented.
- [ ] Reference provenance, setup instructions, known limitations and progress are documented.

Capture representative screenshots if browser tooling permits: hero daylight, cathedral close-up, opposite view, night, rain and smaller viewport. Save them under `docs/screenshots/` or another documented location. Compare them to the intended direction and iterate; do not treat the first render as final.

## 13. First action

Read this file, inspect the repository and determine the available research/browser tooling. Begin Phase 1 immediately. Establish a credible geographic and architectural foundation, build a running scene, inspect it visually, and refine the result. Do not merely reply with a proposal. If an external source or tool is unavailable, document the limitation and continue with a defensible approximation.

The guiding question for every decision: **Would someone who knows Cuenca recognize this as Parque Calderón, and would someone who does not know Cuenca still want to explore it?**
