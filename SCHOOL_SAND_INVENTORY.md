# School sand inventory

Four sand areas belong to the courtyard. The long-jump landing pit is a fifth
sand surface in the sports ground. Areas below describe existing interpreted
model footprints, not new measurements or a site survey. Coordinates are local
scene X/Z metres; see [machine-readable polygons](SCHOOL_SAND_INVENTORY.json).

| Surface | Location / contents | Model area | Treatment |
| --- | --- | ---: | --- |
| North sand area | West playground, climbing tower, ladder, net and slide | 295.68 m² | Rectangular border; irregular sand relief; clear bases and slide landing |
| South sand area | West playground, green shade sail | 151.20 m² | Rectangular border; different sand relief; clear sail posts |
| Nest-swing sand | Centre (-25.7, 41.4), timber nest swing | 30.00 m² | Relief outside the checked rider/suspension clearance corridor |
| Companion sandbox | Centre (-25.7, 35.9), north of nest swing | 13.80 m² | Independently seeded relief |
| Long-jump landing pit | Sports ground, centre (91.45, -22) | 51.46 m² | Sand relief; retain runway join and perimeter |

Other tan/gold courtyard surfaces were checked by their construction/material,
rather than selected by color alone:

| Similar-looking surface | Material / decision |
| --- | --- |
| S-shaped balance-playground footprint | Woodchips (`SchoolBalancePlayground`), retained |
| Green balance-playground inserts | Rubber safety mats, retained |
| Northwest table-tennis platform and sports table-tennis island | Paving/slabs, retained |
| Broad red sports field | Gravel court, retained |
| Yard paths, junctions and apron fields | School paving, retained |
| Play roofs, walkways, benches and planter caps | Timber/masonry, retained |

`schoolSandLayout.ts` is the render inventory. `schoolSandGeometry.ts` clips a
10 cm mesh to those same polygons and the retained DGM triangles. Indexed shared
vertices provide smooth geometric normals and real shadow/reflection relief.
Mounds/hollows add up to 22 cm over the existing surface and fade continuously
to zero at borders and equipment clearings. Source terrain, footprint vertices,
equipment poses remain unchanged. The two western sand areas were subsequently
squared off at the user's request, within the extremal bounds of their existing
image registrations. Their original aerial picks remain in the source layout.
Four straight edges and right-angle corners replace the earlier irregular
outlines; short terrain-fitted timber sections overlap slightly to close joints.

The mould field uses world coordinates, unique seeds, jittered centres, varied
elliptical sizes, orientations and signed amplitudes. It has no wrapping texture,
periodic height function, repeated mould stamp, or frame-dependent randomness.
Fine material grain is separate from the actual mounds. Regression checks cover
all five meshes, edge/base heights, equipment clearings, and autocorrelation at
0.72/1.44/2.88/5.76 m offsets in both axes. These are engineering checks against
obvious repetition; visual review of close and wide views remains necessary.

The two small nest/companion sandboxes now have solid retaining timber beneath
the original round logs. The logs interpolate corner heights while the source
terrain dips by up to about 12 cm midway, previously revealing sand below them.
The added buried timber follows that ground profile and overlaps the log. Ray
checks cover all eight edges at sand height, including a positive control through
the formerly open seam. Sand heights and source terrain remain unchanged.
