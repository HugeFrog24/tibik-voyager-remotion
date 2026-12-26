# Optical-surface inventory — 26 December 2026

Scanned all 349 TypeScript/JavaScript source files: 184 optical material sites/shared definitions in 55 files. Runtime captures additionally resolve generated and instanced surfaces in the complete neighborhood, classroom POV, Aula/aquarium and Turnhalle render contexts. The source scan includes Voyager and unused inspection-only factories; the runtime counts below are school contexts, not every Voyager timeline state.

Machine-readable index: [optical-surfaces-2026-12-26.json](reports/optical-surfaces-2026-12-26.json). Reproduce the full source inventory with `node scripts/inventory-optical-surfaces.mjs`; runtime mesh/material records are in `outputs/school-uhd-review/optical-runtime-{0,435,705,1395}.json`.

## Fleet seam and shadow follow-up — 27 December

The red Transit had a second, more fundamental defect: its front-sided cut-out
body used Three.js's default back-face-only shadow pass. Afternoon sunlight
could skip the solid opposite wall and create false window-shaped patches.
An explicit shared two-sided opaque-panel shadow policy closes those paths.
The visible glass stays transmissive. Real aperture returns bridge the actual
metal boundary to its pane plane; opaque trims also cast their own shadows.

The 37 shared cars already had two-sided body materials. Oblique sunlight
nevertheless exposed 51 gaps beneath their raised, paper-thin flat seals.
Their original 8/10 mm widths and 1.5 mm flat top remain; closed underside and
rim faces now embed 0.3 mm into the glass/metal join. The seals retain their
slim profile. No rounded tubing or enlarged gasket outline was introduced.

All 38 placed vehicles and eight shared prototypes are covered. At the actual
terrain poses, morning/noon/afternoon rays test 33,524 opaque-rim paths with zero
misses. Removing the opaque rims exposes all 33,524 controls. Another 1,516 rays
meet real proud glass first and are classified separately as transmission paths.
The Transit's old culling policy fails nine solid-wall probes; the corrected
policy blocks all nine. Displacing panes 30 mm is detected on all eight prototypes.
These checks supplement the earlier 46,292 perpendicular seam/corner probes.
Native UHD stills confirm the van shadow is continuous in the reported view.

This resolves opaque geometry/face-culling leaks. It does **not** make every
building or fleet glazing family cast physically complete colored shadows.
Those separate omissions/opaque defaults remain listed below. Runtime inventory
counts were captured before this opaque-return follow-up; they describe optical
material families, not the added opaque seal triangles.

## Findings reviewed individually

- **Red Transit:** all seven real window polygons were omitted from the shadow map. The two large side panes have eight corners each. A smooth pavement receiver now intersects the actual transformed panes along the light direction and applies RGB tint, two-interface Fresnel loss and Beer–Lambert absorption to direct sunlight only. Existing opaque-body shadows and sky fill remain. The visible glazing, wheels and parking pose are unchanged; opaque-body shadow culling and aperture returns are corrected as described above. This is a straight-ray slab approximation, with solar-size edge softening; it does not simulate refractive caustics or full light transport.

  The raw depth-map flag for these panes intentionally remains omitted: the pavement shader supplies attenuation separately. The inventory's depth flag alone cannot certify whether a receiver-side correction exists. Other receiving surfaces and the remaining glazing families are not covered by this Transit-specific receiver.
- **Other parked cars:** 37 shared fleet vehicles have six window apertures each (222 panes); their glazing batches and separate headlamp lenses cast opaque default depth. This is the opposite policy from the Transit omission. Inventory flags them for a coordinated optical-shadow pass; they have not been silently changed to either fully clear or fully black glass.
- **Building glazing:** school facades, roofs/clerestories, entrances, hallways, AWO, Zscherbener residential/sealed blocks, Katharinen sections and Zerbster rows use shared physical transmissive glass with environment maps. Their panes generally do not cast attenuation shadows. Frames/walls supply opaque occlusion. Clear glass still has Fresnel/tint loss, so omission is an approximation, not physical proof of correct transmission.
- **Classroom:** eight window instances, two glazed cabinet fronts and the raised clerestory are present in the POV context. The washbasin mirror is an opaque reflector. Wall clock cover is separately included in the source index.
- **Turnhalle:** all ten high window panes and the wall mirror were inventoried. The ten panes omit attenuation shadows. The mirror reflects with its opaque treatment.
- **Aula/service areas:** west curtain wall, courtyard/north hallway panes, frosted staff-door glass, stainless kitchen/trolleys/cutlery, projector/spotlight hardware and reflective furniture parts are included. The serving hatch is intentionally open, not missing glass.
- **Aquarium:** tank shell is an opacity-based reflective approximation (`transmission=0`, opacity 0.18); water volume/surface and bubbles are separately inventoried. They must not be counted as clear building windows. This policy keeps fish visible and is not a refractive-water simulation.
- **Reflection coverage:** in the exterior context all 352 physical-transmission draw units and 402 explicitly tagged reflector units have local environment maps. A further 586 metallic draw units have no directly assigned environment map. These include chrome, chair frames, handles, cabinets, lights and utility hardware; they remain candidates for visual review, not 586 automatically confirmed defects.
- **Naming caveat:** the existing `reflectionSurface` flag is reused for stainless steel, water/tank surfaces and other reflective objects. The raw runtime category `mirror` therefore means tagged reflector, not a census of 402 mirrors.

## Complete exterior physical-glass groups

One row per owning scene group. Counts are mesh/material draw units and instances; a batched vehicle glass mesh can contain six panes, while a building sash may use several instances. Do not equate these numbers with distinct architectural windows.

| Owner | Draws | Instances | No depth shadow | Opaque default depth |
|---|---:|---:|---:|---:|
| AWO measured leaf-shaped wing and photo-guided facades | 49 | 454 | 49 | 0 |
| Zscherbener Strasse residential row, surveyed shells and photo-guided north facade | 31 | 330 | 31 | 0 |
| DOP20-registered southern residential service frontage | 22 | 22 | 0 | 22 |
| Medi mobil Am Gastronom — July 2022 and May 2023 survey | 16 | 105 | 4 | 12 |
| Zscherbener Strasse 12–15 — sealed north facade and east loggias | 20 | 363 | 20 | 0 |
| Zscherbener Strasse 12–15 — southern glazing and western loggias | 5 | 396 | 5 | 0 |
| Zerbster Straße south gable, 10 levels by 5 perforated panels | 1 | 200 | 1 | 0 |
| Katharinen-Wohnanlage: first 16 paired bays only | 1 | 314 | 1 | 0 |
| Katharinen attached sections R–V, retained scene extent | 54 | 1072 | 54 | 0 |
| Katharinen west rear facade, existing source sections only | 19 | 1816 | 19 | 0 |
| Zerbster 1–23: surveyed five-storey row, Street View facade reconstruction | 26 | 1476 | 26 | 0 |
| Halle Atrium roof reconstruction | 2 | 2 | 2 | 0 |
| Halle Atrium courtyard-facing facade reconstruction | 26 | 580 | 26 | 0 |
| Halle Atrium east-facing facades; east hall is the Turnhalle | 6 | 55 | 6 | 0 |
| 4th/rooftop-level video-reconstructed classroom | 1 | 2 | 1 | 0 |
| Aula permanent interior — west hall, 2025 first prototype | 1 | 1 | 1 | 0 |
| Halle Atrium south-facing facade reconstruction | 8 | 279 | 8 | 0 |
| Halle Atrium west-facing facades; west hall is the Aula | 9 | 63 | 9 | 0 |
| Registered west forecourt paving and two sand areas | 9 | 9 | 9 | 0 |
| Photo-guided school north facade | 1 | 171 | 1 | 0 |
| Alternative north vestibule with paired doors and red handles | 1 | 6 | 1 | 0 |
| Two western north access ramps and raised brick borders | 3 | 3 | 3 | 0 |
| Oebisfelder Weg north parking: source-registered representative fleet | 40 | 40 | 0 | 40 |
| North hallway, main entrance level, photo-guided interior | 1 | 2 | 1 | 0 |

## Runtime contexts

| Context / global frame | Physical transmission draws | Tagged reflector draws | Other metallic draws | Opacity/effect draws |
|---|---:|---:|---:|---:|
| Whole neighborhood / 0 | 352 | 402 | 586 | 23 |
| Classroom POV / 435 | 3 | 1 | 28 | 0 |
| Aula / aquarium / 705 | 8 | 360 | 94 | 23 |
| Turnhalle / 1395 | 10 | 1 | 0 | 0 |

Contexts overlap: do not sum them into a project-wide physical-object total. The full machine records retain material parameters, cast/receive flags, environment assignment and source-vertex counts. Their transformed boxes are conservative; instanced draw rows describe the geometry prototype, not each aperture's placed world bounds. Use the existing terrain/layout alignment audits for placement proof.

## Source index (all discovered sites)

| Source file | Lines |
|---|---|
| [src/Movie.tsx](src/Movie.tsx) | 47, 63, 85 |
| [src/characters/Crow.tsx](src/characters/Crow.tsx) | 60 |
| [src/frog/FrogVoyagerScene.tsx](src/frog/FrogVoyagerScene.tsx) | 107, 126, 130, 183, 230, 234, 264, 273, 293, 351, 383, 403 |
| [src/frog/StudioCameraRig.tsx](src/frog/StudioCameraRig.tsx) | 37, 50, 71, 105, 109, 113, 117, 148, 175, 184, 198 |
| [src/neighborhood/AulaCartLoad.tsx](src/neighborhood/AulaCartLoad.tsx) | 20 |
| [src/neighborhood/AulaDiningDressing.tsx](src/neighborhood/AulaDiningDressing.tsx) | 19, 22, 129, 294 |
| [src/neighborhood/AulaInterior.tsx](src/neighborhood/AulaInterior.tsx) | 154, 600, 696, 705 |
| [src/neighborhood/AulaKitchen.tsx](src/neighborhood/AulaKitchen.tsx) | 27, 108, 284 |
| [src/neighborhood/AulaParasols.tsx](src/neighborhood/AulaParasols.tsx) | 61 |
| [src/neighborhood/AulaServiceArea.tsx](src/neighborhood/AulaServiceArea.tsx) | 193, 205 |
| [src/neighborhood/AulaServiceConnection.tsx](src/neighborhood/AulaServiceConnection.tsx) | 85, 93, 101 |
| [src/neighborhood/AulaStageBeam.tsx](src/neighborhood/AulaStageBeam.tsx) | 51 |
| [src/neighborhood/AulaStagePerformer.tsx](src/neighborhood/AulaStagePerformer.tsx) | 42, 50, 76 |
| [src/neighborhood/AwoBuilding.tsx](src/neighborhood/AwoBuilding.tsx) | 259 |
| [src/neighborhood/BrailleTypewriter.tsx](src/neighborhood/BrailleTypewriter.tsx) | 79, 115 |
| [src/neighborhood/ClassroomInterior.tsx](src/neighborhood/ClassroomInterior.tsx) | 366, 376, 388, 396, 406, 423 |
| [src/neighborhood/ClassroomOfficeChair.tsx](src/neighborhood/ClassroomOfficeChair.tsx) | 69 |
| [src/neighborhood/ClassroomTeachingTools.tsx](src/neighborhood/ClassroomTeachingTools.tsx) | 184, 195, 223 |
| [src/neighborhood/FacadeRail.tsx](src/neighborhood/FacadeRail.tsx) | 10 |
| [src/neighborhood/FordTransit.tsx](src/neighborhood/FordTransit.tsx) | 63, 140, 157, 266, 322, 326, 331, 354, 364, 424, 517, 524, 594 |
| [src/neighborhood/GardenLantern.tsx](src/neighborhood/GardenLantern.tsx) | 18, 22, 39, 48, 52 |
| [src/neighborhood/KatharinenAttachedFacade.tsx](src/neighborhood/KatharinenAttachedFacade.tsx) | 56 |
| [src/neighborhood/KatharinenFacade.tsx](src/neighborhood/KatharinenFacade.tsx) | 126, 129 |
| [src/neighborhood/LitterBin.tsx](src/neighborhood/LitterBin.tsx) | 19, 32, 40 |
| [src/neighborhood/MediMobilPavilion.tsx](src/neighborhood/MediMobilPavilion.tsx) | 277, 290, 303, 503 |
| [src/neighborhood/NestSwing.tsx](src/neighborhood/NestSwing.tsx) | 214 |
| [src/neighborhood/ParkedVehicleFleet.tsx](src/neighborhood/ParkedVehicleFleet.tsx) | 28 |
| [src/neighborhood/PerimeterFence.tsx](src/neighborhood/PerimeterFence.tsx) | 42, 102, 110, 118, 127 |
| [src/neighborhood/ResidentialForecourt.tsx](src/neighborhood/ResidentialForecourt.tsx) | 126, 135 |
| [src/neighborhood/SchoolAquarium.tsx](src/neighborhood/SchoolAquarium.tsx) | 18, 257, 265, 279, 346 |
| [src/neighborhood/SchoolChairs.tsx](src/neighborhood/SchoolChairs.tsx) | 126 |
| [src/neighborhood/SchoolCourtyardFacades.tsx](src/neighborhood/SchoolCourtyardFacades.tsx) | 67, 69, 238 |
| [src/neighborhood/SchoolDoorPulls.tsx](src/neighborhood/SchoolDoorPulls.tsx) | 28 |
| [src/neighborhood/SchoolEntrancePaving.tsx](src/neighborhood/SchoolEntrancePaving.tsx) | 136, 140 |
| [src/neighborhood/SchoolGroundBells.tsx](src/neighborhood/SchoolGroundBells.tsx) | 197, 206 |
| [src/neighborhood/SchoolGymInterior.tsx](src/neighborhood/SchoolGymInterior.tsx) | 495, 617, 623, 634, 745, 783, 797, 820 |
| [src/neighborhood/SchoolLantern.tsx](src/neighborhood/SchoolLantern.tsx) | 4, 11, 15 |
| [src/neighborhood/SchoolNorthFacade.tsx](src/neighborhood/SchoolNorthFacade.tsx) | 61, 92, 133, 267, 275 |
| [src/neighborhood/SchoolNorthHallway.tsx](src/neighborhood/SchoolNorthHallway.tsx) | 159 |
| [src/neighborhood/SchoolPlayground.tsx](src/neighborhood/SchoolPlayground.tsx) | 89, 199 |
| [src/neighborhood/SchoolRoofs.tsx](src/neighborhood/SchoolRoofs.tsx) | 29, 154 |
| [src/neighborhood/SchoolWallClock.tsx](src/neighborhood/SchoolWallClock.tsx) | 11 |
| [src/neighborhood/SchoolWasteEnclosure.tsx](src/neighborhood/SchoolWasteEnclosure.tsx) | 206, 215 |
| [src/neighborhood/SchoolWestGroundHallway.tsx](src/neighborhood/SchoolWestGroundHallway.tsx) | 173, 181, 204 |
| [src/neighborhood/SchoolWestGrounds.tsx](src/neighborhood/SchoolWestGrounds.tsx) | 206, 272, 274, 278, 295 |
| [src/neighborhood/SchoolWestHallway.tsx](src/neighborhood/SchoolWestHallway.tsx) | 88, 166 |
| [src/neighborhood/ServiceTrolley.tsx](src/neighborhood/ServiceTrolley.tsx) | 38 |
| [src/neighborhood/ZebraCrossing.tsx](src/neighborhood/ZebraCrossing.tsx) | 93, 167, 196 |
| [src/neighborhood/ZscherbenerCrossingSignals.tsx](src/neighborhood/ZscherbenerCrossingSignals.tsx) | 98, 130, 163, 171 |
| [src/neighborhood/ZscherbenerEastStreet.tsx](src/neighborhood/ZscherbenerEastStreet.tsx) | 98, 106, 133, 142 |
| [src/neighborhood/ZscherbenerSealedFacade.tsx](src/neighborhood/ZscherbenerSealedFacade.tsx) | 532 |
| [src/neighborhood/ZscherbenerStreet.tsx](src/neighborhood/ZscherbenerStreet.tsx) | 63, 66, 70, 82 |
| [src/neighborhood/ZscherbenerStreetSigns.tsx](src/neighborhood/ZscherbenerStreetSigns.tsx) | 376, 397, 407, 473, 489, 498 |
| [src/neighborhood/glassMaterials.ts](src/neighborhood/glassMaterials.ts) | 4, 10, 14 |
| [src/neighborhood/parkingVehicleMaterials.ts](src/neighborhood/parkingVehicleMaterials.ts) | 8, 29, 35, 36, 43, 44, 51, 57, 64, 80 |
| [src/neighborhood/transitGlassShadow.ts](src/neighborhood/transitGlassShadow.ts) | 57 |

## Evidence and limits

The before/after UHD pavement comparison is `outputs/school-uhd-review/glass-smooth-fixed-compare.jpg`. A stochastic alpha-hash trial was rejected because grain was visible; it is not in the final implementation. The regression checks cover optical energy, all seven pane transforms/full eight-corner outlines, source preservation and inventory classification. No global scene-lighting correction was applied.

The source scanner identifies explicit physical/phong/metal materials and shared glass/mirror definitions. Runtime traversal resolves their instantiated forms and separately lists named optical and opacity-only candidates. Arbitrary future custom shaders need a semantic material tag or source review; these counts do not prove every possible unnamed custom shader is glass.

References: [Three.js shadows](https://threejs.org/manual/pages/shadows.html), [physical glass parameters](https://threejs.org/docs/pages/MeshPhysicalMaterial.html), [material shader hooks and alpha-hash grain](https://threejs.org/docs/pages/Material.html), [castShadow/custom depth](https://threejs.org/docs/pages/Object3D.html). The implementation preserves Remotion frame-driven rendering and the existing seek-safe reflection captures.
