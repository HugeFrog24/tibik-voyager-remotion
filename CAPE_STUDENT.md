# Caped student · reusable hairless rig

This original procedural model interprets the user's supplied turnaround:
dark bare oval head, pale collar, orange open cape, gold edge and tassels,
burgundy robe, pale lower hem and trousers, dark mittens and shoes, and five
pale diamonds down the cape's back. No external mesh, texture or character asset
was imported. It is an inspired interpretation rather than an exact game asset.
Hair and facial details are deferred; the head currently remains smooth and bare.

`src/characters/CapeStudent.tsx` wraps a real eighteen-bone Three.js skeleton and
skinned mesh. The pelvis, spine, chest, neck/head, shoulders, elbows, wrists,
hips, knees and ankles can be posed independently. `hairAnchor` is an empty child
of the head at its crown, ready for the later hair pass. Units are metres;
local +Z faces forward. Standing origin is the floor. Seated pose follows the
`seatHeight` prop in that same floor-relative coordinate system.

The public component accepts `seated`, `timeSeconds`, `wave`, `scale` and
`seatHeight`. The exported factory/pose functions expose the skeleton for future
animations. `CapeStudentRig` provides orbit, seated and wave controls. Pose
updates overwrite every bone transform, cloth morph and bounding volume from
rest data, using movie seconds. Torso breathing and small head motion use no
browser clock or accumulated simulation. The sitting morph folds the lower robe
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

Open [the classroom inspection](http://localhost:3000/HalleClassroomCapeStudent),
[the reusable rig](http://localhost:3000/CapeStudentRig), or
[Tibik's existing POV](http://localhost:3000/HalleSchoolClassroomPOVShot).
The model also appears in the shared full-school classroom.

Local verification is under `outputs/cape-student-review/`: native front/back,
seated/wave, classroom and POV PNGs, with standalone/main and discontinuous-seek
hash comparisons. Tests validate normalized skinning, independent articulation,
an empty hair anchor, actual posed triangles against desk/chair solids at
breathing extremes, stationary tabletop contacts, deterministic posing/bounds,
and stationery clearance. All 292 tests, lint/types, strict Knip, dependency and
publication checks pass. Shot timings and existing composition IDs/defaults
remain intact. Both main films keep credits hidden while inspections keep their
labels. This pass creates no replacement MP4.
