# Clawd · shared character

The requested classroom guest is an original 3D interpretation of the coral
pixel mascot in the user's reference: broad rectangular body, two black square
eyes on the front, two side arms and four distinct short legs. Research included
[Anthropic's making-of page](https://www.anthropic.com/features/making-of-claude-code)
and the [Clawd reference overview](https://atlas.mascotti.studio/m/clawd/).
The supplied image determines this version's silhouette; different terminal and
web variants exist. Depth, scale and seated articulation are scene design
choices, not measurements of an official 3D asset. No third-party mesh, code or
image texture was imported. Clawd is Anthropic's character.

`src/characters/Clawd.tsx` is independent of the school and camera. It accepts
`pose="standing" | "seated"`, `timeSeconds` and uniform `scale`. Units are metres;
the face points along local +Z. Standing origin is the floor; seated origin is
the seat surface. Both poses use the same torso, eyes and four-leg layout.
`ClawdRig` exposes the seated pose and camera orbit in Studio for future reuse.

The torso breathes over a 3.8-second cycle. Its subdivided box vertices bulge
across width/depth and lift by at most 3mm, while its base stays anchored.
Every frame starts from immutable rest vertices and recomputes normals, rather
than accumulating a simulation. The eyes follow the same deformation. Arms and
legs retain their contact positions throughout the cycle.

In the classroom, P3 is the middle desk just left of Tibik's sightline from P5.
The farther-left P4 would be outside the portrait frame. P3's table stays in its
existing position and yaw; only its occupied chair is pulled back 18cm to clear
the tabletop. Four bent thighs rest on the shared chair and the feet hang above
the floor. Both arms rest directly on the desktop, facing the chalkboard; the
eyes face away from Tibik. The stationery packer reserves the full forearm/palm
zones and keeps one pencil case. All other desks/chairs keep their coordinates.
The same instance appears in full-school and standalone classroom views.

Open [the classroom close inspection](http://localhost:3000/HalleClassroomClawd),
[Tibik's POV](http://localhost:3000/HalleSchoolClassroomPOVShot), or the
[reusable rig](http://localhost:3000/ClawdRig).

Verification is saved locally under `outputs/clawd-review/`: native front/back,
breathing, seated, classroom and POV PNGs; standalone/main midpoint and replay
hashes match. Five new tests check torso deformation and seek determinism,
seated/desktop contact, stationery clearance and safe framing with the eyes
facing away across all 270 POV frames. All 286 repository tests, lint/types,
strict Knip, dependency and publication checks pass. No MP4 export was requested
for this addition; the existing saved movie remains the earlier version.
