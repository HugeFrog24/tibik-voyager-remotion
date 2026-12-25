# School short film

The target is approximately 60 seconds at 1080 × 1920, 30 fps. The current
`HalleSchoolMovie` is the **16-second opening assembly**, containing the two
completed shots below. Unfinished shots have not been filled with black frames
or repeated footage. `HalleSchoolMovieSafeArea` shows the editing guides.

| Shot | Proposed seconds | State |
| --- | ---: | --- |
| North Haupteingang establishment | 6 | Built: pedestrian eye height on the school-side sidewalk northwest of the entrance, looking southeast with a 0.9m move |
| Plush frog approaching the west entrance | 10 | Built: Voyager plush model, contact-aware walk and circling crane |
| Classroom desk POV / chalkboard | 8 | Planned; restrained handheld pan |
| Aula dining / performer panorama | 8 | Planned |
| Aula balcony facing performer | 4 | Optional; first candidate to omit if the edit feels rushed |
| Turnhalle interior pan | 6 | Planned |
| Frog riding the courtyard swing | 8 | Planned; requires a separate checked swing/contact animation |
| South courtyard crane | 5 | Planned |
| Sportplatz pan | 5 | Planned |

These editorial allocations sum to 60 seconds and remain a proposal. Allow any
future transition overlap inside that budget. Scene timing and individual shot
props live inline in `SchoolMovieTimeline.tsx`. The connected standalone shots
are `HalleSchoolEstablishShot` and `HalleSchoolArrivalShot`; double-click their
clips to open them. Generated terrain, vegetation and character joints are one
procedural template per shot, rather than individually editable timeline clips.

## Framing and credits

The shared Voyager guide reserves 14% at the top, 35% at the bottom and 6% at
each side. The school cameras place important content above the central frame
line; a regression projects a conservative plush bounding volume through all
300 walk frames. These are editorial margins, not certified TikTok/Shorts UI
specifications; reaction-panel layouts vary. The school movie has no on-screen
attribution labels or headers, at the user's request. The standalone inspection
shots retain their credit overlays. Source/license records remain in
`NEIGHBORHOOD.md`, the source manifest and the existing credit files; retain
the required acknowledgements with any distributed film, for example in its
accompanying description or credits.

## Walking design

The original `PlushFrogRig` supplies the fleece, face, ribbon, fins and fixed
limb lengths. Its existing poses retain their defaults. The original fin's
position/normal/UV buffers are unchanged, verified against the pre-extraction
implementation. Walking opts into independent foot orientations and disables
the flight rig's initial whole-body settling, which would otherwise move a
planted foot. The small ankle cover is shortened only in the walking pose so
it remains inside the flat sole envelope.

The walk covers about 5.6m of the existing paved west apron and stops before
the actual ground-floor entrance. Eighteen alternating steps use fixed world
anchors, 59% stance with double support, C2 swing easing and terrain support
sampled from the broad rendered fins, including the bevel and cream sole.
Distance along the curve controls root travel. Mild pelvis sway, vertical
weight transfer and forward lean are countered by the ankle transforms, so
the feet remain planted. Freely hanging arms swing in opposition, with mostly
extended elbows and no belly hold. This is deterministic kinematic animation
with contact/clearance constraints, not a general rigid-body walking simulator.

Useful ideas were studied in the user's [Papiertonne gait](https://github.com/HugeFrog24/tibik-papiertonne/blob/fc317341b3824263be0f390e04345430350952e8/src/characters/gait.ts),
[arc-length walk path](https://github.com/HugeFrog24/tibik-papiertonne/blob/fc317341b3824263be0f390e04345430350952e8/src/characters/walkPath.ts)
and [collision helpers](https://github.com/HugeFrog24/tibik-papiertonne/blob/fc317341b3824263be0f390e04345430350952e8/src/physics/collision.ts).
The school implementation does not import that project's skeleton, tucked arms,
stairs, gripping/fall systems, dependencies or scene. It uses the existing
Voyager two-bone solver and school terrain instead.

The implementation also follows [Remotion's frame-driven ThreeCanvas guidance](https://www.remotion.dev/docs/three),
[Three.js arc-length curve sampling](https://threejs.org/docs/pages/Curve.html),
[Three.js raycasting](https://threejs.org/docs/pages/Raycaster.html) and
[Animation Mentor's contact/passing/weight-transfer advice](https://www.animationmentor.com/blog/tutorial-animating-human-walk-cycle/).

## Verification

`tests/schoolMovieWalk.test.ts` measures world-space sole movement after the
actual fixed-length IK solve, not merely the requested foot targets. It checks
every stance at 60 samples/second, both initial plants and all 18 steps, terrain
clearance/contact, a separate sloped-ground fixture, reachable hanging arms,
contact-boundary continuity, random-seek determinism, source wall and fixture
clearance, camera sightlines, portrait reserves and sidewalk camera placement.
The remaining tests protect the existing school/vehicle geometry and all 180
pre-existing composition presets. Four new movie/shot/guide compositions bring
the registry to 184 unique IDs.

Local review renders and motion samples are under `outputs/school-movie-review/`
(ignored). A working composition is provided; a final 60-second film/export has
not yet been authored.
