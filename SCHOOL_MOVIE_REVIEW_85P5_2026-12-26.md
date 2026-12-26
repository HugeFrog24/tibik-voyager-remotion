# School movie verification — 85.5-second export

The current full movie is `renders/school-movie-full.mp4`: **85.5 seconds,
1080 × 1920, 30 fps, 2565 frames**, H.264 with AAC audio. Its adjacent JSON
records the fifteen six-second chunks, editorial subpasses and final audio mix.
It was rendered with Remotion's bundled browser, ANGLE and one capture worker.

Movie SHA-256:
`afcb44adad05dac957fe0db96b4e02cb293df69bd6919fb01b750c237e49c4b9`.
The four refinements come from `37b7656`; the matching gym backing is `61c2934`.
Local evidence is under `outputs/school-export-85p5/`, summarized in
`review85p5.json`. Generated media and private references remain untracked.

## Included revisions

- The northern background path, worn-soil shortcut and lawn strip are modeled.
  The independent orthophoto edge audit reproduced its maximum 0.0821 m error
  at eight clear edge samples; the one-metre-shift control fails. Hidden edges
  remain interpreted, within the documented ±0.45 m image tolerance.
- The morning hook is 1.5 seconds, with sidewalk parallax and the existing
  entrance/stair aim. Part 1 is 32.5 seconds; Part 2 remains 53 seconds.
- Clawd uses four distinct held explanation points. Encoded frames 485, 540,
  615 and 687 show the four poses in `four-pointer-holds.jpg`.
- Fish colors are stronger. Matching local frame 102 from the old/new ANGLE
  exports shows sampled body saturation increases of about 23% for orange,
  29% for red-orange and 354% for blue. These are interpreted interior body
  samples, not a calibration of every surface. See `fish-encoded-proof.json`.
- The missing wall backing behind the west gym ladder is closed with solid
  plaster using the same color as the upper wall. Three matching pan views in
  `wall-before-after.jpg` show the removed blue-gray opening.

## Frames, motion and flicker

Every exported frame was checked for timestamps and native decoded hashes.
There are **zero duplicate frames**, **zero motion-spike candidates** and a
maximum frame-interval error of 0.000000667 seconds.

Motion-compensated RGB screening at 270 × 480 flagged 28 triplets. All were
reviewed visually and against production geometry: seven animated crow
occlusions, ten roof/camera reprojection events, two desk/camera events and
nine aquarium/camera events. Exact plane reprojection resolves the latter
twenty-one with unchanged residual thresholds. Three injected plane-flash
controls are detected. No candidate remains unexplained. The authored drum
impact does not exceed the flash threshold in this encode; it is not silently
counted as a flagged candidate.

Independent 1080 × 1920 replays cover **91 frames**, including every shot/chunk
boundary and selected motion/focus extremes. **90 match exactly.** Frame 92
differs at only three crow/edge pixels, with maximum channel difference 6 and
maximum frame mean difference 0.000004501 on the 0–255 scale. Its enlarged
cached/fresh/difference crop was reviewed (`native-minor-92.png`).

The reflection-history regression also passes: frames 315 and 344 have identical
native PNG hashes after continuous requests 315–344 and sparse requests
45/75/195/314/315/344. Evidence: `reflection-proof/proof.json`.

## Aquarium focus

All 270 production focus/lens states are continuous. Maximum focus-distance
step is 0.039666 m per frame; maximum logarithmic lens step is 0.036688. The
rendered fish hold, focus pull, board hold and late rise were inspected in
`aquarium-focus-contact.jpg`, alongside the flagged adjacent-frame crops.
Native aquarium replays match the cached frames exactly.

The same printed S label was measured in every native encoded aquarium frame;
103 patches meet visibility/size requirements. Its geometry-rectified sharpness
curve shows the progressive board focus transition. Later variation was checked
against handheld motion, sampling and the rise, rather than accepted from a
single sharpness score. No unexplained focus jump was found.

## Audio and demonstrated chunk reuse

The sole enabled final track is the supplied `audio/school-theme.mp3`, continuous
from source 0–85.5 seconds at gain 0.5. It fades over 83.5–85.5 seconds. Former
ambience, bells and drum effects remain in the project, muted.

The AAC decode has **4,104,000 stereo sample frames at 48 kHz**, peak 0.602919,
source correlation 0.999486 and reference SNR 29.88 dB. There are **zero
unexpected silent 10-ms windows**. Across every editorial cut and chunk joint,
the maximum sample-step residual against an independently decoded source mix is
0.006196, below the 0.03 limit. Evidence: `full-quality.json`.

The late wall correction refreshed only chunks **7 and 8** (42–54 seconds).
The other **13 chunk SHA-256 hashes** and **2205 decoded frame hashes** outside
those chunks are unchanged. Re-encoding changes 252 frames within the refreshed
chunks, including neighboring codec frames. See `chunk-reuse-proof.json` and
the retained pre-wall baseline. All fifteen chunks had already been rebuilt
across the initial render/resume for the four earlier updates.

## Capture notes and limits

Some browser startup/transport failures required fresh processes. One pass
stopped at frame 2057 with `glass.forEach is not a function`; the incomplete
chunk was invalidated. An isolated capture and a new continuous capture through
the entire failed range succeeded without changing reflection code, and their
frame 2057 PNGs match exactly (`frame2057-proof.json`). This verifies the accepted
output; it does not claim a general repair of that intermittent runtime failure.

The gym's four existing geometry/evidence checks pass, as do lint and TypeScript
checks. The frame/geometry review provides evidence against broad flicker,
timing stalls, focus discontinuities and audio gaps. It cannot certify absence
of every subpixel shimmer or determine subjective handheld taste. No diagnostic
threshold was relaxed to obtain these results.
