# School cloud and atmosphere pass

Research and implementation, 26 December 2026. Installed baseline: Three.js
0.187.0, Remotion / @remotion/three 4.0.551, React Three Fiber 9.8.2.
The requested coverage applies when sky is visible, including through windows;
downward aerials and opaque indoor walls do not need an artificial cloud overlay.

## Findings and choice

[Remotion ThreeCanvas](https://www.remotion.dev/docs/three-canvas) requires
frame-derived animation. Its [flicker guidance](https://www.remotion.dev/docs/flickering)
requires independent frame evaluation. A paused frame, a chunk boundary and an
out-of-order render must not advance a renderer clock or a noise seed.

The installed [r187 Sky source](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/objects/Sky.js)
has atmospheric scattering and a projected cloud pattern. That pattern is not a
3D participating volume. Its cloudCoverage remains zero in this implementation.
The official [r187 volume-cloud example](https://github.com/mrdoob/three.js/blob/r187/examples/webgl_volume_cloud.html)
demonstrates a WebGL2 sampler3D / Data3DTexture ray marcher. Its per-render frame
counter, animated jitter and wall-clock rotation are unsuitable for this movie.
The implementation here uses its general rendering approach with an original
field and lighting/integration shader, without those stateful animation methods.

[Takram's volumetric cloud package](https://github.com/takram-design-engineering/three-geospatial/tree/main/packages/clouds)
is a more complete alternative, including cloud shadows and atmospheric effects.
Its documented temporal filtering/upscaling and ghosting trade-offs would need a
separate history-free rendering investigation. No new dependency was installed.

The relevant supported primitives are [Data3DTexture](https://threejs.org/docs/pages/Data3DTexture.html),
[ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html) and the
[WebGL Sky addon](https://threejs.org/docs/pages/Sky.html). The existing renderer
stays WebGL; a WebGPU migration is unnecessary for this pass.

## Implemented model

`cloudField.ts` builds one seeded 128³ density field (2 MiB before mip levels).
Periodic multiscale value noise, cellular billows, erosion, a weather mask and a
soft vertical profile create separate formations with wisps and open sky.
The field repeats every 3.6 km and occupies scene Y 550–950 m, safely above all
current cameras and roofs. It is an artistic fair-weather interpretation, not a
weather reconstruction for the school date.

`cloudVolumeShader.ts` integrates 64 fixed midpoint samples along each viewing
ray, with four sun-direction density samples for self-shadowing, approximate
forward scattering, distance haze and Beer–Lambert absorption. Density mip
filtering reduces distant detail aliasing. Sky light is integrated through the
volume, rather than drawing alpha-sorted spheres or opaque balloon meshes.
The final cloud contribution is scaled to a maximum 65% opacity, deliberately
thinner than an optically thick real cumulus core, retaining at least 35% of the
clear-sky background.

The world field advects at local X/Z (2.4, 0.6) m/s. JavaScript wraps the offset
in double precision before the GPU upload. Main-film motion uses shot offset plus
local frame/FPS, while sun direction/color follow the compressed school schedule.
There is no animated jitter, prior-frame buffer, automatic exposure adaptation,
useFrame or accumulated timer. Each sky owns/disposes its GPU texture while the
immutable generated CPU bytes are shared.

The cloud sky draws at far depth after opaque geometry. Existing roofs and walls
occlude it; glazing and local reflection captures see the same field. Dated
outdoor PMREM includes the cloud sky but still excludes the solar disk. Interior
views use background-only mode, preserving their established room lights and
exposure. Floor-plan inspections retain their flat backgrounds; existing
composition IDs, cameras, clocks, attribution/debug controls and timelines remain.
Clear-air turbidity/Rayleigh are now 1.8/3, and scattering radiance is reduced to
35% of the previous calibration so translucent edges remain readable. Exposure,
solar geometry and direct-light intensity curves retain their existing rules.

## Validation and practical limits

The CPU field SHA-256 is
`a7f68f1ca203a78e67e8dfb2d016c445b9c3b1fd9ce492b84202bcf23f6ee7ff`.
Mean density is 0.1153; 30.49% of voxels exceed 8/255. Tests cover its fixed
fingerprint, clear air/wisps/cores, periodic seams, physical wind displacement,
large-time precision, bounded optical opacity, numerical integration convergence,
independent GPU disposal and out-of-order frame/date evaluation.

Native rendering evidence is saved in `outputs/school-cloud-review/`, including
natural school/window stills, encoded visible-sky/opacity diagnostics, a coverage
report and sequential/fresh-page replay hashes. Across 212 samples of all eleven
authored shots, all 105 qualifying sky-visible samples contain cloud opacity.
The minimum detected cloud share is 20% of open-sky pixels. Indoor aperture masks
discard transmitting glass fragments so tint does not erase their encoded values;
natural previews retain the real glazing. Sky regions under nine diagnostic
pixels are excluded to avoid reflection/mixed-edge noise.
The visibility sweep samples
shot camera paths every ten frames plus their final frame; it is a sampled
coverage check, not an assertion that every full-resolution pixel of every film
frame was examined. New cameras/crops require the same coverage review; the
world field never follows the camera to force a cloud into its view.

A 30-frame, fixed-camera 960×540 sky-only benchmark on this ANGLE backend measured
median warm-frame capture times of about 108 ms clear and 280 ms with clouds.
These include browser capture overhead and concurrent local work; they are not
GPU-only timings or a real-time playback guarantee. The field initially takes
about 1.1 s to generate in Node on this machine. Thirty consecutive cloud/opacity
frames were all distinct; maximum adjacent channel change was one 8-bit level.
Frames 29, 0 and 13 replayed byte-identically on fresh pages for clear, cloud and
opacity modes. This establishes backend-local seek determinism and smooth drift,
not hardware-independent pixel identity or a complete re-export flicker audit.
Full-scene morning, classroom and Aula PNGs also match their corresponding
Part 1 / Part 2 timeline frames byte for byte on fresh pages. Those original
sampled checks preceded the complete exports described below.

Both parts have now been regenerated at 1080×1920 / 30fps, with 1,020 morning
frames and 990 afternoon frames. The exporter accepts `--gl vulkan`, selecting
the RTX 4090 Laptop GPU here. The earlier ANGLE benchmark above used Intel UHD;
it is historical evidence for that backend, not an RTX performance measurement.
Backend selection is included in cache validation. See the supported
[Remotion Chromium flags](https://www.remotion.dev/docs/chromium-flags) and
[GPU rendering guidance](https://www.remotion.dev/docs/gpu).

The export visibility audit checks every frame at 270×480 with each actual
camera and geometry, including interior window apertures. The sky shader encodes
above-horizon visibility and integrated cloud opacity. Transmitting glass is
discarded only in this diagnostic, preserving the raw code through tinted panes;
all natural movie frames retain their glass. Unlike the earlier sampled sweep,
this audit includes even single-pixel sky apertures, without an area exception.

| Part | Frames checked | Frames with sky | Frames missing clouds | Minimum cloud share of sky pixels |
| --- | ---: | ---: | ---: | ---: |
| 1 — morning | 1,020 | 360 | 0 | 68.5% |
| 2 — afternoon | 990 | 630 | 0 | 23.9% |

A cloud pixel means encoded opacity greater than 6/255, approximately 2.35%.
These are raster visibility measurements at audit resolution, not a guarantee
about every full-resolution subpixel or subjective cloud readability. Native
movie images were also reviewed. New shots, crops or cloud settings need a new
coverage sweep; the field still does not chase the camera.

Review files and native PNGs are under `outputs/school-cloud-export-review/`,
including `cloud-coverage.json`, both movie quality reports, exact-camera
candidate reviews, fresh-page replays and independent audio comparisons. Every
native decoded frame has a checksum and regular timestamp. The report distinguishes
optical-flow candidates from confirmed flashes, and records two swing replays'
39/51-pixel, at-most-one-channel-level GPU rounding differences. All 321 code tests,
eight Python detector controls, lint/types, strict production Knip, dependency
and publication checks pass.

This is a local atmospheric volume rendered as a sky background, suitable for
the present below-cloud school cameras. It does not support flying through a
cloud or interleaving nearby geometry inside one. No moving cloud shadow maps,
god rays, foreground volumetric fog, multiple-scattering simulation or
building-aware indirect light were added. Existing orthophoto shadows remain
baked into the terrain. A future shared sky/material change must rebuild all
picture chunks by omitting `--changed`. The exporter does not infer source-file
dependencies for manually selected chunk reuse.
# Departure horizon coverage, December26

The final87s review distinguishes geometric line-of-sight sky from sky transmitted
or reflected by modeled glazing. The all-frame270x480 geometric mask initially
flagged tiny clear paths in the departure windows. An entire180-frame native
recheck retained those paths; an optical pass preserving IOR, roughness,
transmission, tint and local cubemaps reduced the actual gap to20frames.

The departure shot now supplements the original high cumulus with a fixed
distant mist bank, beginning600m away, beyond the500m survey. It occupies scene
Y5–165m, integrates to18km, and has maximum opacity0.32. A smooth, low-density
interior floor represents participating mist, with the original3D field adding
clumps and wind. It neither tracks the camera nor occupies the school yard.
Only departureShot enables it; the original high-cloud shader template and
density-field source are byte-identical in other shots. Heights/weather are
interpreted, not observations of the historical site.

The optical departure test passes all180frames. In the combined2610-frame
diagnostic,1469frames have sky contribution and each has cloud contribution;
the minimum sampled cloud share is25%. Opaque/no-sky frames are not required to
show clouds. Three matching no-cloud optical controls with sky correctly fail;
one control without sky is correctly not applicable. Original geometric flags
remain in the evidence directory. These tests use unchanged pixel thresholds,
not an exception for small sky areas.

The diagnostic uses Vulkan, isolated sky radiance and black opaque surfaces;
natural film/native replay checks use ANGLE. This measures geometric/optical
cloud support, not guaranteed recognition of a cloud in every subpixel reflection.
Natural frames are reviewed separately. Evidence is under
outputs/school-revisions-review/cloud-optical87 and cloud-bank-default-proof.json.

