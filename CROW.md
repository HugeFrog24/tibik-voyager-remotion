# Shared flying crow

`src/characters/Crow.tsx` is an original reusable black crow model with body,
head, beak, eyes, tucked legs, tail feathers and separate articulated wing meshes.
It accepts absolute seconds, wingbeat, phase and scale. The broad silhouette is
stylized for the foreground film passes, rather than a measured species model.

`crowWingGeometry.ts` subdivides the wing interior, so shoulder flap, elbow flex
and feather-tip curl deform real vertices. Normals, bounds, depth and shadows are
updated from rest coordinates at the requested time. The wing is not a rigid
plane rotating at its shoulder. The regression checks both the mathematical bend
and the actual render-buffer positions and normals.

The arrival shot has eight differently phased passes, in opposing directions,
registered to fixed world-space crossing marks at roughly 64–130 m altitude.
They remain up there while the drone descends. They do not follow the camera or
appear as screen overlays. Camera/building and conservative bird-envelope
clearances are checked over the full ten-second shot. This is deterministic
kinematic flight choreography, not an aerodynamic simulation.

Native close-up evidence is generated as the silent
`outputs/school-revisions-review/crow-wing-study.mp4`, plus three still poses.
Main-camera previews and the final chunk captures show the same shared geometry.
No external bird assets or downloaded textures are used.
