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
