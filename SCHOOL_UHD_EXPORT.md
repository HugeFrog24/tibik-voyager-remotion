# Native portrait UHD export

The chunked exporter supports native **2160 × 3840** output for the school's
9:16 compositions, preserving the approved aspect ratio and camera framing.
The source composition defaults stay at 1080 × 1920 for Studio playback.

```powershell
node scripts/render-film-chunks.mjs --composition HalleSchoolMovieFull --output renders/school-movie-full-4k.mp4 --width 2160 --height 3840 --gl angle --concurrency 1 --capture-frames
```

Dimensions are passed to Remotion's render composition and ThreeCanvas backing
buffer, rather than enlarging an already-rendered 1080p picture. Dimensions are
included in cache signatures; overrides use a separate
`renders/chunks/HalleSchoolMovieFull/2160x3840/` cache. The existing native 1080p
cache and movie remain separate. Use `--changed 12,13,14`, for example, to refresh
only the chunks affected by departure/outro changes, when all other source
changes have already been rendered. Missing or invalid chunks always render.

Both dimension flags are required together, must be positive even integers and
must preserve the composition aspect ratio. Do not silently crop/stretch the
approved camera to obtain another ratio.

Native reflection seek-history checks accept the same dimensions:

```powershell
node scripts/check-reflection-seeks.mjs --width 2160 --height 3840 --bundle renders/chunks/HalleSchoolMovieFull/2160x3840/bundle --output outputs/school-uhd-review/reflections
```

For diagnostics, `render-school-pass.mjs --audit-geometry` passes an opt-in
input prop to the production scene. It observes actual drawing-buffer size,
camera matrices, mesh/instance counts, finite positions and triangle indices.
It does not replace materials or repair/relax geometry during a check.
The ordinary movie render keeps this diagnostic disabled.

The UHD pass exposed lower windscreen/rear-glass joins in the shared vehicle
primitive. Cowl/deck metal infill now joins the crowned body to straight pane
bases. Flat seals retain their previous outer width and 1.5 mm lift, with a
0.3 mm inward grip at the glass edge. Regression rays cover all eight vehicle
prototypes; removing the panes/seals is a required positive control.

The six-second west departure now continues beyond its cut at the existing
cruise speed/cadence. The five-second Katharinen shot prerolls the walk so its
first frame is already moving, and continues beyond its last frame. Existing
sole-contact, reach, paving, collision and camera tests remain in force.

An UHD export does not refresh the separate 1080p output. Refresh that movie in
a subsequent pass after reviewing UHD, as requested by the user.

The implementation was cross-checked against the installed Remotion 4.0.551
ThreeCanvas sizing/manual frame code and current primary references:

- [Remotion ThreeCanvas](https://www.remotion.dev/docs/three-canvas): explicit
  width/height and frame-derived animation; the audit callback only observes.
- [Remotion output scaling](https://www.remotion.dev/docs/scaling): WebGL backing
  pixels must be increased explicitly.
- [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html):
  index triples address positions; malformed indices cannot stand in for seams.
- [WebGL 2 specification](https://registry.khronos.org/webgl/specs/2.0.0/):
  indexed draw validation and unsigned 32-bit element support.
- [NVIDIA depth precision](https://developer.nvidia.com/blog/visualizing-depth-precision/):
  reciprocal-depth mapping and near-plane sensitivity. Larger raster dimensions
  alone do not add depth precision. The approved depth/shader setup is retained;
  actual frame replay and seam probes provide the rendering evidence.

Physics checks remain independent of raster size: SI inverse-square gravity,
9.81 m/s² local ground acceleration, ballistic Clawd hops, planted IK soles,
forward-knee/skirt separation, swing contacts and microphone/hand constraints.
The walk is an authored contact-constrained gait, not a full body dynamics solver.

The subsequent road/glass review cuts the actual Am Gastronom road, curved
junction and sidewalk footprints out of the older west lawn. Terrain and street
vertices stay fixed. Independent polygon-area and emitted-mesh ray checks cover
the overlap; turf and grass tufts use the same exclusion policy. Already-corrected
tree roots retain their original survey records and rendered soil positions.

See [the optical-surface inventory](OPTICAL_SURFACES.md) for all discovered source
sites and the separate runtime contexts. `scripts/inventory-optical-surfaces.mjs`
regenerates the source index; `render-school-pass.mjs --audit-optics` records
actual instantiated materials without changing their visible settings.

The Transit pavement shader now accounts for the seven transformed glazing
polygons (including both eight-corner side panes) along direct sunlight rays.
It combines linear tint, two-interface Fresnel loss and Beer–Lambert absorption,
with geometric edge softening. Opaque depth shadows and indirect sky fill retain
their existing contributions. This smooth receiver approximation replaces a
rejected grainy alpha-hash trial. Other glazing families' existing depth policies
are explicitly inventoried rather than described as fully physical light transport.

The fleet follow-up uses an explicit two-sided opaque-body shadow policy.
The Transit's former back-face-only depth pass skipped a solid opposite wall.
Shared-car seals now have closed 1.8 mm depth rather than floating flat bands;
their 8/10 mm outer widths, 1.5 mm top lift and 0.3 mm inward grip stay fixed.
See `tests/vehicleShadowSeams.test.ts`: all38 placed vehicles, eight prototypes,
three sun directions,33,524 opaque-rim paths and independent failure controls.

Relevant additional primary guidance:

- [Three.js Material.shadowSide](https://threejs.org/docs/pages/Material.html):
  the default reverses front/back shadow casting; `DoubleSide` casts both.
- [OpenGL face culling](https://registry.khronos.org/OpenGL-Refpages/gl4/html/glCullFace.xhtml):
  front/back culling affects which triangles enter the depth pass.
- [NVIDIA shadow mapping](https://developer.nvidia.com/gpugems/gpugems/part-ii-lighting-and-shadows/chapter-14-perspective-shadow-maps-care-and-feeding):
  geometry, culling, bias and filtering are separate causes; depth-map blurring
  cannot repair missing occluders. No global depth/bias change was needed here.
- [Remotion renderFrames](https://www.remotion.dev/docs/renderer/render-frames):
  selected-frame replay uses explicit composition dimensions and the bundled
  browser; frame-derived motion remains deterministic across independent seeks.
