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

The current drum performance uses continuous beat-phase head rocking rather than
brief isolated nods. A hugging support pose turns the glove inward at the waist,
with the elbow and wrist spanning more than 31 degrees around the barrel axis.
Both IK targets and bend hints follow the carried instrument. Regression checks
cover all output poses for sleeve/body/barrel clearance, exact palm attachment,
planted feet and striking contacts; the separate skirt triangle sweep includes
intermediate poses between output frames. Hair and collar checks retain their
existing separation reserve. The default classroom poses are unchanged.
