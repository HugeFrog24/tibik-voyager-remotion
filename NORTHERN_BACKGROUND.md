# Northern background completion and opening refinements

The previously exposed strip near local X158/Z−120 now has authored ground:
the gray north–south footpath and western branch, a separate variable-width
worn-soil shortcut, its narrow parking-edge connection, and the surrounding
lawn. These use the retained source terrain triangles at a 3 mm offset. Original
scene/raster assets and the 136 northern tree roots are retained. The worn route
is soil; it has not been turned into an additional concrete driveway.

The bounded pass covers X136…166 and Z−153…−109.4, plus the two short street
connections. It does not claim complete reconstruction of the wider northern
neighborhood or adjacent parking occupancy.

## Sources and alignment evidence

The retained official DOP20 is 2500×2500 pixels over the 500 m scene in EPSG:25832:
`X=E−centerE`, `Z=centerN−N`, `u=(X+250)*5`, `v=(Z+250)*5`.
The source centre remains E702594.1464445918 / N5706587.107194726.
OSM30736845 and 1092891007 identify the formal path and western branch; clear
orthophoto edges refine the northern axis and its approximately 1.9 m width.
The canopy-hidden southern continuation returns to the retained street join.

Live July2022 Street View was inspected at
[the eastern approach](https://www.google.com/maps/@?api=1&map_action=pano&pano=awEDZlK8_ZkxG7RiZDUIRA&heading=0)
and [the western approach](https://www.google.com/maps/@?api=1&map_action=pano&pano=CaBijsUINDmDcBHf5QI2oQ&heading=56).
They corroborate block paving, grass beside the slab and dense intervening
planting. Trees obscure much of the interior route. The initial May2023
contributed sphere was context only, not a measured camera station. No Google
pixels or unreadable private/sign text are embedded in the model.

Run `node scripts/audit-north-background.mjs`. It produces the
side-by-side source/model overlay at `outputs/northern-strip-audit/alignment.svg`
and numerical `proof.json`. Four separate clear image cross-sections supply
eight intensity-detected edges. Their maximum lateral discrepancy is **0.082 m**.
A deliberate one-metre eastward displacement fails the same test. The tolerance
is **±0.45 m**, reflecting image interpretation; the subpixel residual is not a
claim of survey accuracy. Hidden southern edges, the worn shortcut width and
individual slab dimensions remain estimates.

The regression suite samples more than 12,000 points for continuous single-owner
coverage, checks source-roof cutouts and actual terrain contact, and tests the
central tree gate against the new paving. A retained canopy centre now occupies
worn soil rather than lawn; it remains permitted soil, without relocating the
tree or allowing trees on concrete. Native map/oblique and opening-drone frames
were visually reviewed. The latest opening samples are full-timeline frames
45, 60, 75 and 105. The field still leaves view as the drone descends.

## Concurrent film refinements

The morning hook now lasts **1.5 seconds / 45 frames**. The camera walks 1.8 m
along the actual sidewalk at pedestrian eye height, aiming at the exact same
entrance/stair location throughout. The previous source morning hook was three
seconds; the separate two-second afternoon establishment is retained. Part 1 is
now 32.5 seconds, Part 2 remains 53, and the consolidated timeline is **85.5 seconds**.
Story-clock starts and all later shot durations are retained. Physical animation
phase is separate from editorial cut positions, so this trim does not change the
approved fish motion, focus pull or wind phase. The legacy Part 1 theme edit is
32.5 seconds and retains its source phrase end/reverb release; the consolidated
film still uses the continuous original theme and its final two-second fade.

Clawd now holds **four distinct explanation points**, removing the repeated
return to the high point. Holds span 0–1.9, 2.9–4.15, 5.2–6.8 and 7.8–9 seconds;
the connecting C2 moves remain coordinated with the rigid pointer and grip.
Existing arm, body/desk clearance, stationary-hold and mobile-visibility tests
remain active. Rendered views of all four holds were reviewed.

Fish use deeper orange, blue and gold scale colors and lower fish-only
environment-reflection strength. They retain lit materials; glass, water,
lighting, camera and swim geometry are unchanged. Matched local frame 102 crops
show increased sampled body saturation: orange about 28%, gold 25%, blue substantially
more. The before/after comparison uses prior ANGLE and current Vulkan native
stills, so it corroborates the visual change rather than asserting cross-backend
pixel identity. See `fish-before-after.jpg` and `fish-color-proof.json` locally.

All **392 regression tests** pass in the documented Node 24.12 reference mode;
types/lint, strict unused-code and dependency-boundary checks pass. Both new
inspection compositions use literal, source-saveable defaults; all 210 earlier
default-prop hashes are retained. The new opening has a rendered 1.5-second preview
at `outputs/northern-strip-audit/north-hook-1.5s.mp4`. The existing 87-second full
MP4 and its earlier QA record are historical. The 85.5-second assembly has now
been rendered and checked; see [the current verification](SCHOOL_MOVIE_REVIEW_85P5_2026-12-26.md).
