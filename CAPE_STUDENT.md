# Caped student · reusable braided rig

This original procedural model interprets the user's supplied turnaround:
dark stylized face, pale collar, orange open cape, gold edge and tassels,
burgundy robe, pale lower hem and trousers, dark mittens and shoes, and five
pale diamonds down the cape's back. No external mesh, texture or character asset
was imported. It is an inspired interpretation rather than an exact game asset.
The two later hair references supply the white bob, pointed fringe, swept crown
tuft and twin plaits with cyan ties and flared white ends. The plaits were then
lengthened about 15% with their scalp roots fixed. Facial details remain deferred.

`src/characters/CapeStudent.tsx` wraps a real eighteen-bone Three.js skeleton and
skinned mesh. The pelvis, spine, chest, neck/head, shoulders, elbows, wrists,
hips, knees and ankles can be posed independently. `hairAnchor` holds the bob,
fringe and tuft directly under the head. Fourteen additional braid joints keep
the plaits attached while their free ends settle back over the shoulders, with
bounded secondary sway and preserved link lengths. Units are metres;
local +Z faces forward. Standing origin is the floor. Seated pose follows the
`seatHeight` prop in that same floor-relative coordinate system.

The public component accepts `seated`, `timeSeconds`, `wave`, `scale`,
`seatHeight` and `headYaw`. The exported factory/pose functions expose the skeleton for future
animations. `CapeStudentRig` provides orbit, seated and wave controls. Pose
updates overwrite every bone transform, cloth morph and bounding volume from
rest data, using movie seconds. A shared 4.2-second breathing cycle expands the
torso and gently lifts/expands the cape, its trim and ornaments. The hands stay
planted. Hair motion, breathing and head motion use no browser clock or
accumulated simulation. The cape now drops 0.44m from its collar, about 31% longer
than its first version. The sitting morph folds the lower robe
onto the lap and draws the cape's back clear of the chair; the standing pose
retains its fuller silhouette and pale underskirt.

This follows the documented [Three.js skinning requirements and animated bounds](https://threejs.org/docs/pages/SkinnedMesh.html),
[bone hierarchy](https://threejs.org/docs/pages/Skeleton.html), and
[Remotion's frame-driven ThreeCanvas integration](https://www.remotion.dev/docs/three).

In the classroom it sits at P1, the front desk of the north/right pupil row when
facing the west chalkboard. Its chair is pulled back 25cm and placed 22cm toward
the desk's inner side, with the table and task lamp retained. Both palms rest on
the desktop, knees bend over the chair front and shoes hang above the floor.
The cape and skirt clear the backrest and desk shelf. The stationery packer
reserves both hand/forearm zones and retains one pupil pencil case.
The classroom heading is calculated from this chair toward the teacher's desk:
about 44.4 degrees, with the original small head motion retained. Hair roots
follow that turn; the braid ends drape toward the shoulders instead of rotating
through the cape or chair back.

Open [the classroom inspection](http://localhost:3000/HalleClassroomCapeStudent),
[the reusable rig](http://localhost:3000/CapeStudentRig), or
[Tibik's existing POV](http://localhost:3000/HalleSchoolClassroomPOVShot).
The model also appears in the shared full-school classroom.

The initial rig verification is under `outputs/cape-student-review/`: native front/back,
seated/wave, classroom and POV PNGs, with standalone/main and discontinuous-seek
hash comparisons. Tests validate normalized skinning, independent articulation,
head attachment, actual posed triangles against desk/chair solids at
breathing extremes, stationary tabletop contacts, deterministic posing/bounds,
and stationery clearance. The hair/longer-cape review is under
`outputs/cape-student-hair-review/`. A spatial triangle sweep checks every one of
the 270 seated POV frames, plus 85 standing/wave poses, against the actual collar
and cape triangles with a conservative 1mm separation reserve and the chair
back. Head attachment, braid length, seek determinism and breathing deformation
also have regression checks. Native main/standalone and repeated-seek midpoint
PNGs match byte for byte. All 295 tests, lint/types, strict Knip, dependency and
publication checks pass. Shot timings and existing composition IDs/defaults
remain intact. Both main films keep credits hidden while inspections keep their
labels. This pass creates no replacement MP4.

The courtyard hand-drum variant adds optional explicit palm targets/orientations
and beat-driven hip/head accents. It uses arm IK plus planted-foot leg IK while
the instrument follows the upper body. Classroom and standing defaults retain
their original poses. The standing white underskirt is tucked into the burgundy
hem with overlap; it no longer has the former 2 cm gap. The drum is a separate
reusable blue/gold hourglass model, with the original end diameters preserved.

The current drum performance clamps a lower barrel band under the upper arm
against the inner elbow. The forearm runs along the barrel; the lightly flexed
hand rests farther along it. Explicit elbow targets preserve the 0.20m upper arm
and 0.19m forearm. The rounded sleeve joint and a third carried-object cape morph
keep the barrel clear of cloth. The default classroom pose does not use this fold.
Actual mesh/skin contacts, arm lengths, striking contacts, planted feet, hair and
skirt clearance remain regression checked over the full performance.

The reusable component also accepts `breathStrength` (default 1). In the classroom
it is 4.5 so breathing reads at mobile size. Free braid ends respond to expanding
cloth while scalp attachment and link lengths stay fixed. The full posed
hair/cloth collision sweep includes this stronger seated breathing.

The striking arm now opens outward and above shoulder height between impacts.
Its larger wind-up retains the same authored hit times and padded drumhead
contacts. The continuous hand path, actual reach and hair/sleeve/glove clearance
remain checked; the underarm support pose does not change.

The latest strike refinement concentrates each half-stroke into a sharp smooth
jolt. The authored impacts, 55 ms drumhead contact holds, midpoint apexes, dance
accents and inter-beat timings remain unchanged. Faint translucent impact wisps
are emitted only after these same contacts, at the actual carried drumhead pose;
they expand and drift independently for 0.42 s. Their larger soft volumes and
stronger opacity are chosen for readability in a 360 × 640 mobile export. They
add no new audio events.

The drummer also makes unequal, deterministically varied knee dips around the
beats. Planted-foot IK keeps both shoes fixed while the hips drop; a forward
knee pole prevents selection of the backward solution. At 120 Hz across the
entire performance, actual joint flexion ranges from about 37° to 75°, with
fixed 25/23 cm leg segments and no hyperextension. A dance-only fourth morph
gives the robe and inset white hem forward/side ease around the bent knees.
The existing full triangle sweep still checks leg/skirt separation with a 1 mm
reserve. Seated and ordinary standing poses do not use this morph.

Both Aula film shots share one 12-second stage briefing performance, with the
balcony continuing at an eight-second animation offset. The speaker makes small
sideways passes while facing the audience. Indexed world-space shoe anchors,
swing lifts and fixed-length leg IK retain stance contacts; the robe's forward
ease is enabled for walking. Head nods/turns, breathing and a free-hand gesture
accompany the pacing. Ordinary/classroom defaults retain their existing poses.

The right glove holds a black wireless microphone with a metal grille. Its
shaft aims from the grip toward the head rig's actual posed mouth. Across 721
samples, direction/raycast checks reject vertical or audience-facing pointing,
verify that the ray reaches the head material, and reserve clearance between
the grille and face. The microphone stays attached to the glove. Full stage
hair/cloth and leg/skirt triangle sweeps remain in the regression suite. The
shared component exposes its skinned mesh reference for the stage beams' actual
posed-mesh occlusion raycasts; colored spotlights supply physical lighting and
cast shadows. Other compositions do not mount this stage performance.

The courtyard close approach is confined to the yard drum shot. Its original
opening is retained; the final camera reaches 1.65 m from the student. The
hourglass barrel consists of straight conical halves meeting at the narrow
middle ring, with unchanged 290 mm end diameters and 560 mm length. The latest
yard revision narrows the waist to 159.5 mm diameter. Arm/barrel/hand contacts
are checked against this updated profile.
