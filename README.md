# Frog Voyager — Remotion 3D film

A plush frog becomes a Voyager-inspired spacecraft in a deterministic 60-second space film. The project includes 16:9 and 9:16 timelines, a photo-guided Three Fiber frog rig, procedural planets and stars, camera flybys, a technical camera POV, optional motion blur, collision checks, and a background music track.

The separate Halle compositions reconstruct a 500 m area around Oebisfelder Weg 2 using local copies of official LoD2 buildings, DGM1/DOM1 elevation rasters, DOP20 aerial imagery and OpenStreetMap context. `HalleNeighborhood` shows the area; `HalleSchoolNorth`, `HalleSchoolEntrance` and `HalleSchoolForecourt` inspect the entrance; `HalleSchoolRoofs` and `HalleSchoolCourtyards` inspect the Halle Atrium roofscape and modeled inner facades. See [NEIGHBORHOOD.md](NEIGHBORHOOD.md) for sources, measurement policy and reconstruction limits.

Inside `Halle/Residential`, `HalleResidentialBlock` shows the modeled north facade of the row east of AWO, while `HalleResidentialEntrance` inspects the blue-green glass stair tower at Zscherbener Straße 3.

The opening approach cuts to the frog's turning face from 0:03.0 to 0:04.8, then returns to the flyby. A second macro from above his left side replaces 0:32.0–0:33.8 of the first stellar flyby. Both cameras track the moving frog against drifting space, and both movies remain 60 seconds long.

## Plush frog rig

The `PlushFrogRig` composition previews a reusable, photo-guided frog. Its component is `src/frog/PlushFrogRig.tsx`; import `PlushFrogRig` into any React Three Fiber scene. The rig exposes `pose` (`rest`, `wave`, `reach`, `spread`), `timeSeconds`, optional hand/ankle `targets`, `showRibbon`, and `scale`. `src/frog/rigMath.ts` exports fixed limb lengths, joint positions, and a two-bone IK solver. Targets beyond reach are clamped, so limbs never stretch. Head wobble and body settling use closed-form damped springs sampled at exact composition time, keeping motion deterministic across export frame rates.

The model's proportions and palette follow the five supplied photos: olive shag fleece, oversized green muzzle, beige chin and foot soles, green rear eye sockets with teal/black glossy eyes, thin red mouth seam, pear-shaped torso, green hands and feet shaped as connected three-tip fans, folded legs, and a red/ivory band that wraps the whole neck. Scale is normalized because the photos provide no measured dimensions. The fleece tile in `src/frog/fleece.ts` is procedurally generated and deterministic; no source photo is needed at render time.

`FrogVoyager` uses the frog as the spacecraft body, with separate front and rear six-panel banks on each wing, an enlarged dish, antenna, instruments, and a forward-facing professional camera mounted on the torso. Set `panelBankMode` to `single` for the previous one-bank design, or use the paired/single comparison presets. The camera has `broadcast`, `cinema`, and `remote` designs with a blinking red recording glow; choose one with the `cameraDesign` prop or the `presets/frog-camera-*.json` still presets. Soft blue radio rings occasionally expand from the dish. A warm optical glint appears on a panel when its reflection faces the filming camera; visibility rays prevent the glint from shining through opaque objects. It has balanced, swept, and asymmetric variants, a 3D procedural Milky Way backdrop, several fictional 3D planet landmarks with individually tilted terrain, cloud bands and rings, and four distant point-like stars with different hue and soft halos. The frog blinks at seeded, varied intervals. The backdrop uses a dusty galactic band and layered stars for parallax; it is visually grounded in NASA and ESA sky references, with generated star positions. See `FROG_RIG.md` for the astronomy references and render presets.

Its 60-second default timeline includes flybys from level, below, and above, two moving side cameras that orbit from opposite sides, three shots with distinct glowing stars, a very wide natural-space shot with remote galaxies, and a final view from the rig's own studio camera with a moving telemetry display. The camera feed uses a frame-seeded VHS treatment with horizontal tracking jitter, color bleed, grain, dropout, and lower-edge switching noise. A planet briefly blocks the view in each side shot. The frog rises and leans backward through space, while his head turns and tilts into distinct curious looks. Most viewpoint cuts occur every six seconds, with two additional cuts around each face insert. `src/frog/flightCollision.ts` rejects any path where the frog or attached hardware intersects a celestial body, or the filming camera intersects the craft or a celestial body; it checks the moving head against nearby antenna and dish hardware and projects infinite forward/backward course rays through every craft component, including the outer wing panels. Run `npm test` to verify every variant and the blink timing. Open `FrogVoyager` in Studio or render the flight with `npx remotion render FrogVoyager out/frog-voyager-flight.mp4 --codec=h264`. `FrogVoyagerMotionBlur` adds Remotion's fractional-frame motion blur. Pass a `frog-voyager-*.json` preset to hold a camera angle for still inspection.

For phone viewing, open `FrogVoyagerPortrait` (1080×1920) or `FrogVoyagerPortraitMotionBlur`. They share the same ten-pass frog flight, head movement, planets, stars, distant-galaxy shot, and cut times with the 16:9 film. A portrait camera plan changes distance and field of view to keep the enlarged wings inside the frame. The final studio-camera POV has a dedicated vertical HUD with its key telemetry and circular galactic minimap above the tracked planet. `FrogVoyagerPortraitSafeArea` is an editing-only overlay that marks conservative social-app UI borders; render `FrogVoyagerPortrait` or its motion-blur version for a clean movie. The five-sample 300° shutter blurs the 3D image, including the POV, while keeping its HUD sharp; blur is disabled at cuts.

```bash
npx remotion still PlushFrogRig out/frog-pose.png --frame=90
npx remotion still PlushFrogRig out/frog-rest.png --frame=45 --props=presets/frog-rest.json
```

An eight-second Voyager 1 space scene in Remotion and React Three Fiber. The hero `Voyager1` composition uses NASA's spacecraft model for the high-gain dish, decagonal bus, science platform, RTG assembly, and booms. A slow camera move reveals the geometry against a deterministic starfield. The earlier `ImpactStudy` physics demonstration remains available as a separate composition.

## Preview

Install Git and Node.js 24 or 26 LTS, including npm. Node.js 22.18 or newer
within the 22.x line also works. The regression suite runs TypeScript directly
using Node's built-in type stripping, so Node 20 and early Node 22 releases
cannot run it. See [Node's TypeScript support](https://nodejs.org/api/typescript.html).

For a fresh checkout:

```bash
git clone https://github.com/HugeFrog24/tibik-voyager-remotion.git
cd tibik-voyager-remotion
npm ci
npm run dev
```

Open the printed Studio URL. Select **Voyager1** for the spacecraft or
**HalleNeighborhood** for the school scene. The floor, room and direction
inspection views are organized under **Halle**. If the default port is busy,
run `npm run dev -- --port=3100`.

The tracked runtime assets are sufficient for preview, bundle and still export.
No `.env` file, private references, API keys or copies from another checkout are
required. The first CLI render may download Remotion's headless Chrome; allow
network access for dependency and browser installation. Python is optional for
the media-tooling tests and research scripts; the normal Studio workflow uses npm.

Validate a checkout with:

```bash
npm test
npm run lint
npm run build
npx remotion still HalleKatharinenRear out/rear-smoke.png --frame=0 --scale=0.5
```

Two private-frame integrity tests skip when the local reference archive is absent;
the public geometry tests still run. With Python installed,
`npm run test:python` runs the three standard-library media-tooling tests.
Additional geodata and audit utilities have separate optional dependencies in
`scripts/neighborhood-requirements.txt` and `scripts/audit-requirements.txt`.
See [PUBLICATION.md](PUBLICATION.md) for the private/public asset boundary.
The latest [fresh-checkout validation](CLONE_CHECK.md) records tested runtimes,
render comparisons, Studio prop-saving checks and the clean dependency audit.

## Export

```bash
npx remotion still Voyager1 out/voyager-1.png --frame=120
npx remotion render Voyager1 out/voyager-1.mp4
```

For a clean spacecraft image without the caption:

```bash
npx remotion still Voyager1 out/voyager-1-clean.png --frame=120 --props=presets/clean-still.json
```

To keep the eight-second duration while changing resolution and frame rate, pass all three output props together. Two presets are included:

```bash
npx remotion render Voyager1 out/voyager-1-4k60.mp4 --props=presets/4k60.json
npx remotion render Voyager1 out/voyager-1-portrait.mp4 --props=presets/portrait60.json
```

Copy either preset and edit `outputWidth`, `outputHeight`, and `outputFps` for other formats. Dimensions are rounded to even pixels for H.264. The camera, text, and shadows adapt to the output dimensions; all animation is derived from the video frame and FPS.

## Sources and editing

- [NASA Voyager Probe (B) 3D model](https://science.nasa.gov/3d-resources/voyager-probe-b/), credited to NASA/Michael D. Carbajal. A local copy is in `public/models/voyager-nasa.glb`, with the Draco decoder in `public/draco/` so preview and rendering do not depend on a CDN.
- [NASA Voyager spacecraft dimensions](https://science.nasa.gov/mission/voyager/frequently-asked-questions/): 3.7 m high-gain antenna, 13 m magnetometer boom, 3.7 m RTG boom, 3 m science boom, and about 1.8 m bus diameter.
- The provided blueprints guided the camera angle and silhouette: the dish faces the viewer, with the magnetometer boom, RTG assembly, and science platform extending in different directions.
- Edit the camera, lighting, background, or caption in `src/VoyagerScene.tsx`. Edit default output settings and composition ordering in `src/Root.tsx`.

The spacecraft is kept stable while the camera moves, consistent with Voyager's three-axis attitude control. The `ImpactStudy` simulation in `src/physics.ts` remains deterministic and samples a fixed-step trajectory at each output frame's exact timestamp.

The three optional `VastSpaceQuietVoid`, `VastSpaceRemoteGalaxy`, and `VastSpaceStellarDrift` compositions are comparison studies at frame 1032. The selected stellar-drift direction now appears as the ninth pass of both main movies; it is a natural view with no technical HUD.

## Soundtrack

`public/audio/theme.mp3` is the tracked source for the background music in all four main `FrogVoyager` landscape and portrait compositions, including their motion-blur versions. The 60-second films use the track from its beginning at 65% volume, with a 1.5-second fade in and a 2.5-second fade out. `src/frog/FrogVoyagerTimelineScene.tsx` adds it once outside the fractional-frame blur samples, so the sound is not multiplied. The safe-area overlay and still studies remain silent.

`FrogVoyager` and `FrogVoyagerPortrait` export clean frames. Choose `FrogVoyagerMotionBlur` or `FrogVoyagerPortraitMotionBlur` for the five-sample, 300° shutter version. The motion blur is visible in Studio preview and takes longer to render.

## Incremental renders

`npm run render:chunks -- --composition FrogVoyagerPortraitMotionBlur --output renders/movie.mp4 --seed renders/previous.mp4 --changed 0` renders the changed opening shot and reuses unchanged six-second chunks when the previous matching export has keyframes at their boundaries. Shot indexes are 0–9; list every affected shot in `--changed`, such as `0,3`. Use `--changed none` to remux an existing set of cached chunks without re-rendering them. The seed must have the same composition, dimensions, and duration. A chunk can be copied only if the seed has a keyframe on its exact boundary; otherwise Remotion renders that chunk. With no `--changed`, all ten chunks render. The script stitches the H.264 video without re-encoding it, applies the timeline's gain and fades directly to `public/audio/theme.mp3`, then muxes it into the final MP4. It rejects a result with unintended mid-film audio gaps. Chunk files live in ignored `renders/chunks/` for later reuse.

The same exporter supports `HalleSchoolMovie`, with optional `--seconds 15`,
partial final chunks, validated cache manifests and `--capture-frames` for PNG
quality review. Its own continuous placeholder ambience and scheduled bells
are separate from the Voyager theme. See [school export commands and review
limits](SCHOOL_MOVIE.md#incremental-export-and-quality-review), the
[clock inventory](CLOCK_INVENTORY.md) and the proposed school-day schedule.
