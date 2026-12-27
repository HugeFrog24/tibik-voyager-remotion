# School short film

Both full exports now include the departure-start correction: Tibik enters the
six-second shot already mid-stride at the existing entrance position, with the
original cruise speed and step cadence. Acceleration happens before the cut-in
and braking after the cut-out. Only chunks 12 and 13 were refreshed; the other
13 chunks retain their previous bytes at each resolution. The 1080p update uses
the lossless UHD exterior frames, preserving the existing delivery method.

All 180 unchanged Sportplatz/Katharinen context frames inside those chunks also
retain their previous lossless pixels at both sizes. Five independently captured
native UHD departure samples match production exactly. The fresh 22 walking
regressions pass, following the 435-test source validation. All 2,565 timestamps,
native decoded frame hashes and the continuous soundtrack were checked at each
resolution; the refreshed footage and neighbouring joins have no flicker/motion
screening flags. The decoded soundtrack remains identical to the previous
delivery. See the [export verification](reports/school-departure-export-2026-12-27.json)
and the preceding [source walking review](reports/school-walk-cutins-2026-12-27.json).

Both validated exports are **85.5 seconds**, 30 fps, with 2565 frames:

- [Portrait UHD, 2160 × 3840](renders/school-movie-full-4k.mp4)
- [1080p delivery, 1080 × 1920](renders/school-movie-full.mp4)

These are now the only retained full-movie files under `renders/`, with their
metadata sidecars. Superseded deliveries, old archives and identical `-optics`
aliases were moved to the Windows Recycle Bin at the user's request. All partial
chunks and current thumbnails remain unchanged. See the
[full-movie cleanup manifest](reports/full-movie-cleanup-2026-12-27.json).

Both retain the repaired setback, four inner-courtyard,
perimeter and sports-approach coverage gaps with existing turf and paving.
In that preceding coverage pass, chunks 0, 1, 5 and 8–14 were refreshed; the five interior-only chunks retain their
validated bytes at both resolutions. Eight independent native UHD replays match
production pixels exactly, and ten original interior references remain identical.
HD exterior frames use the lossless UHD master, while 270 unchanged interior
frames inside mixed chunks retain their original native HD captures to avoid a
sharpness step inside the aquarium shot. No second 3D movie render was needed.

All 2,565 timestamps and all refreshed decoded frames were screened. The motion,
reflection/optical-capacity, chunk-join and soundtrack checks pass; flagged bird,
thin-roof-edge and authored drum-puff changes were individually inspected.
The decoded soundtrack is unchanged. All seven covers were regenerated, keeping
selected option 06 and its separate lower-hand pose. See the
[coverage and delivery evidence](reports/campus-coverage-fix-2026-12-27.json) and
[reproduction instructions](CAMPUS_GROUND_COVERAGE.md).
The preceding coverage and [bike-verge repair](reports/north-entrance-verge-2026-12-27.json)
reports retain their historical hashes and review evidence; their superseded
movie archives have since been recycled.
The separate [red/control pixel audit](COVERAGE_READBACK_AUDIT.md) identifies
remaining imagery-backed surfaces and intentional paving joints. Its findings
are individually reviewed; it does not certify complete neighborhood coverage.

Both include shared Clawd squash/stretch with adequate scaled-foot clearance,
architectural/stationary optics, continuous departure/outro walking, sealed
fleet joins and the corrected Am Gastronom road surface. Their native replay,
reflection, temporal, focus, geometry and soundtrack checks passed. The previous
standard-mode movie files have since been recycled; their review records remain.
See [the preceding optical review](SCHOOL_MOVIE_OPTICAL_REVIEW_2026-12-27.md),
[the machine-readable evidence](reports/school-optics-export-2026-12-27.json),
[CLAWD_BOUNCE.md](CLAWD_BOUNCE.md) and
[ARCHITECTURAL_OPTICS.md](ARCHITECTURAL_OPTICS.md), including the
`--architectural-optics` chunk-export flag and separate cache policy.

Earlier timing notes below describe preceding edits.

The classroom includes the requested [shared Clawd character](CLAWD.md) in the
teacher's swivel chair at T1, facing the class with both square eyes visible to
Tibik. The [white-haired caped student](CAPE_STUDENT.md) occupies P1, the front desk
in the right row, turning toward the teacher. Its longer twin plaits follow the
head, its cape is longer, and chest/cape breathing retains planted hand contacts.
Both characters have seated contact poses and deterministic animation.
Clawd also holds a bright yellow pointer toward the actual chalkboard, with one
hand kept on the desk, and uses shared seeded eye blinks in every scene.
After the desk glance/head lift, Tibik deliberately sweeps across the classroom
and nods twice, with a small seated sway. It is a readable curious look rather
than only subpixel camera drift.
The characters are shared by the main film, standalone POV and classroom
inspections without changing shot timings. Both main part timelines explicitly
disable every shot's attribution overlay; standalone inspection credits and
debug labels retain their existing settings, guarded by a regression check.

The film now has two separate timelines at 1080 × 1920, 30 fps, with a budget
of up to 60 seconds per part. Exactly 60 seconds remains an optional editorial
target once more shots are authored. Part 1 keeps the original 34-second morning
edit as `HalleSchoolMovie`; Part 2 is `HalleSchoolMoviePart2`, currently a
52-second afternoon assembly. Composition durations follow the completed shots.
Each timeline has its own safe-area companion and six-second export chunk cache.

The sole audible track in both main timelines is now the user's supplied
`school-theme.mp3`; all former ambience/bells/drum SFX are retained but muted in
the main mix. See [soundtrack settings and ending advice](public/audio/SCHOOL-THEME.md).
The provisional 0–34 / 34–86 s source selections have short edge fades; a designed
musical ending/reverb treatment remains an editorial proposal, not an applied FX.

Both Aula film shots activate three existing overhead stage heads as slowly
sweeping cyan, magenta and violet spotlights with soft translucent shafts. Their
narrow cones and floor footprints stay in the stage/empty rail-to-stage corridor,
away from the audience and dining area. They add no colored ambient light and
are excluded from cubemap probes; other Aula views keep the static rig. The sweep
continues from the eight-second lunch panorama into the balcony cut.

The courtyard/sports [sand inventory](SCHOOL_SAND_INVENTORY.md) identifies five
actual sand footprints. They now use independent aperiodic geometric mounds and
hollows, preserving borders and equipment/rider clearance areas.

The aquarium operator now stands 1.2 m farther north in the same clear hall,
filming diagonally toward the tank. Both optical lens stops are recalibrated for
the longer sightlines: roughly 34.35° for the fish and 16.21° for the final board
detail. Subject scale, the gentle zoom timing, handheld shake and late constant-
magnification rise are retained; the operator remains positionally fixed until
that vertical rise. Tank/glass/decorations and the room footprint are unchanged.
Uneven 4–9 Hz angular micro-jitters supplement the slower framing drift; they
are evaluated from absolute time and become more pronounced on screen at higher
magnification, rather than being smoothed like a stabilized rig.

The arrival crane flies through a local translucent cloud layer at scene Y
60–138 m, then clears it as the camera drops below the layer. The postprocessing
ray march uses the actual depth buffer and current camera matrices, stopping at
visible surfaces. It reuses the original seeded density field, has no temporal
history/jitter, and keeps the existing ACES response. This separate low layer is
limited to the arrival shot; the existing high sky/window clouds are retained.
Eight [shared black crows](CROW.md) cross at cloud altitude with individually
phased, genuinely bending wings. Both fog and birds are world-space elements.

Tibik's full arrival walk now plans 22 steps through 11.6 seconds, so the
ten-second shot cuts during steady walking before its final stop ramp. The route
still ends short of the entrance; no door or handle animation is added. In the
Katharinen outro, the same northbound path is translated 5.5 m toward the camera
and leftward in frame. Its 1.7 m travel, speed profile and six-step cadence stay
unchanged.

| Shot                                     | Proposed seconds | State                                                                                                                                    |
| ---------------------------------------- | ---------------: | ---------------------------------------------------------------------------------------------------------------------------------------- |
| North Haupteingang establishment         |                3 | Built: pedestrian eye height on the school-side sidewalk northwest of the entrance, looking southeast with a 0.9m move                   |
| Plush frog approaching the west entrance |               10 | Built: high roof overview with continuous descent and a gentle rear-following arc throughout the walk                                    |
| Classroom 306 stair landing / door plate |                3 | Built: leftward camera turn with a centered plate close-up                                                                               |
| Classroom desk POV / chalkboard          |                9 | Built: P5 desk glance and head lift, continuing handheld, shared plush arms and the 07:30 bell                                           |
| Aquarium and braille board               |                9 | Built: handheld optical zoom to fish and R/S/T, followed by a smooth upper-row rise at unchanged magnification                           |
| Afternoon north entrance establishment   |                3 | Built: northeast school-side sidewalk angle at 13:00; starts Part 2                                                                      |
| Aula dining / performance-stage panorama |                8 | Built: Tibik with lunch at the nearest table, beige thermoses on all six tables; panorama toward the stage                               |
| Aula balcony facing performer            |                4 | Built: standing on the north balcony, gently panning over the rail toward the full stage at 13:20–13:25                                  |
| Turnhalle interior pan                   |                6 | Built: basket-to-climbing-fixtures pan at 13:30, with gravity-driven hopping/turning Clawd                                               |
| Frog riding the courtyard swing          |                8 | Built: closer frontal nest-swing shot at 15:10, with checked seat, feet, palm and suspension contacts                                    |
| Courtyard hand drum / Clawd dance        |                4 | Built: north-facing sandbox camera, caped student playing an hourglass hand drum, with the fan bench and Aula terrace visible            |
| South courtyard crane                    |                5 | Built: straight eastbound flight, facing east at an oblique ground angle, 15:25–15:30                                                    |
| Sportplatz pan                           |                5 | Built: anonymous eye-height walk from the east exit over the paved front yard, revealing goals/track and distant Hundewiese, 15:30–15:35 |
| West courtyard departure                 |                6 | Built: Tibik leaves the west entrance while the camera backs out beside the Transit and rises, 15:40–15:41                               |
| Katharinen southeast corner              |                3 | Built: Tibik walks away along the Zerbster frontage sidewalk, 15:41–15:42                                                                |

Part 1 ends on the aquarium's Braille detail at story time 08:20. Part 2 restarts
at 13:00, includes the swing at 15:10, hand drum at 15:20 and five-second south
courtyard flyby at 15:25, the Sportplatz at 15:30 and the west courtyard departure
at 15:40, then the Katharinen corner at 15:41. Part 2 runs 52 seconds, leaving 8 seconds within its budget. Part 1 has 26 seconds of available capacity
while its duration remains 34 seconds. Every earlier shot idea is retained.
The two parts live under `Halle/Movie/Part-1-Morning` and `Part-2-Afternoon`;
existing composition IDs remain registered once. Scene timing and individual
shot props live inline in `SchoolMovieTimeline.tsx` and
`SchoolAfternoonTimeline.tsx`. The connected standalone morning shots
are `HalleSchoolEstablishShot`, `HalleSchoolArrivalShot`,
`HalleSchoolClassroomEastDoorShot`, `HalleSchoolClassroomPOVShot` and
`HalleSchoolAquariumShot`; double-click their
clips to open them. The afternoon shots are `HalleSchoolAfternoonEstablishShot`
and `HalleSchoolAulaShot`, followed by `HalleSchoolAulaBalconyShot`,
`HalleSchoolGymShot`, `HalleSchoolSwingShot`, `HalleSchoolDrumShot`,
`HalleSchoolCourtyardFlybyShot`, `HalleSchoolSportsShot` and
`HalleSchoolDepartureShot` and `HalleSchoolKatharinenCornerShot`; their distinct connections open the correct clock and
camera in Studio. Generated terrain, vegetation and character joints are one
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

The full walk plan covers about 5.6m of the existing paved west apron and ends
before the actual ground-floor entrance, after the movie has cut away.
Twenty-two alternating planned steps use fixed world
anchors, 59% stance with double support, C2 swing easing and terrain support
sampled from the broad rendered fins, including the bevel and cream sole.
Distance along the curve controls root travel. Mild pelvis sway, vertical
weight transfer and forward lean are countered by the ankle transforms, so
the feet remain planted. Freely hanging arms swing in opposition, with mostly
extended elbows and no belly hold. This is deterministic kinematic animation
with contact/clearance constraints, not a general rigid-body walking simulator.

The crane opens 140m above the highest school roof, backed off far enough to
capture the building. It descends continuously throughout the ten-second walk,
with geometric distance interpolation for a steady visual approach. It reaches
the close following position at the end, rather than diving early and waiting.
A gentle 60-degree rear arc develops during the descent; the camera stays behind
Tibik and finishes 6.5m away horizontally and 4.8m above the courtyard. Source
surface/segment and conservative tree-crown checks cover the whole move. This
is a cinematic camera path, not a physical drone flight simulation.

The aerial uses a distance-adaptive perspective near plane (0.15–8m), updating
the projection each frame. Retaining the close-up 0.025m near plane at the high
camera caused visible depth fighting between millimetre-offset paving and
terrain. Before/after native stills confirm that the camera precision change
removes those broken surface patches without moving the paving. This uses the
documented [Three.js perspective camera API](https://threejs.org/docs/pages/PerspectiveCamera.html).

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
The remaining tests protect the existing school/vehicle geometry and the
composition registry. The movie/shot/guide/landing compositions bring the
registry to 192 unique IDs, including both parts and their connected shots. Existing IDs are preserved; the arrival shot's
camera defaults were deliberately revised at the user's request.

Local review renders and motion samples are under `outputs/school-movie-review/`
(ignored). A working composition is provided; the complete planned film/export has
not yet been authored.

## Proposed school-day timing

The editorial day is 13 May 2026 in Europe/Berlin. This is a fictional shot
schedule, aligned with the existing eight-lesson bell timetable, rather than a
claim about a particular pupil's real timetable.

| Shot                                  | Story time  |
| ------------------------------------- | ----------- |
| North entrance establishment          | 07:20–07:21 |
| West entrance arrival                 | 07:21–07:28 |
| Stair landing / room 306 plate        | 07:28–07:30 |
| Classroom, seated at the first bell   | 07:30–08:15 |
| Aquarium / braille board during break | 08:15–08:20 |
| Afternoon entrance establishment      | 13:00 hold  |
| Aula lunch / performance              | 13:00–13:20 |
| Aula balcony                          | 13:20–13:25 |
| Turnhalle, seventh lesson             | 13:30–14:15 |
| Swing after the eighth lesson         | 15:10–15:20 |
| Courtyard hand drum                   | 15:20–15:21 |
| South courtyard                       | 15:25–15:30 |
| Sports field                          | 15:30–15:35 |
| West courtyard departure              | 15:40–15:41 |

`schoolFilmSchedule.ts` maps frames proportionally to these intervals. Missing
hours are skipped at cuts. Sun/sky, analog hands, digital scene time and bell
events consume that mapping. Wind, gait and camera motion retain physical movie
seconds. The current opening includes the classroom cut at second 16 / frame
480: its clock and first-lesson bell start together at 07:30. The aquarium cut at
second 25 / frame 750 starts at 08:15 without a second bell or ambience duck.
Part 2 has its own frame origin: a three-second 13:00 entrance hold, then the
Aula panorama beginning at frame 90 / second 3. Its clock and lighting advance
together through the proposed 13:00–13:20 lunch interval. The part-aware film
planner deliberately omits the lunch boundary bell as well. See
[the clock inventory](CLOCK_INVENTORY.md).

## Classroom landing shot

The east landing shares the actual classroom door, threshold and surveyed roof
registration. Its short descending stair and interior finishes are interpreted,
not a measured stair survey. The blue leaf has cream hardware and blue reveal
liners closing the plaster gap. The white plate reads blue “Raum 306” and black
“Klasse 10” / “und Tibik”, in a grey U holder with no upper rail. The joke and
sticky note from the reference are omitted.

The portrait movie camera turns left while approaching around the plate,
keeping it centered in the usable portrait area; the close-up card is over 500
pixels high at native resolution. `HalleClassroomEastDoorPlate` is a separate wide inspection of that same
geometry under 4-OG / Classroom / East. The main movie hides credits; standalone
views retain them. The seated classroom shot follows this lead-in immediately.

## Seated classroom POV

The camera sits at pupil desk P5, looking west toward the chalkboard. Its slow
pan, millimetre-scale eye sway and slight roll are calculated from the clip
frame, so seeking does not change the result. The actual shared room, clock,
desk dressing and lighting are used. The existing North opening camera is
turned farther toward the stair landing and widened to 62 degrees, preserving
its sidewalk position while showing more of the stairs.

`PlushFrogArms` extracts the existing Voyager limb meshes into a shared facet;
the POV mounts no head or torso. Resting hands stay anchored to the tabletop,
while slight shoulder motion is resolved through the existing limb solver.
Clear hand footprints are reserved in P5's deterministic stationery packing.
Regressions sample the padded fins and curved arms against the table, props
and camera, check fixed wrists and safe chalkboard framing, and verify one
07:30 bell at the cut. The nine-second shot lets the supplied 8.012-second bell
finish naturally. Story time advances proportionally through the first lesson;
the subtle camera motion and character motion use movie seconds.

## Aquarium and Braille-board shot

The nine-second shot follows the classroom at film second 25 / frame 750 and
starts at story time 08:15, with ambience only. The earlier classroom bell has
already finished before the cut. The
camera begins diagonally with both subjects visible, then uses a substantial
lens zoom to track a fish, before panning/refocusing to a few Braille letters.
It stays in the existing first-floor
Westflur; the cabinet, board and intervening ficus retain their registration.
The North establishment now lasts three seconds and keeps its complete move.

The operator stays at one position throughout. The first 0.6 seconds establish
both objects; the lens zooms to a 14-degree vertical field of view by second 2,
holds the tracked fish until second 3.8, then pans and pulls focus through second
6.8. The final 18-degree view holds the R/S/T group and their printed labels.
This is about thirteen times the opening magnification at the fish hold, using
the perspective lens rather than cropping a raster image. Small, uneven yaw,
pitch and roll combine separate frequencies. Yaw/pitch tremor is reduced at high
magnification, while the viewpoint remains fixed. All motion is frame-addressed.

`AquariumFocus` uses the existing postprocessing stack's documented
[depth-of-field effect](https://react-postprocessing.docs.pmnd.rs/effects/depth-of-field)
with focus distances in scene metres. It follows the tracked fish, then the
actual S cell. The depth buffer separates foreground and background; it is a
raster lens approximation, with limitations around transparent edges, not a
physical lens ray tracer. A fixed ACES filmic pass preserves the scene's tone
mapping without history-dependent exposure. The standalone shot has a
`depthOfField` toggle for comparison. Camera and focus are computed from the
frame, following [Remotion's ThreeCanvas guidance](https://www.remotion.dev/docs/three-canvas).

`SchoolAquarium` is shared with the existing hallway inspections. Eight fish
follow deterministic elliptical circuits with articulated tails and fins.
Coral-shaped ornaments and aquatic flowers occupy a separate rear planting
zone. Two aerator columns fade bubbles at emergence and at the surface. The
water mesh updates its height and normals from movie seconds, with matching
frame-driven shader detail and expanding aerator rings. The open upper rim
exposes the surface. These are procedural animations with checked clearance,
not a fluid or fish-behaviour simulation.

This shot fixes its reflection-capture position outside the tank. Letting the
nearest reflective surface choose a new probe position during the pan caused
visible brightness pops between the tank and the opposite hallway windows.
Other inspection views retain their existing reflection placement.

All 26 raised-dot letters match the [DBSV A-Z reference](https://www.dbsv.org/wie-die-brailleschrift-funktioniert.html).
An independent dot-number fixture protects the mapping; projection tests check
reading orientation and printed-label placement. The enlarged cells teach the
basic alphabet, with uppercase print labels identifying each letter. They are
not capital-prefixed text. The [BSKDL reference, section 2.1](https://www.bskdl.org/download/textschrift/bs-2021-07-17-UBP.pdf)
provides the broader German Braille context.
This verification covers the alphabet board. The classroom brailler's unlabelled
paper still contains repeated raised-dot samples rather than authored lesson text.

## Afternoon opening

Part 2's first three seconds use a separate northeast-sidewalk camera, at the
same pedestrian eye height and with the full entrance stair inside the portrait
safe frame. This re-establishes the building at 13:00 with the shared solar
lighting; no arrival actor is included. The following eight-second Aula shot
uses the original registered hall, furniture, stage and piano. A fixed operator
in the east cross-aisle holds the dining view briefly, pans smoothly across the
audience and settles on the performance stage. A fixed reflection probe keeps
arbitrary seeks independent of the previous view. Clocks and exterior/interior
daylight use the same `SchoolStoryTime` mapping. Undated inspections retain
their earlier camera and lighting defaults.

The balcony cut follows at second 11 / frame 330 for four seconds. The fixed
operator stands 1.62m above the existing balcony deck, one metre from its east
end, looking diagonally across the hall as requested. It pans gently toward the
stage through a 60-degree vertical field
of view. The whole proscenium stays within the portrait reaction margins; the
handrail provides foreground context below it. The eye and view rays clear the
rail cap, slab, side walls and sloping roof. Its reflection probe is fixed at
the balcony viewpoint, so seeking does not inherit the previous floor-level
camera. The shared clock/daylight mapping advances continuously from 13:20 to
13:25, without a bell.

The Turnhalle follows at second 15 / frame 450 for six seconds, starting at
13:30 and advancing through the seventh lesson toward 14:15. A fixed operator
in the southeast corner pans from the north basket and green court to the west
climbing ladder. Its 74-degree portrait lens retains the subject inside the
reaction margins; the existing room, fixtures and inspection presets are shared.
Sunlight uses the same scheduled instant as the rest of the film, with a fixed
reflection probe to make arbitrary seeks repeatable. There is no physical clock
in the existing gym model, so no additional clock or scoreboard is invented.

Part 2's master audio starts the 13:30 bell once, exactly at the gym cut. The
standalone shot starts that same recording at local frame zero; its local bell
is disabled inside the main timeline. The supplied 8.012-second recording stays
at its original speed and level. The current assembly retains the full natural
tail across the gym/swing cut. The standalone six-second gym inspection still
uses a 0.25-second fade to avoid cutting off its local recording. Studio and
the chunk export share the envelope; the source WAV is unchanged. This follows
Remotion's [frame-derived numeric volume guidance](https://www.remotion.dev/docs/html5-audio#volume).

The earlier drum-pass Part 2 was 990 frames / 33 seconds; the courtyard and
Sportplatz/departure passes extend it to 1,470 frames / 49 seconds.
`HalleSchoolMoviePart2SafeArea` shows the editing margins.
Each new shot also has its own connected standalone inspection. Camera tests
check operator/furniture clearance, stair/stage portrait framing and smooth
angular motion. Native main/standalone and discontinuous-seek PNG comparisons
match byte for byte; the morning classroom/aquarium stills retain their previous
hashes. The opening review is under `outputs/school-parts-review/`; balcony
start/middle/end and main/standalone comparisons are under
`outputs/school-balcony-review/`. The later diagonal balcony and Turnhalle pass
is recorded under `outputs/school-gym-shot-review/`: native main/standalone
frames match at start/middle/end; the old gym inspection and dining picture are
unchanged. All 281 code tests, lint/types, strict Knip, dependency and publication
checks pass. The 21-second PCM mix has one 13:30 bell, no interior silent 10ms
windows or clipping, and matches an independent numeric-envelope reference.
Audio is verified programmatically without an auditioning claim. No new Part 2
MP4 is exported in this pass.

## Courtyard swing at 15:10

The eight-second `SchoolSwingShot` follows the Turnhalle at Part 2 second 21
(frame 630). Its shared story clock advances from 15:10 to 15:20 on 13 May 2026;
all time-aware props and astronomical sunlight receive that same instant. Wind,
Tibik and the camera use movie seconds. No new bell is triggered at this cut.
The original nest swing, sand, timber A-frame and bench remain registered in
place; ordinary inspections retain the stationary empty swing.

The basket, slings, chains and rider share one east–west suspension transform
around the fixed north–south top pivots. A nonlinear damped pendulum is solved
at a fixed 240 Hz and interpolated without playback history. A small pumping
term, body lean, existing head movement and blinks avoid a rigid repeated pose.
The closer camera looks mainly into Tibik's face, with a slow 25 cm approach.

The shared plush rig has optional seated thigh pads, forward knee bend hints
and explicit palm orientations. Standing, walking and Voyager defaults retain
their original geometry. Both palms remain at fixed material points on the red
side ropes. Their actual bevel buffers fit outside the rope cylinders with a
1 mm surface clearance; IK anchor drift is below numerical tolerance across
all 240 frames. Torso/thigh and foot buffers stay above the concave basket's
support surface; feet remain fixed in basket coordinates. Limb buffer checks
cover the net, wood frame, ropes and terrain, while suspension endpoints retain
length and join position. These checks cover geometric contact; they are not
a claim of a cloth or load-certified playground simulation.

`tests/schoolSwing.test.ts` checks every output frame, arbitrary seeks, smooth
pendulum velocity, schedule/bell events and portrait reserves. Native start,
turns, middle and end frames plus main/standalone and out-of-order replay
comparisons are kept locally in `outputs/school-swing-review/`. This pass does
not export a new Part 2 MP4.

## Courtyard hand drum and background Clawd

The four-second `HalleSchoolDrumShot` follows the swing at Part 2 second 29
(frame 870), progressing from 15:20 to 15:21. The camera stands near the sandbox,
looking north over the paved courtyard. The fan bench and Aula's exterior
terrace/balcony remain in the portrait reserves, alongside the full performer.
The later courtyard and sports allocations now begin at movie seconds 33 and
38, at story times 15:25 and 15:30 respectively. No bell is added here.

The shared caped student carries a blue and gold hourglass drum diagonally.
Both end diameters remain 290 mm; the blue center radius is 27% smaller, with
fitted gold bands, lacing and stave seams. One palm supports the barrel while
the other hits the near drumhead, following six explicit impact timestamps.
The standing white underskirt now overlaps beneath the burgundy hem rather
than hanging as a separate band; the seated fold remains connected.

Those same six timestamps drive the hip sway, hip roll, head nod/tilt and sound.
The stronger dance accents use 7.5 cm lateral hip sway per side, a 2.8 cm
beat dip, 5.7° hip roll, 13.2° head nod and 5.2° head tilt. Body lean follows
the weight shift, so it adds to the head tilt rather than cancelling it. Neck and head
share the nod so the longer hair clears the collar at every dancing frame.
The drum follows the upper body, hand IK retains contacts, and two-bone leg IK
keeps the feet planted while the hips move. All 120 frames check actual skinned
glove/body buffers against the drum, along with foot anchors, reach, replay and
framing. The hair/collar/cape triangle checks include every dancing frame.
The lower standing skirt has 6 mm of extra radial ease at its hem. A separate
120 Hz sweep checks actual skirt/underskirt triangles against both legs with
1 mm clearance, and the final portrait camera verifies alternating 11–12° head lean.
Clawd is farther back on the right, hopping ballistically and turning a quarter
turn during each hop, with rotation held during ground contact.

One original Sound-generated palm impact is onset-trimmed and reused for all
six booms. Audio onset is within 6 ms of the authored impact; the final tail
fades if the current timeline ends during its decay. Studio and the chunk
exporter share event times, gain and end-fade parameters. A four-second PCM
render through the production FFmpeg filters matches the independent numeric
volume reference within 0.00000003 full scale, with a peak below 0.331. Audio has
been checked programmatically; no listening assessment is claimed.

Native final main/standalone and repeated-seek PNGs match byte for byte; the
classroom reference frame retains its earlier hash. The 33-second PCM mix peaks
at 0.98891 without clipping and has no interior silent 10 ms windows. All 305
regression tests pass, together with lint/types, strict Knip, dependency and
publication checks. Native review files and audio reports are local to
`outputs/school-drum-review/`. No new full-film MP4 is exported in this pass.

## Incremental export and quality review

Export the first 15 seconds at native 1080 × 1920 / 30 fps:

```sh
npm run render:chunks -- --composition HalleSchoolMovie --seconds 15 --capture-frames --output renders/school-opening-15s.mp4
```

This uses the Voyager workflow: muted H.264 video chunks followed by one
continuous soundtrack mux, avoiding independently encoded audio joins. The
chunks cover frames 0–179, 180–359 and 360–449. Omit `--seconds` for the whole
current 34-second assembly (six chunks; the last ends at frame 1019).
Use `--composition HalleSchoolMoviePart2` for the separate afternoon timeline;
its current 1,470 frames use nine chunks and a separate cache. Its independent
event planner starts at 13:00 and does not inherit the morning bell.

```sh
# Rerender only the last three seconds, reusing chunks 0 and 1:
npm run render:chunks -- --composition HalleSchoolMovie --seconds 15 --capture-frames --changed 2 --output renders/school-opening-15s.mp4
# Reuse all matching cached video chunks and remux the audio:
npm run render:chunks -- --composition HalleSchoolMovie --seconds 15 --capture-frames --changed none --output renders/school-opening-15s.mp4
```

Chunk indexes start at zero. Cache manifests validate range, dimensions, fps,
render profile and composition props. **Source dependency invalidation is
manual:** list every affected index when changing shared geometry, lighting or
materials, or omit `--changed` to render all chunks. Timing edits invalidate
every following chunk; the shorter opening requires a fresh export. Capture mode retains PNGs
for review; retain the same flag when reusing that cache. Cached exports and
quality artifacts remain under ignored `renders/` and `outputs/` directories.

The school placeholder is non-musical ventilation/courtyard hum generated with
Sound. The original 16-second take is uniformly amplified (+40 dB, 24-bit PCM)
and extended to 34 seconds with 0.25-second equal-power crossfades into its own
opening ambience; its first 15.75 seconds are unchanged. The timeline/exporter
applies 0.32 gain and half-second outer fades. Original take and continuation
stay private. The supplied school
bell remains unchanged and is mixed at scheduled events. The ambience dips to
15% of its usual level under each bell, with a 0.25-second approach and
0.35-second recovery, preserving headroom without changing the bell recording.
Studio and the exporter's [sample-based FFmpeg envelope](https://ffmpeg.org/ffmpeg-filters.html#aeval)
share these parameters. Future extensions
beyond the current source length require a longer soundtrack; the exporter
rejects an undersized source instead of introducing silence.

`scripts/check-film-quality.py` examines every decoded frame's timing and native
checksum, then screens RGB triplets using optical-flow registration, subpixel
edge uncertainty and forward/backward flow consistency. It excludes the intentional
three-second and thirteen-second cuts. It also checks decoded audio against the expected continuous
source, interior silence, clipping and the six-/twelve-second joins. Optional
analysis dependencies are `numpy` and `opencv-python-headless`; install them in
an isolated environment. Synthetic controls include an injected full-frame
flash, a local colored pop and normal camera translation, accelerating zoom and JSON-safe low-confidence reporting.

```sh
python scripts/check-film-quality.py renders/school-opening-15s.mp4 --source-audio public/audio/school-opening-placeholder.wav --cuts 90,390 --report outputs/school-render-review/quality.json
node scripts/check-school-render.mjs renders/chunks/HalleSchoolMovie/bundle
```

The latter compares native PNG hashes at discontinuous fresh-page seeks versus
captured export frames, including cut/chunk boundaries. The screen is evidence
against flashes, state/history dependence, missing frames and soundtrack gaps;
it cannot certify the absence of all fine texture shimmer or subjective pan
judder. Review flagged regions and actual images before accepting an export.

The previous opening review, before the three-second hook edit, had 450 native frames at 30fps, zero detected flash
candidates, duplicate frames or motion spikes, and timestamp spacing within
0.7 microseconds of the expected interval. Its 720,000 audio samples have no
interior silent windows or clipping and correlate 0.999699 with the continuous
source. Four discontinuous native PNG replays from that export bundle
match the captured frames byte for byte, including both ends of the revised
North shot. The JSON report records the video and
source-audio SHA-256 values; these results retain the screening limits above.

The seated POV export has 270 native frames, no detected flash candidates,
duplicate frames or motion spikes, and a 0.999990 correlation with the unchanged
bell recording. The earlier assembled 28-second soundtrack was also checked after AAC
encoding: no clipped samples or interior silent windows. A regression mixes the
actual bell and ambience samples and reproduces the original peak overrun when
the ambience dip is removed. All 264 code tests and eight Python QA controls
passed in that review. Local reports are under `outputs/classroom-pov-review/`.

The earlier aquarium pan and hook previews are reviewed under `outputs/aquarium-review/`.
That nine-second aquarium export has 270 native frames and the three-second
North preview has 90. Both pass the existing screen with no flash candidates,
duplicate frames or motion spikes. Aquarium bell audio correlates 0.999990 with
the supplied recording. The 34-second AAC soundtrack with bells at seconds 16
and 25 has no clipped samples or interior silent windows; its peak is 0.987144
and its correlation with the uncompressed reference mix is 0.999935. A repeated
fresh-page aquarium seek and its first frame in the main timeline produce
identical native PNG hashes. All 270 code tests and eight Python QA controls pass.
These are screening results with the limits described above; the earlier
`school-opening-15s.mp4` has not been overwritten by this timing edit.

Collision regressions cover two minutes at 120 samples/second. They check
conservative fish capsules against other fish, the tank, substrate, waterline
and the rear planting zone; bubbles and rooted decorations have separate bounds.
Camera checks cover the actual hallway and portrait framing. Audio regressions
check both complete bell/ambience overlaps. These checks complement visual review.

The later handheld/macro revision is reviewed under `outputs/aquarium-focus/`:
native stills cover the diagonal overview, tracked fish, focus pull and letter
detail, with an all-sharp comparison. Fresh-page replay checks compare the
standalone shot with its main-timeline entry. Regression checks keep the camera
position fixed, constrain angular motion, protect subject/label framing, and
match focus to the actual animated fish and mounted letters. This revision has
not overwritten the earlier aquarium MP4; that file shows the prior camera move.
All 271 code tests, lint, strict Knip and dependency checks pass. The fish-hold
and letter-detail PNGs match their main-timeline frames 825 and 990 byte for
byte on fresh pages. The close-up also exposed a tail/body seam; a small caudal
joint now closes it within the existing conservative fish collision envelope.

The pre-split complete macro revision was exported as `renders/school-movie-34s.mp4`
using six chunks (five six-second chunks and a final four-second chunk). Review
artifacts are under `outputs/school-movie-34s-review/`. All 1,020 decoded native
frames have regular timestamps and no duplicates. Thirteen fresh-page PNG
replays, including classroom and aquarium chunk boundaries, match byte for byte.
That review exposed a classroom mirror/window reflection discrepancy: the
nearest-surface probe could read the default or previous camera during frame
commit. The seated shot now uses a fixed probe in front of the mirror; only its
three affected chunks were rebuilt after the initial complete export.

The unchanged strict optical-flow screen retains 62 aquarium candidates and one
motion candidate, so it is **not an automatic all-clear**. Exact fixed-eye
rotation/zoom alignment clears the static-edge zoom/pan candidates with the same
residual thresholds; four remaining residuals are on the continuously turning
fish's tail. Native adjacent-frame inspection and denser encoded pan samples
found no confirmed flash or focus pop. Injected global/local flashes still flag.
The optical focus changes by at most 2.65cm per frame, without history-dependent
autofocus. The telephoto sweep is brisk; these checks do not certify every
perceptual motion preference or subpixel shimmer. The final 1,632,000 audio
samples have no interior silent windows or clipping, correlate 0.999935 with the
reference mix, and preserve the bells at 16s and 25s. Audio was checked
programmatically, without a listening claim. That pre-split review had 271 code tests, eight Python
QA controls, lint/type checks, strict Knip and dependency checks pass.

The initial two-part edit reused all six Part 1 picture chunks and replaced
the continuous soundtrack mix to remove the 08:15 bell and its duck. Native
decoded checksums confirm all 1,020 video frames are unchanged. The updated audio
is compared with a one-bell PCM reference, including the aquarium interval on its
own; it has no detected interior gaps or clipping. The existing MP4 now contains
this revised mix. All 275 code tests, lint/types, strict Knip and dependency checks
pass for the split. Part 2 has been reviewed in Studio and with native stills;
it has not yet been exported as a new MP4.

Two subsequent geometry corrections refine this split. The bare north verge
measured about 40–63cm west of the entrance and 70–73cm east of it. Both lawn
boundaries now meet the existing sidewalk edge; paving, bicycle pads, planting
registrations and source terrain remain intact. Fresh native entrance views
from both sides show the join. The Aula wardrobe canopy and its supports now
reach the balcony underside at 2.67m above the hall floor, closing the roughly
50cm gap while retaining the hook rail and footprint. Native dining frames
show the direct connection. All 276 code tests, lint/types, strict Knip,
dependency and publication checks pass. Only Part 1's outdoor chunks 0–2 are
rebuilt for the lawn correction; later classroom/aquarium chunks retain their
previously reviewed pictures and the single 07:30 bell mix.
The three rebuilt chunks contain 540 frames: the unchanged optical-flow screen
flags no flicker or motion candidates and finds no duplicates. All 1,020 native
decoded timestamps remain regular, and frames 540–1019 match the previous export
exactly. The continuous audio retains 1,632,000 samples, no interior silent
10ms windows or clipping, and 0.99992 correlation with the one-bell reference.
Current native geometry proofs and the detailed report are under
`outputs/school-parts-review/`; earlier aquarium screening limits still apply.

## Classroom dressing

The classroom now has a shared scheduled analog clock over the relocated basin
and mirror, a shorter teaching-tool board with full-size demonstration tools,
and a bottom chalk tray with a yellow sponge. The west door has classroom-side
hinges on the left and its handle on the right. Pinned pages are individually
skewed.

Student chairs use the same `SchoolChairs` factory as the Aula and corridor,
including the curved lower sled loops and level backrests. The teacher instead
has a black five-caster office chair without arms/pedal and a two-metre desk.
The computer desks retain their original placements. Student rows are denser,
with a narrow window-side gap and a larger north/braille-side aisle; small,
visible yaw differences are checked for tabletop intersections and chair travel.

Seeded folders, ruled pads, pencil cases and writing tools have separate
in-plane angles. Deterministic rejection packing keeps them within their desk,
away from lamps/brailler and from one another. Each student has one pencil case;
the teacher has none and instead has a blue 21.5 × 30.4 cm Klassenbuch with blank
identification fields. The brailler's emerged paper is a thin backward-curled
surface with raised-dot samples following its curve. The emerged sheet rises
only 5.5cm and bends 17cm backward, ending almost horizontal within the desk.

## Cloud and atmosphere pass

The deferred cloud investigation is now documented in [CLOUDS_RESEARCH.md](CLOUDS_RESEARCH.md).
A shared deterministic density volume supplies soft, translucent formations in
sky-visible shots, including through classroom, Aula and Turnhalle windows.
The user's clarified scope excludes downward aerials without sky and fully
occluded interior views. Motion is frame-derived; lighting follows the schedule.
The research note records native visibility/replay evidence, rendering cost and
limits. Both updated native exports are available as
`renders/school-movie-part1-clouds.mp4` (34 seconds) and
`renders/school-movie-part2-clouds.mp4` (33 seconds).

The aquarium macro magnification is 10% lower, retaining its opening framing,
fixed eye, focus pull and handheld angles. The drum camera approaches 40% of
its initial subject depth while reducing focal length by only 8%, so the student
grows about 53% in frame. A small downward reframe keeps the feet above the
reaction-panel margin. The continuous beat phase drives an 8–17 degree head nod
and alternating roll; the projected head leans about 17–18 degrees on impacts.
The supporting elbow bends around the barrel, the palm faces inward and the wrist
runs around its circumference. Drum, hand targets and elbow hints travel together
with the hip sway. The striking glove still contacts the head on all six booms.

The chunk exporter accepts the supported Remotion backend option `--gl vulkan`.
It selected the NVIDIA RTX 4090 Laptop GPU on this machine; the default ANGLE
backend selected Intel UHD. Backend choice is part of the picture-cache signature;
retain the same option when reusing chunks. This does not guarantee the same
GPU selection or identical pixels on another machine. For example:

```sh
npm run render:chunks -- --composition HalleSchoolMoviePart2 --capture-frames --gl vulkan --output renders/school-movie-part2-clouds.mp4
# After a change confined to the drum shot, rebuild its two overlapping chunks:
npm run render:chunks -- --composition HalleSchoolMoviePart2 --capture-frames --gl vulkan --changed 4,5 --output renders/school-movie-part2-clouds.mp4
```

The full export review lives under `outputs/school-cloud-export-review/`.
All 2,010 native decoded frame hashes and timestamps are checked, with no adjacent
duplicates or irregular presentation intervals. Audio is compared sample by sample
with an independent ambience/bell/drum reference; neither part has an interior
silent 10ms window or clipping. Audio review is numerical, not a listening review.
Every frame also receives a separate 270×480 sky-aperture/opacity diagnostic:
all 360 sky-visible Part 1 frames and 630 Part 2 frames contain cloud opacity.
Natural exports keep the actual glass materials.

The unchanged strict optical-flow screen retains 65 Part 1 candidates. Exact
roof-plane reprojection clears the three roof-edge candidates. Exact fixed-eye
camera homographies clear the static aquarium zoom/pan residuals; two remaining
residuals follow a fish tail turning toward the camera, confirmed in adjacent
native frames and 30fps video samples. This is documented candidate review, not
a mathematical proof of zero perceptual flicker. Fresh-page boundary replays are
also compared: two swing frames differ in 39 and 51 pixels by at most one 8-bit channel
level; the affected drum boundary frames reproduce exactly. The report retains
this small backend rounding difference instead of claiming universal byte identity.

## Straight eastbound courtyard flyby and Aula dining occupant

Part 2 now ends with `SchoolCourtyardFlybyShot` at movie seconds 33–38. Its
connected standalone inspection is `HalleSchoolCourtyardFlybyShot`, registered
once under Part-2-Afternoon/Shots. The camera travels on one constant-height,
constant-speed west-to-east line above the southern yard. It faces east along
the flight and looks approximately 39 degrees down, producing an oblique ground
sweep instead of an overhead map. There is no yaw sweep, lateral bend or optical
zoom. The bench grove, paths, timber S walkway and play hills pass through the
reaction-safe region. Geometry and planting placements are unchanged.

`SchoolStoryTime` supplies the existing courtyard schedule, 15:25–15:30 on
13 May 2026 in Berlin. The same instant drives sunlight and all modeled clocks;
foliage/cloud animation uses the continuous physical film offset at 33 seconds.
No extra bell is added. Both main part registrations keep overlays hidden, and
the new standalone inspection retains source credits.

Tibik sits in the existing north-side chair of dining table 6, the table nearest
the opening Aula camera. His two eyes face into the initial view. A small
breathing scale and torso lean are re-seated against the real chair support
surface on every frame. Asymmetrically placed palms rest on the tabletop while
arm IK absorbs body movement. Bent legs and slightly toe-down, asynchronous
foot movement give the short-legged plush a relaxed dangling pose. Feet are
not forced to reach the floor. The same occupant remains present in the balcony
shot; ordinary room inspections retain their original unoccupied furniture.

The Part 1 tank zoom now takes 2.8 seconds instead of 1.4 seconds, reaching a
36-degree vertical FOV instead of approximately 15.54 degrees. Fish occupy
about 42% of their former linear apparent size. The wide opening, fixed operator
position, focus pull and final R/S/T letter-detail magnification remain.

Part 2's non-musical ambience is a 60-second local crossfaded extension of the
existing bed. Its first 33.75 seconds are sample-identical; Part 1 retains the
original file. Studio and the chunk exporter select the same part-specific
source. Separate drum decay tracks preserve overlapping sounds without the
Studio Track overlap error. See `public/audio/SCHOOL-AMBIENCE.md`.

Native start/middle/end previews and parent/standalone comparisons are under
`outputs/courtyard-flyby-review/`. Both Aula and flyby paired frames match byte
for byte. All 326 Node tests, lint/types, strict production Knip, dependency and
publication checks pass. The dining regressions sample rendered torso/thigh,
limb, palm and foot geometry through all 240 Aula poses, checking seat/table
contacts, reach, floor/furniture clearance and actual chair tubes. The camera
regressions check all 150 flyby frames for a straight line, eastward heading,
oblique pitch, terrain clearance, framing and scheduled lighting.

The existing complete MP4s and their full-cloud QA report predate these authoring
changes; this pass updates Studio and native PNG reviews. For the next incremental
export, rebuild Part 1 chunks 4/5 and Part 2 chunks 0/1/2/5/6/7/8 (Aula occupant,
extended courtyard/sports/departure chunks and new final chunk), retaining the Vulkan/capture settings.
The earlier full-export report remains historical evidence for those exact files.

## East exit Sportplatz POV — 38–43 seconds / 15:30–15:35

The anonymous operator walks five metres from the grade-level eastern corridor
exit across its retained paved yard, with a 1.62m eye height, small walking bob
and roll. The 78-degree lens faces the front sports ground: goals, track,
existing planted boundary and the Hundewiese beyond. The unfinished block
behind Zerbster Straße stays outside the frustum throughout the shot. Tests
check the real paving footprint, source-wall clearance and sustained goal
exposure. No terrain, fixture or building is moved to accommodate the camera.
`HalleSchoolSportsShot` retains its existing ID and five-second duration.
Clock/sun advance 15:30–15:35 with no additional bell.

## Departure — 43–49 seconds / 15:40–15:41

Tibik leaves the actual west entrance on its white, red-edged apron. The camera
backs westward, retaining the red Transit to the right, then rises gently to
reveal the forecourt and courtyard roofs. The enlarged planting bed stays outside
the frustum in every frame. The walk starts 1.7m outside the closed entrance;
there is no implied passage through closed glazing. The shared clock advances
from 15:40 to 15:41 and drives the sunlight. No departure bell is added.

The shared `PlushWalkingFrog` uses twelve alternating anchored steps over a
3.65m excerpt of the arrival path, reversed. Actual IK endpoints and fin
orientations are tested at 60fps, including seeks. Across 434 repeated stance
comparisons, the maximum planted-sole displacement is 2.67e-15m (numerical noise).
The minimum projected padded silhouette is 151px at native 1080 × 1920;
all 180 frames keep it inside the shared reaction-safe rectangle. Camera/source
triangle checks exclude the open courtyards from whole-building bounding boxes.
The camera clears the padded tree-crown envelope by at least 4.42m.

The bin formerly beside the Transit now shares the lantern's X coordinate and
stands 0.9m south/right of it. It clears the mirrored van width plus a 0.5m
parking-approach reserve. Its source annotation remains recorded separately.

## Katharinen corner — 49–52 seconds / 15:41–15:42

A three-second southeast corner cut shows the existing sixteen-pair frontage,
three electrical service doors, construction skip and two existing apron covers.
Tibik walks north along the frontage footway with his back to the camera. Six
anchored steps advance him 1.7m; 216 repeated stance comparisons measure a
maximum sole displacement of 1.01e-14m. Full fin samples stay on the apron,
above its source terrain and clear of the covers/container. The clock joins
15:41 continuously and reaches 15:42 without another bell.

`KatharinenStreet` adds the previously satellite-only Zerbster/Oebisfelder asphalt
junction, grey block sidewalk and curved kerb around the planted corner.
Retained OSM/DOP20 registration and navigated July 2022 Street View inform its
alignment; tree-hidden edges, paving modules and kerb heights remain estimates.
The new sidewalk joins the existing school sidewalk. The old western approach
now ends at the sidewalk instead of projecting into the carriageway. New lawn
cutouts and the shared tree-planting catalogue exclude the road/paving. The
observed two frontage covers are reused, with no duplicate lids.

The connected `HalleSchoolKatharinenCornerShot` inspection lasts 90 frames and
keeps its source labels. Both main part timelines hide all shot attributions.
Native authoring images are under `outputs/school-updated-export-review/`.

## Revised west garden

The marked raised bed is now approximately 10.85m wide east-west, with its south
lawn widened accordingly. Its plants use stable seeded jitter, varied ellipsoid
forms, heights and seven bloom colors. The garden approach, east-side strip and
planter route connect through one aligned pale junction pad, with old faces
clipped out beneath it to avoid coplanar overlap. Geometry regressions sample
route continuity, soil limits, flower variation and absence of duplicate faces.

## Previous exports and verification — before the performance/table-dressing revisions

The updated chunked exports are `renders/school-movie-part1.mp4` (34s, 1,020
frames) and `renders/school-movie-part2.mp4` (52s, 1,560 frames), both native
1080 × 1920 at 30fps, Vulkan, H.264 CRF18, with one continuous AAC audio mix.
Part 1 rebuilt outdoor chunks 0–2; Part 2 rebuilt 0 and 3–8. Unchanged interior
and aquarium chunks were retained. All output and QA files remain ignored.

Every decoded frame has native checksum and timestamp checks. Both films have
zero duplicate frames, zero motion-spike candidates and maximum frame-interval
error below 0.000000667 seconds. Part 2 has zero generic flicker candidates.
Part 1's 43 raw warnings comprise five moving roof-edge cases and 38 aquarium
zoom cases. Exact source-plane/camera reprojection clears those roof cases and
all 268 interior aquarium triplets with unchanged RGB thresholds. Injected
local/global flash controls still trigger. No unresolved flicker candidate remains.

Fresh, descending-order renders checked 58 native frames: starts, ends, both
sides of every shot/chunk join and the new shot midpoints. 56 are byte-identical;
the two swing frames differ only by one channel level in a few pixels, quantified
in the review report. This confirms retained chunks and fresh seeks agree within
that small GPU rounding variation.

Both audio tracks have exactly the intended 48kHz sample count, no interior
silent 10ms window, no extra end padding and no clipped peak. Correlation with an
independently assembled reference is 0.999921 for Part 1 and 0.999907 for Part 2;
maximum boundary sample-step residual is 0.001477. The sole bells remain at 16s
in Part 1 and 15s in Part 2, with no aquarium or departure bell.

342 Node tests, eight Python detector controls, lint/TypeScript, strict production
Knip, dependency boundaries, publication checks and whitespace checks pass.
`outputs/school-updated-export-review/review.md` and `review.json` contain hashes,
per-join audio measurements, native replay differences and detector limitations.
This is a numerical/frame review, not a proof against every perceptual subpixel
shimmer. Foot contacts are independently checked from actual IK/fin geometry.

Export SHA-256 values:

- Part 1: `41ba2012696a408f356cc2bddea837d2a18c0abd023ef168ec38222197f3d485`
- Part 2: `e3702435fd904312a6af7ba9dd9fa60acc119c57e94754899a0ff137aaa3a07c`

## Performance and Aula dressing revision — 26 December 2026

The classroom holds a desk glance for 0.45s and raises its gaze with quintic
easing over 1.65s. The rest retains independent yaw/pitch/roll drift. Classroom
Clawd and the caped student use 4.5-times the shared breathing amplitude; their
hand and seat contacts remain anchored. Projection tests measure maximum
breathing displacements of 1.62px and 2.82px respectively at 360×640. Expanding
cloth gently deflects the free braid ends, preserving scalp roots/link lengths;
posed hair/cloth/desk/chair triangle tests cover the stronger deformation.

After the R/S/T close-up, the aquarium camera and board target rise together
by 0.55m from 7.05 to 8.95s. The optical magnification remains constant. Unequal
angular shake frequencies continue throughout the shot; their screen-space
amplitude grows naturally with focal length, including during the rise.
The focus distance follows the real raised board target. Ghosting is omitted.

Gym and yard Clawd share frame-addressed Earth-gravity hops. Each hop accumulates
a different non-cardinal turn, including an occasional reverse; headings hold
through ground contact. The gym actor remains inside the clear court, with
floor/wall/ceiling bounds tested. The drum now clamps at a lower gold band
against the inner elbow under the upper arm. Its forearm lies along the barrel
and its hand rests relaxed. A rounded sleeve elbow and a carried-object cape
fold retain actual-mesh clearance; arm lengths, striking contacts, planted feet,
hair, skirt and arbitrary seeks remain checked.

The closest Aula table has a seeded, skewed plate, dessert bowl, ceramic cup,
fork, knife, spoon and three folded napkins. Procedural Schnitzel, rice, sauce
and a lemon slice sit on the plate; vanilla pudding has glossy cherry icing.
Every one of the six dining tables has a beige tapered thermos with a domed lid,
top lever, short spout and large D-shaped handle matching the supplied shape.
Positions and headings vary deterministically. Conservative rotated envelopes
stay on their tabletops without overlapping the meal, and the actual animated
plush hand vertices clear every item across all 240 lunch frames.

Current render/QA evidence is written to `outputs/school-revisions-review/`.
The two exports remain 34s/52s with the same IDs, shot boundaries and clock/bell
schedule. Main timelines hide attribution; inspections retain their labels.

The subsequent striking-arm revision raises the wind-up outward above the
shoulder between the same six booms. The palm returns to the unchanged drumhead
contact on each onset. Regression checks retain exact bone lengths and reach,
and the hair sweep now also checks sleeves and gloves. Only Part 2 chunks 4/5
need another rebuild for this change.

Clawd's yard and gym hops now also scatter horizontally within their existing
clear areas. The shared indexed rejection sampler produces distinct off-centre
landings and varied step lengths, with no playback RNG/history. Floor/terrain,
framing, stationary ground contacts and ballistic acceleration are checked.
Native landing-frame review is recorded separately in the current QA directory.

The native scatter review caught the first gym landing clipping the left frame
edge. The hop zone was moved farther onto the clear court, with the approved
camera/FOV unchanged. A 60fps silhouette-envelope projection now checks the full
actor against both horizontal frame edges over the entire gym shot.

## Final visual and audio refinements — 26 December 2026

The aquarium operator is 1.2 m farther north, with recalibrated lens stops that
preserve the intended fish/letter detail. The board rise retains magnification.
Following mobile review, the very fast 4–9 Hz tremor was replaced by smaller,
uneven 1.4–3.2 Hz wrist motion over the slow drift. Per-frame angular movement
is constrained to less than 0.0025 rad; magnification still enlarges its visible
effect without rapid chatter. The classroom's post-lift view sweeps deliberately
across the room. Teacher Clawd holds a yellow pointer to the actual chalkboard,
and the shared model blinks at indexed plausible intervals.

The drummer's knees now make unequal beat-linked dips. Actual joint positions
are checked at 120 Hz across all four seconds: both knees bend forward about
37–75°, with planted shoes and fixed segment lengths. A dance-only robe/hem
morph adds clearance; the full triangle collision sweep keeps its 1 mm reserve.
The larger impact wisps remain bound to the same six authored hand contacts.
The Aula lunch and balcony lights share one continuous stage-only sweep.

The high arrival crane passes through depth-aware low wisps and eight large
black crows with subdivided, bending wing meshes. The walk continues through the
cut. The nearer Katharinen departure translates the path while retaining its
heading, speed and cadence. Four courtyard sand areas and the long-jump pit use
aperiodic clipped relief; see `SCHOOL_SAND_INVENTORY.md` and `CROW.md`.

Fresh-seek comparison found that the arrival volume composer's tone-mapping
state could change the glazing cubemap. Arrival reflection capture now explicitly
uses linear HDR and restores renderer state afterward. A later long/sparse-seek
comparison also exposed stale cube-face depth when the volume composer disabled
the renderer's automatic clearing. The arrival capture now forces fresh color,
depth and stencil buffers for every cube face, restoring all four clearing flags
afterward. See the [Three.js renderer clearing contract](https://threejs.org/docs/pages/WebGLRenderer.html#autoClear).
`npm run test:school-reflections` compares native frames360/389 after30 continuous
requests and a substantially different sparse history; both PNGs must be
byte-identical. The pre-fix comparison differed by up to67 channel levels;
the clearing fix passes with identical SHA256 values. The test accepts an existing
bundle path and `--gl angle` or `--gl vulkan`. Other reflection modes retain
their defaults.

Both main films use only the supplied music. The approved short Part 1 release
and separate Part 2 section pickup are implemented as reproducible prepared
WAVs, shared by Studio and the chunk exporter. See `public/audio/SCHOOL-THEME.md`
for exact source cues, reverb parameters, rebuild command and audition caveat.
The previous direct 0:34 audio split is superseded. Legacy SFX remain muted in
main films and available in inspections. Film duration, schedule, shot IDs and
inspection credit behavior stay unchanged.

## Consolidated 85-second delivery

The preferred upload is now `HalleSchoolMovieFull`: 2550 frames, 30 fps,
1080 × 1920. It nests the existing 34 s morning and 51 s afternoon assemblies,
retaining every shot and each sequence-local camera, clock and lighting schedule.
The afternoon north entrance remains a deliberate second establishment at 34 s.
The original two compositions and their inspection views remain available.

The full film plays source music 0–85 s continuously. The sole ending fade is
83.8–85 s; there is no music fade/restart or inter-part effect at 34 s. Main
credits remain hidden and the shared safe-area guide is optional.

Duration eligibility checked 26 December 2026: [YouTube Shorts](https://support.google.com/youtube/answer/15424877?hl=en-GB)
supports vertical videos up to three minutes; [TikTok media requirements](https://developers.tiktok.com/docs/en/content-posting-api-media-requirements)
support at least three minutes for all creators; [Instagram's Reel help](https://srt.facebook.com/help/instagram/2720958398006062)
lists a maximum exceeding 86 seconds. YouTube Shorts over one minute with an
active Content ID claim are blocked; duration eligibility alone does not resolve
that separate music condition.

Render the preferred film with:

```sh
npm run render:chunks -- --composition HalleSchoolMovieFull --capture-frames --gl vulkan --concurrency 1 --output renders/school-movie-full.mp4
```

The same exporter retains six-second video chunks and encodes one continuous
soundtrack after concatenation. Subsequent edits can select `--changed` indices.
The Aula performance occupies full-film frames 1080–1439 (chunks 6–8); the
courtyard drum performance occupies 1860–1979 (chunk 10).

In both Aula shots, the caped student paces sideways on the raised deck, facing
the audience, with planted-foot IK, breathing, head tilts and briefing gestures.
The performance clock continues across the dining/balcony edit. A handheld
microphone stays in the right glove. Its axis follows the actual posed mouth;
60 Hz checks reject upward/outward pointing and verify the ray reaches the head,
with a reserve between the grille and face. Clothing/hair and leg/skirt sweeps
include the full 12 s performance. The central projector tracks the torso, casts
real shadows and raycasts the posed student to shorten its translucent shaft.
The colored cone footprints remain confined to the stage.

Clawd's classroom pointer now moves deliberately between explanation points,
holding still between them. The grip and arm follow a fixed-length rod, with
fixed limb lengths. The follow-up mobile-readability revision begins after the
head lift and spans 68 cm vertically and 78 cm across the board. A fixed-camera
regression requires over 58 pixels of tip travel at 360 px width, so camera
movement cannot disguise an almost-static pointer. The courtyard drum camera retains its opening and approaches
to 1.65 m at the end; the Aula cameras stay unchanged. The drum retains its
290 mm end diameters and 560 mm length, with straight conical halves rather
than the former curved profile. The subsequent waist revision narrows the
middle to 159.5 mm diameter. Underarm and striking contacts are rechecked.

The swing sandbox's straight round edging previously spanned an approximately
12 cm terrain dip, exposing sand below the log. Buried solid retaining timber
now follows the ground below all eight edges of the two small sandboxes. Sand
height and the source terrain remain unchanged. Ray regressions include the
formerly open seam as a positive control.

The afternoon north-facade shot at 00:34 is now **two seconds**, reduced from
three by exactly one second. All following shots retain their durations and
story-clock ranges; Part 1 stays 34 seconds, Part 2 is 51 seconds, and the full
film is 85 seconds. Its soundtrack remains continuous with the outro fade only.

## Individual color review, Dec26

All fifteen authored shots were reviewed at mobile display size and with native
stills where detail mattered. The swing alone receives a scoped sky/sand hemisphere
fill; scheduled sun direction, exposure and other scene branches are unchanged.
Measured sand, leaf and frog-face regions brighten without clipped pixels, while
sand relief and the seat/chain shadows remain visible. This is shot fill, not a
blanket grade. See swing-light-proof.json and individual-color-review-1/2.jpg in
the local school-revisions-review output directory.

Morning entrance: cool shaded plaster and darker grass remain readable against
sky; retained. Arrival: dark roof/shaded yard is consistent with the morning,
with pale paths and red van separated; retained. Door plate: neutral paper and
blue door keep readable contrast. Classroom: pale walls/paper, green board and
orange teacher remain distinct. Aquarium: intentional bright glass/refraction
and focus treatment retained rather than reducing it to match outdoor shadows.
Afternoon entrance: warmer sun and shaded facade remain coherent. Aula dining
and balcony: matching warm timber/white walls, stage colors stay confined to the
performer. Gym: green floor, wood and orange Clawd separate clearly. Swing:
corrected. Drum: white hair, gold/blue drum and burgundy clothing retain detail.
Flyby: green planting and neutral concrete distinguish from gray roofs. Sports
POV: bright paving/sky and shaded foreground remain intentional. West departure:
white joinery, red van and frog separate. Katharinen outro: shaded cream wall and
sunlit sidewalk retain visible frog silhouette; no global exposure lift applied.
These are individual visual judgments, not automatic histogram verdicts.

## Five-second outro and close dining camera, Dec26

The preferred Full composition is now87s (2610frames); Part1 remains34s and
Part2 is53s. Only the Katharinen corner grew, from3s to5s. It keeps Tibik's
0.475s stepping interval and0.7456m/s cruising speed, with unseen path continuation
so deceleration begins after the cut. Native posed sole/fixture checks span the
whole visible5s. Its camera ease spans5s; the original supplied soundtrack runs
through87s and fades over85–87s. Standalone corner inspection also lasts5s.

The dining lens now sits beside Tibik, with87–90cm clearance to the
posed head surface after the user's pull-back correction. Original angular pan directions/timing and84-degree lens are
frozen against the previous-commit fixture. The meal remains visible as the pan
clears his face; the final stage is inside the viewport and its performer remains
inside reaction margins. The closest curtain edge sits closer to the frame edge
than in the former distant view. The balcony camera is unchanged.

The chunk exporter still caches six-second H.264 chunks. New school captures
split at editorial cuts using Remotion's supported --frames ranges, with a fresh
bundled browser per pass. This avoids observed browser failures during heavy
scene replacement. The image sequence is normalized across decimal padding
changes before encoding, and an in-progress chunk loses its trusted cache marker
until its frame count and encode validate. A failed chunk cannot advertise old
cache validity beside partly replaced PNGs. Audio is still muxed continuously
after the video concat, with no audio starts at subpass or chunk boundaries.
See https://www.remotion.dev/docs/cli/render#--frames and
https://www.remotion.dev/docs/cli/render#--image-sequence-pattern .

Reproduce the frontage image overlay with npm run audit:residential-frontage.
It writes a standalone SVG with the registered official orthophoto and a numeric
report; interpretation still requires visual comparison with the native views.

# December26 final refinements

The Katharinen corner outro is five seconds, extending the consolidated film to
87seconds while Tibik continues at the existing walking speed through the cut.
The final two seconds fade the sole enabled music track. The Aula dining camera
retains the original angular pan and84° lens, with a pulled-back seated-subject
position; the actual posed head surface stays about0.87–0.90m from the lens.
Rice is cream/beige and the sauce is tomato red for separation from the white
plate and golden Schnitzel. The circular Medi mobil pavilion is now modeled;
see MEDI_MOBIL.md for its source survey and alignment evidence.

The December26 verification also encountered host Node/V8 optimizer instability:
one parallel Node24 run reported a dining-palm assertion that passed on a focused
rerun, while a Node22 control terminated inside V8's native stack-frame machinery.
`npm run test:reference` runs the same unmodified geometry checks with `--jitless`;
all388 pass. No collision tolerance or pose was changed to obtain that result.
The separate GPU reflection check uses Remotion's bundled browser and compares
actual native PNGs, rather than mocking the renderer.

The final 87-second export, rectangular western sandboxes, independent native
replay, all-frame/audio screening, cloud transport controls and isolated-clone
results are documented in [the December26 verification record](SCHOOL_MOVIE_REVIEW_2026-12-26.md).

The later northern-background pass shortens the morning hook to1.5seconds with
a sidewalk walk and unchanged entrance/stair aim. Part1 is32.5s; the prepared
full timeline is85.5s. It also completes the northern footpath/lawn strip,
retimes Clawd to four held explanation points and intensifies fish colors.
See [the latest alignment and preview record](NORTHERN_BACKGROUND.md). The87s
MP4/QA record above remains the preceding export, not a render of these changes.
