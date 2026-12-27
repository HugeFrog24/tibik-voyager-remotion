# School movie — native portrait UHD review, 27 December 2026

This historical pre-optics review refers to the preserved
[school-movie-full-4k.mp4](renders/archive/pre-optics-2026-12-27/school-movie-full-4k.mp4).
The newer canonical delivery is documented in
[the optical-mode review](SCHOOL_MOVIE_OPTICAL_REVIEW_2026-12-27.md).
The archived movie is:
**2160 × 3840, 30 fps, 85.5 seconds, 2565 frames**, H.264 with stereo AAC.
The WebGL drawing buffer is native UHD; this is not an enlarged 1080p encode.

SHA-256: `5770878ead0e2d6ca7b020c29b4acc58a43c8720b8a0b9266b09d874bd29afe7`.
Runtime source commit: `4aaa2198d1dff335099a790f0ca3733a89f6f859`. All 127 frozen JS/WASM bundle
files match the production render bundle. Five interior chunks were reused;
ten exterior-containing chunks were refreshed after the road/fleet fixes. A shader-invalid
candidate was rejected; the final recovery reused 13 valid chunks and refreshed two.
The clean recovery log contains no shader-validation errors.
The 15 chunk ranges retain complete, contiguous native PNG frame caches.

## Findings and corrections

- **Am Gastronom road:** older turf overlapped 269.149 m² of registered road/paving.
  The actual hard-surface footprints now cut the turf and blade coverage.
  Independent polygon intersection is below 1e-12 m²; 11,670 emitted-mesh ray probes
  find zero leaks, versus 4,300 in the original positive control. Street elevations
  and original terrain/source data were preserved.
- **Fleet seams:** all 38 placed vehicles are covered: 37 shared cars from eight
  prototypes plus the bespoke red Transit. Shared slim seals now have a closed
  underside/rim without changing their 8/10 mm widths or 1.5 mm flat top lift.
  At actual terrain poses, 33,524 opaque-rim rays across three sunlight directions
  find zero gaps. Removing opaque rims exposes all 33,524 controls; 1,516 rays
  crossing real proud glass are classified separately. Earlier 46,292 dense
  perpendicular/corner rays also pass, with 48 open-aperture controls.
- **Transit sunlight:** default back-face-only body shadow casting skipped the
  solid opposite wall. Explicit two-sided opaque-panel casting blocks all nine
  reproduced failure rays. Actual aperture returns and casting trims seal depth
  joins. The corrected [native van still](outputs/school-uhd-review/fixed-van-final/element-2235.png)
  has a continuous shadow; six additional native UHD fleet views were reviewed.
- **Walking through cuts:** west departure continues at about 0.822 m/s; Katharinen
  starts already moving and continues at about 0.746 m/s through its final cut.
  Existing terrain contact, reach, clearance and foot-slide regressions pass.

## Verification

- `npm run lint` passed; **409 tests passed, zero failures or skips** under
  Node 24 with `--no-opt --test --test-concurrency=2`.
- **95/101 independent native UHD captures are pixel-identical** to production
  PNGs. Six departure samples differ by at most 2 of 255 code values, in sparse
  reflected-glazing pixels. A further 75-frame full departure replay differs by
  at most 6 levels, with maximum full-frame mean 0.00160 levels. The worst
  greater-than-two-level patch covers 491 pixels of 8,294,400. Native images and
  amplified difference maps were reviewed; no visible geometry shift or flicker
  was found. This is a documented bounded discrepancy, not an exact replay pass;
  its numerical cause has not been proven.
- **89 actual runtime geometry observations:** native 2160×3840 buffers, finite
  positions and valid indices. Separate door/POV canvases have pixel replay;
  they are not credited with stale geometry diagnostics from another scene.
- **30/30 native entrance reflection frames match** an independent continuous
  render. Sparse seeks with a different preceding history also match endpoints.
- Three 1080/UHD diagnostic frame pairs have identical camera/projection matrices
  (maximum delta 0) and identical geometry/index/instance counts. Only their
  drawing-buffer dimensions differ. Six fleet close-ups also use native UHD.
- All 2565 encoded frames were decoded and timestamped. No exact duplicate frames,
  unexplained flicker candidates or motion spikes remain. The raw candidate
  triplets were reviewed individually, alongside geometric reprojection, animated
  crow occlusion and authored drum-puff masks. Three inserted-flash controls are
  detected; screen-level screening is not treated as proof by itself.
- All 270 aquarium focus frames were checked against continuous authored focus/
  lens state and native encoded label measurements. The rack focus and handheld
  changes are intentional; no unexplained focus jumps were found.
- Audio was compared with the uninterrupted user-provided track and authored
  fades. No unexpected 10 ms silent windows or chunk-joint gaps were found.
  Bells, percussion and ambience remain in the project muted in this export.

Machine-readable evidence: [review4k.json](outputs/school-uhd-review/review4k.json),
[road-area-proof.json](outputs/school-uhd-review/road-area-proof.json),
[final-native-proof.json](outputs/school-uhd-review/final-native-proof.json),
[resolution-proof.json](outputs/school-uhd-review/resolution-proof.json),
[native numerical review](outputs/school-uhd-review/native-numerical-review.json),
and [optical inventory](reports/optical-surfaces-2026-12-26.json).

## Alignment and limits

The retained DOP20 registration, original DGM/LoD2 geometry and model-space
fixtures stay fixed. Independent source checks include eight clear northern
path/lawn edges (maximum 0.082 m image deviation), the Medi-mobil roof edges
(maximum 0.181 m) and residential car-centre interpretation (maximum 0.58 m).
These values describe agreement with 20 cm imagery and interpreted outlines;
they are not a new ground survey or a claim of centimetre as-built accuracy.

The optical inventory covers 184 source material sites in 55 of 349 source files,
plus four school runtime contexts. It separates physical glass, mirrors/tagged
reflectors, metallic parts and opacity-based effects. Building panes generally
omit attenuation shadows; shared-car glass/lens meshes still cast opaque default
shadow depth. Those broader optical policies are inventoried, not certified as
fully physical colored light transport. The separate opt-in architectural-optics
prototype is not included in this file and has not passed its seek-history gate.
This WebGL scene uses shadow maps and
frame-derived cubemap reflections, not RTX/path tracing. See
[OPTICAL_SURFACES.md](OPTICAL_SURFACES.md) and
[SCHOOL_UHD_EXPORT.md](SCHOOL_UHD_EXPORT.md) for scope and primary guidance.

Every frame has native hashes/timestamps and reduced-resolution optical-flow
screening. Native replays, real geometry checks, dense rays and individual image
review provide additional evidence. These checks cannot certify every possible
subpixel shimmer or unseen view; authored texture/cubemap resolutions remain.

The separate 1080×1920 export was preserved byte-for-byte, SHA-256
`afcb44adad05dac957fe0db96b4e02cb293df69bd6919fb01b750c237e49c4b9`.
**Refresh 1080p next**, after the UHD review, as requested.
