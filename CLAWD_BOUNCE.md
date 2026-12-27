# Clawd jump deformation

Both jumping appearances—the Turnhalle and the courtyard drum background—use the
shared beat-derived `clawdBounce` deformation. The seated classroom teacher keeps
the existing breathing, blinking, pointer and contact pose.

Landing, the grounded pause and the next wind-up share one continuous compressed
shape: 78% height, with reciprocal-square-root horizontal compensation. Flight
lengthens to 120% height. Quintic transitions have no extra ground squeeze or
secondary jitter. Torso-centre compensation retains the existing ballistic path,
takeoff beats, scattered destinations and turns. Flight now lasts 0.58 seconds
(9.81 m/s² ballistic launch), giving adequate clearance at the actual 1.35/1.65
scene scales after stretching. Shorter custom airtimes reduce the
available stretch. This is stylized deformation, not a muscle/soft-body solver.

The torso, eyes and arms transform together. Leg vertices taper toward fixed
grounded soles, rather than sliding the whole footprint outward. Every vertex
is evaluated from rest; the same geometry casts the shadow. A 240 Hz sweep over
all four seconds of actual yard terrain retains at least 4 mm DGM clearance,
including the 3 mm paving surface. Flat-floor contacts, continuity, volume
compensation, arbitrary seeks and 9.81 m/s² torso-centre motion are also tested.

Run the actual rendered mobile check with:

```powershell
npm run test:clawd-mobile
```

It uses the original gym/drum camera transforms, poses and safe-frame offsets,
rendering the shared model at 360×640 against an isolated silhouette background.
The same-frame undeformed control removes camera motion and turning as causes of
the measurement. It repeats after reduction to 180×320. Pillow is required for
the PNG measurements. No extra music or external model is involved.

At 360 px width, ground poses must widen by at least 3 px and shorten by 5 px;
air poses must lengthen by 5 px and increase height/width ratio by at least 20%.
At least one airborne angle must also narrow by 3 px. The 180 px thresholds are
1 px widening/narrowing and 2 px height change. Side-on frames are checked using
height and aspect ratio, since width alone is a poor measure at an edge-on yaw.

All 20 size/pose checks pass. Four additional actual-mesh airborne checks
require at least a 6 px sole-to-ground gap at 360 px width (3 px at 180 px).
The full-scale gym floor regression prevents the earlier scale-dependent dip. The smaller drum-background appearance widens by
2–3 px and shortens by 2–4 px at 180 px width; the airborne poses lengthen by 3 px.
The measured [report](reports/clawd-bounce-mobile-2026-12-27.json) includes source
hashes. Actual full-scene gym/drum frames were reviewed separately for background
contrast and placement; the isolated silhouette test does not certify occlusion
or contrast against arbitrary scenery.

The animation is included in the validated
[optical-mode UHD export](renders/school-movie-full-4k-optics.mp4).
The separately rendered [native 1080p delivery](renders/school-movie-full.mp4)
also passed review. Both canonical movie names now contain the validated optical
mode and revised jumps; the preceding deliveries remain archived.

The scale-aware correction increases flight to 0.58 s. Actual deformed sole
vertices at the tested airborne poses clear the projected floor by 7.25–8.99 px
at 360 px width, or 3.63–4.50 px at 180 px width. The earlier torso-only size
check did not catch the scaled gym foot dip; the new floor/air-gap checks do.

Every in-shot apex is also covered by a production-camera regression in
`tests/clawdBounce.test.ts`: all six gym and six yard jumps must retain at least
3 px of projected sole clearance at 180 px width. The measured range is
3.53–5.16 px (7.07–10.33 px at 360 px width). These are deformed-foot measurements
at the actual scene scales. The [all-apex report](reports/clawd-apex-clearance-2026-12-27.json)
records every case and its source hashes. The full-scene
[gym](outputs/school-optics-export-review/4k/gym-mobile-motion/clawd-gym-mobile.mp4)
and [yard](outputs/school-optics-export-review/4k/yard-mobile-motion/clawd-yard-mobile.mp4)
previews show the compression, airborne stretch, separate shadow and landing.

All twelve actual encoded apex frames were also inspected in the
[mobile contact sheet](outputs/school-optics-export-review/4k/all-hop-apex-mobile/all-apex-full.jpg).
Each shows floor/paving separation. During the final courtyard apex, Clawd is
partly cropped at the right edge as the foreground drummer fills more of the
frame; the visible feet still clear the paving. Centre-in-frame projection alone
is not treated as proof that the entire character remains visible.
