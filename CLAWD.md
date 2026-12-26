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
`pose="standing" | "seated"`, `timeSeconds`, uniform `scale`, and optional
`armRestHeight` for adapting the seated hand plane to another chair. Units are metres;
the face points along local +Z. Standing origin is the floor; seated origin is
the seat surface. Both poses use the same torso, eyes and four-leg layout.
`ClawdRig` exposes the seated pose and camera orbit in Studio for future reuse.

The torso breathes over a 3.8-second cycle. Its subdivided box vertices bulge
across width/depth and lift by at most 3mm, while its base stays anchored.
Every frame starts from immutable rest vertices and recomputes normals, rather
than accumulating a simulation. The eyes follow the same deformation. Arms and
legs retain their contact positions throughout the cycle.

Clawd now occupies the teacher's swivel chair at T1, facing the class, so both
square eyes are recognizable from Tibik's POV. The pupil chair at P3 returns to
its earlier position. T1's table retains its coordinates and yaw; its chair is
pulled back 20cm to clear the body. The seated base follows the office cushion's
0.474m upper bevel rather than the pupil chair's height. Four bent thighs rest on
the cushion; feet remain above the floor. The adjusted arm-rest height keeps both
hands on the unchanged desktop. Reserved contact zones preserve the blue
Klassenbuch and writing tools; no teacher pencil case is added. The same instance
appears in full-school and standalone classroom views.

Open [the classroom close inspection](http://localhost:3000/HalleClassroomClawd),
[Tibik's POV](http://localhost:3000/HalleSchoolClassroomPOVShot), or the
[reusable rig](http://localhost:3000/ClawdRig).

The original construction review is under `outputs/clawd-review/`; the teacher
placement is under `outputs/cape-student-review/`. Native standalone/main midpoint
and replay hashes match. Tests check deformation/seek determinism, office-seat
and tabletop contact, stationery clearance, eye separation and face-on framing
across all 270 POV frames. All 292 repository tests, lint/types, strict Knip,
dependency and publication checks pass. No MP4 export was requested for this
addition; saved movie files retain their earlier content.

The courtyard drum shot uses the standing model farther back on the right,
scaled to 1.35. Fixed beat events launch 0.46-second ballistic hops, with one
quarter-turn per hop and no rotation during planted intervals. Terrain contact
is fitted to the rotated footprint; classroom seating is unchanged.
