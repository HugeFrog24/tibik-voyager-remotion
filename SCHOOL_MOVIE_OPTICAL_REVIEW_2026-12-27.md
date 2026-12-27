# School movie optical-mode review — 27 December 2026

The accepted UHD delivery is
[school-movie-full-4k-optics.mp4](renders/school-movie-full-4k-optics.mp4):
**2160 × 3840, 30 fps, 85.5 seconds, 2565 frames**, H.264 with stereo AAC.
The drawing buffer is native UHD. SHA-256:
`e3f52ecd306a2b4296e652487f7b2cba1414913fded83083f42aed840f5eee61`.
Runtime source is commit `1ecdf74`; the native 1080 × 1920 refresh is in progress.

## Optical and animation corrections

The architectural optical mode retains exact source/world/instance transforms,
uses two-sided depth for existing opaque stationary casters, and applies
depth-ordered Fresnel/Beer–Lambert direct-sun transmission. Local HDR captures keep
opaque mirrors and metal, with sky-based capture materials avoiding feedback
from the previous local probe. Inline React material updates retain composed
receiver hooks. Vehicle glazing keeps the separately checked fleet policy.

The first production attempt exceeded the pilot's eight-interface capacity at
a few aquarium-frustum pixels. The guard rejected that capture. Sixteen layers
now cover all 270 aquarium frames; a seventeen-pane control still triggers
rejection. The [capacity proof](reports/architectural-capacity-2026-12-27.json)
also checks supported nine-pane energy and fresh/prior sunlight history.

Three initial new-mode chunks were retained after 18 native compatibility
captures matched exactly and their original eight-layer audits had no overflow.
The other 12 chunks were captured with the expanded capacity. The preceding
standard-mode cache was preserved separately.

Clawd uses one shared landing/hold/wind-up compression and an airborne stretch.
Flight lasts 0.58 s at 9.81 m/s². Actual-mesh tests include the 1.35/1.65 scene scales,
ground contact, clearance and 20 rendered size/pose comparisons. All 12 in-shot
apexes retain 3.53–5.16 px of floor clearance at 180 px preview width. Actual
[gym](outputs/school-optics-export-review/4k/gym-mobile-motion/clawd-gym-mobile.mp4)
and [yard](outputs/school-optics-export-review/4k/yard-mobile-motion/clawd-yard-mobile.mp4)
previews were reviewed against their floor and shadow.

## Native and encoded UHD evidence

- The full regression run has 424 passing tests, zero failures or skips. Eight
  Python quality/evidence tests, lint and publication checks also pass.
- 111/111 independently sought native frames match production pixels exactly.
  Maximum channel difference: 0.
- 30/30 continuous native reflection frames match production. Endpoints also
  match after a different preceding frame history.
- 99 actual runtime observations have finite positions, valid indices and native
  2160 × 3840 buffers. The maximum scene has 11,204,344 vertices, 14,554,590 indices and
  240,355 instances. Separate canvases are covered by image replay.
- All 2565 production PNG headers have the requested dimensions, exactly one image
  per global frame and no stale unverified captures. All 130 frozen JS/WASM files
  match the production bundle.
- All 2565 encoded frames were decoded and timestamped. No exact duplicates or
  motion-spike candidates; maximum PTS error is below 0.7 microseconds.
- All 46 raw flicker triplets were individually reviewed. Six are actual crow
  occlusions; 39 are camera-driven roof/desk/tank-region edge or parallax residuals;
  one is the authored drum-impact puff. Exact geometry reprojection and posed
  crow/impact masks support these findings; three inserted-flash controls remain
  detected. No unexplained candidate remains.
- All 270 native aquarium frames have encoded focus measurements, with 103 eligible
  rectified label patches. Source focus/lens states were recomputed and match
  all 270 cached states exactly. The later label-sharpness variation accompanies
  operator rise/reframing, with unchanged focus/range/lens hold, and does not
  produce an unexplained focus jump in the inspected progression.
- Departure-tail and Katharinen start/end previews retain changing strides and
  translation through their cuts. The fresh contact/velocity regressions pass.
- The independent soundtrack reference has 0.999486 correlation and 29.88 dB SNR
  over 4,104,000 stereo samples. Peak 0.603; no unexpected 10 ms silent windows.
  The mix is theme-only, with all retained bells/drum/ambience disabled and a 2 s
  final fade. Audio checking is programmatic.

The [native van still](outputs/school-optics-export-review/4k/fixed-van-native.png)
has a continuous inspected shadow without the previously reported untinted strip.
Fresh fleet tests cover all 38 placed vehicles: 33,524 oblique rim probes on the
37 shared vehicles have zero misses and 33,524 detected removed-rim controls;
the bespoke Transit's opposite-wall test blocks all nine reproduced failure rays.
The actual emitted-road test has zero lawn overlaps at 11,670 sampled points;
the original-lawn control exposes 4,300 overlaps. Imagery registration and source
terrain remain unchanged.

## Scope and reproducibility

The 15-shot overview, all eight candidate-triplet sheets, native crops, focus
progression and mobile motion previews were judged individually. This combines
native pixel replay with a 270 × 480 encoded temporal screen; it does not certify
every possible subpixel shimmer. The optical mode is rasterized direct sunlight
and local reflections, with no full path tracing, indirect GI or caustics. The
imagery-derived alignment is not a ground survey or a complete outer 500 m model.

The [Remotion flicker guidance](https://www.remotion.dev/docs/flickering) and
[ThreeCanvas guidance](https://www.remotion.dev/docs/three-canvas) support
frame-derived animation and independent-history checks.
[Three.js shadows](https://threejs.org/manual/pages/shadows.html),
[OpenGL transparency handling](https://wikis.khronos.org/opengl/Transparency_Sorting)
and [NVIDIA depth peeling](https://developer.download.nvidia.com/assets/gamedev/docs/order_independent_transparency.pdf)
inform the ordered transmission and opaque-depth policy.

```powershell
npm run render:chunks -- --composition HalleSchoolMovieFull --width 2160 --height 3840 --gl angle --concurrency 1 --capture-frames --architectural-optics --changed none --output renders/school-movie-full-4k-optics.mp4
```

For a changed shot, pass its affected six-second chunk indices with `--changed`.
The `none` form above resumes the frozen, verified cache.

The native 1080p delivery and its independent QA will be added when complete.
