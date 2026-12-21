# Plush frog rig

`src/frog/PlushFrogRig.tsx` exports a reusable React Three Fiber component. The `PlushFrogRig` Remotion composition demonstrates it on a neutral studio stage. The Voyager compositions remain separate.

## Use in another scene

```tsx
import { PlushFrogRig } from "./src/frog/PlushFrogRig";

<PlushFrogRig pose="wave" timeSeconds={frame / fps} showRibbon />
```

Props: `pose` is `rest`, `wave`, `reach`, or `spread`; `timeSeconds` is the shot's absolute time; `scale` changes model size; `showRibbon` hides or shows the neck bow. `targets` may override `leftHand`, `rightHand`, `leftAnkle`, and `rightAnkle` as `[x, y, z]` positions in frog-local units. The frog faces positive Z, Y points up, and the center of the pear-shaped torso is near `[0, 0.19, 0]`. The preview floor is Y = -2.38.

`src/frog/rigMath.ts` exports `FROG_ANATOMY`, `solveTwoBone`, and `springOffset`. `computeFrogJoints()` in the component file returns shoulder/elbow/wrist and hip/knee/ankle positions for a pose and timestamp. The two-bone solver maintains the arm and leg lengths and clamps unreachable targets. A bend hint keeps elbows and knees oriented outward. The head and body use closed-form damped spring settling; a raised arm has a small inertial overshoot. Every state is calculated from absolute seconds, so changing export FPS does not change the pose at a given moment.

## Photo match

The five reference photos guided the olive fleece, beige chin and foot soles, green eye sockets, teal irises with glossy black pupils, thin red mouth seam, soft pear-shaped torso, wide head, folded legs, green hands, and red/ivory ribbon. A seeded fleece tile and short fur fringe provide detail without depending on the photos at render time. The model uses normalized proportions because the photographs do not include measured dimensions or calibrated views. It is an art-directed procedural reconstruction, not a 3D scan or a measured sewing pattern.

## Visual discrepancy audit

| Original rig vs. photos | Revision |
| --- | --- |
| Eyes stood above the head as separate stalks, with a raised teal iris disc and pale fabric across the back. | Lowered and inset the eyes. Each eye has a distinct raised green rear socket surrounding a smaller teal eyeball. The teal surface meets the green socket without a white ring; black pupil and glint are colored regions on the same eyeball rather than separate bulbs. |
| The mouth appeared straight, then became a rigid upside-down V. Several overlapping head ovals also made the sides look pinched and ridged. | One continuous head surface now carries the green fabric, beige front chin, and red mouth. Their shared boundary rises to a fixed central peak on curved slopes, dips gently on each side, and turns up at the corners. The outer sections were lifted slightly to follow the marked smile reference, while the outer head stays smooth. |
| Fleece was smooth and covered in fine scribbles. | Reworked the seeded texture into short curved fibers, added restrained bump and directional fringe, and slightly adjusted the olive and cream colors. |
| The hands had beige palms and separate bulb-like digits. The feet had separate toe cushions, initially only two, and beige on the visible tops. | Rebuilt each green hand and foot as one continuous padded fan with three connected, narrowed scalloped tips and no gaps. The rim is rounded like a cushion, with a slim attachment that flows into tapered limb geometry. Beige fabric sits on the underside of each foot; the visible top stays green. The shin meets the back of the foot near its heel, with the toes extending forward and upward in depth. Each hand follows its forearm direction. |
| Ribbon started as a front-only strip. Later versions sat too high on the chin or too low behind the body, hung loose, and passed beneath the arms. | The narrow band now follows a curved seam tightly around the upper torso at the neck. It remains below the chin in front and tucks beneath the head at the sides and back, without widening across the shoulders. The bow sits on the front-right section. |
| Beige chin fabric leaked into the straight rear view. | Beige is limited to the front of the continuous head surface, ending at the side plane. A direct rear view shows only green fabric. |

The remaining fidelity limit is the exact loft, seams, and fabric drape: these are inferred from the photos, not reconstructed from a scan or sewing pattern.

## Frog Voyager spacecraft

`FrogVoyager` makes the frog the central spacecraft body. Each solar wing has two separate six-panel banks in two rows of three: a front-facing bank and a rear-facing bank, spaced apart by struts so the gap is visible from the side. `panelBankMode: "paired"` is the default; `"single"` restores the earlier one-bank arrangement. Matched presets `frog-voyager-paired-front.json`, `frog-voyager-paired-side.json`, `frog-voyager-paired-rear.json`, and `frog-voyager-single-side.json` support comparisons. A high-gain dish and feed assembly project from the shoulder, and an antenna boom and instrument assembly mount on the torso side. The lower-back engine was removed to keep the frog's rear silhouette natural. `src/frog/FrogVoyagerScene.tsx` provides three layouts: `balanced`, `swept`, and `voyager`. Wing sizes, bank spacing, and dish dimensions live in `src/frog/craftLayout.ts` so the collision model uses the same dimensions as the render. The `cameraYaw` prop lets the composition show the same craft from front, oblique, side, or rear angles. These are art-directed Voyager-inspired hardware rather than extracted parts from the NASA model in `Voyager1`.

`src/frog/StudioCameraRig.tsx` adds a substantial forward-facing camera on the shoulder opposite the dish. Its three selectable designs are `broadcast` (off-white housing, large zoom, matte box, viewfinder, tally), `cinema` (graphite body, cage, rods, handle, monitor, matte box), and `remote` (robotic yoke, pan base, hood, monitor). Each square matte box has a solid back plate with a circular opening that fits around the lens barrel. A red recording LED blinks with a soft sprite halo and point-light spill on the housing. The default film uses `broadcast`; `presets/frog-camera-broadcast.json`, `frog-camera-cinema.json`, and `frog-camera-remote.json` make matched close inspection views. The proportions and accessories take cues from [Sony's HDC-5500 studio camera](https://pro.sony/ue_US/products/4k-and-hd-camera-systems/hdc-5500?l=en_EH), [ARRI's ALEXA 35 camera system](https://www.arri.com/en/cine-systems/cine-cameras/legacy-cine-cameras/alexa-35), and [Blackmagic's URSA Cine accessories](https://www.blackmagicdesign.com/products/blackmagicursacine/accessories). These are original simplified meshes, not replicas of those products. The camera body and support arm are included in the conservative clearance model.

`src/frog/RadioBursts.tsx` sends three translucent blue rings from the dish feed in each occasional burst across the full 60-second film, except the quiet wide shot. The wider, brighter rings grow to roughly 13 scene units in radius and travel forward as they dissolve. A procedural alpha texture softens their edges. The waves are a visual signal cue rather than a physical obstacle.

`src/frog/OpticalFlares.tsx` adds a restrained lens glint to the strongest solar panel reflection and broader flares for visible stars. It uses the official Three.js WebGL `Lensflare` add-on with soft halo and streak textures. The reflection score compares the panel normal, warm key-light direction, and camera view; finite Three.js `Raycaster` segments then check the panel-to-camera and panel-to-light paths against opaque frog, rig, and planet meshes. The built-in flare also performs framebuffer occlusion. `src/frog/opticsMath.ts` exposes the reflection and ray helpers, with focused tests in `tests/opticalFlares.test.ts`. `OPTICAL_SOURCES` mirrors the existing key light, while the `kind: "star"` sources derive from the three visible stars. Their `optical-star` mesh names avoid self-occlusion of the flares. This is lens simulation and line-of-sight ray casting within the existing WebGL renderer; full progressive path tracing would require a separate renderer and sample budget for every moving frame.

`src/frog/GalacticBackdrop.tsx` builds the surrounding sky in 3D. A procedural sky sphere carries a tilted, dusty Milky Way band. Three seeded star shells at different scene depths vary star density and blue/white/warm color, so different camera angles have real spatial parallax. The shell radii are composition units for appearance, not physical star distances; positions are generated, not a catalog-based astrometric reconstruction.

The default 60-second `FrogVoyager` timeline has ten six-second passes. The first three show close flybys from eye level, below, and above: the frog approaches from afar, misses the camera, and recedes while the camera turns to follow. The fourth tracks him from one side at nearly the same speed. Its camera moves around him by about 65 degrees and pans him gently left to right, while a purple gas planet briefly crosses the sightline. The fifth starts near the front, then orbits toward the opposite body side while a warm gas planet briefly hides him. The next three follow him from low front, high front, and rear angles against red-orange, blue-white, and golden stars. The ninth pulls far back into a quiet, natural-space shot: the frog drifts left to right as a small speck against faint remote galaxies and a soft star. The tenth cuts to the studio camera's lens view, gently tracking a distant blue gas planet. `src/frog/TechnicalCameraHUD.tsx` adds neon status panels, scrolling code lines, moving plots, a spectrogram, and telemetry to that feed. `src/frog/VhsTapeTreatment.tsx` adds horizontal tape jitter, color bleed, grain, brief dropouts, and a noisy head-switching edge to the Three.js camera image; `VhsPlaybackOverlay.tsx` puts light tracking marks over the telemetry too. The effect uses the composition frame as its seed, so preview and export remain repeatable. Cuts occur every six seconds. The path rises gently in Y and the frog leans back with a small bank. `src/frog/flightPath.ts` holds the shared paths, camera plan, planet positions, and star positions. Timing is calculated from frame/FPS, so export frame rate changes preserve the motion at a given time. Supplying `cameraYaw` in a preset locks the view angle for model inspection; that camera follows the moving frog.

`src/frog/headMotion.ts` gives the frog distinct, curious head turns up to roughly 32 degrees, with pitch and side tilt reaching about 9–10 degrees. Each look arrives in roughly 1.3 seconds and pauses before the next, so the movement reads in the wide shots without becoming frantic. Easing keeps motion continuous through cuts. The eyes rotate with the head, while the collar remains fixed at the neck. The antenna and dish support route around the full animated head range; their positions are shared by the render and collision model. The collision model updates the head and eye proxies at each sampled time and measures the animated head and eye surfaces against the antenna and dish rim. The tested minimum gap is greater than 0.05 scene units.

`src/frog/StellarLandmarks.tsx` gives the four featured stars tiny visible centers with broad, soft additive halos and restrained optical flares. Each center is less than 0.5 scene units in radius, while the halo spans 74–84 units, and every star stays more than 100 units from the craft's route. A point light gives the nearby scene a faint color cue. These are fictional spatial landmarks rather than a map of stars near Voyager; real stellar distances and sizes are far beyond this composition's scale.

`src/frog/PlanetaryLandmarks.tsx` draws separate 3D worlds at measured composition positions: a ringed warm gas giant, a cool blue gas giant, a cratered rocky world, a distant gas giant, and gas planets in both side shots. Each planet has a different spin-axis rotation, so its cloud bands or terrain cross the frame at a different angle. The ring plane follows the warm planet's tilted equator, and `flightCollision.ts` applies the same composed rotation when checking the ring's occupied space. Lighting uses world-space normals while the textures follow each planet's local axis. The planets are large, offset from the line of travel, and far enough away to read as background landmarks rather than near misses. The worlds are fictional depth cues in this art-directed flight path; they are not an astronomical map of Voyager's surroundings. Gas cloud bands and storms follow [NASA's description of Jupiter](https://science.nasa.gov/jupiter/jupiter-facts/), the icy/rocky ring structure follows [NASA's Saturn facts](https://science.nasa.gov/saturn/facts/), and the airless rocky craters follow [NASA's Mercury facts](https://science.nasa.gov/mercury/facts/).

`src/frog/flightCollision.ts` checks conservative enclosing volumes for the frog, both banks of every wing layout, spars, dish, mast, and side instrument against each planet, star, and ring. It also checks the camera against every part of the craft and every celestial volume, and checks the moving head against nearby fixed hardware. The tenth shot's viewpoint is at its own lens, so the camera's housing alone is exempt from that viewpoint's collision query; frog, wing, rig mount, planet, and star volumes remain enforced. A separate course-envelope check projects parallel velocity rays forward and backward through every component proxy, including the outer wing panels and moving eyes. Each ray requires at least two scene units of clearance from every solid planet or star, including bodies beyond either end of the filmed route. The ring sheet is checked along the filmed route by the full collision model. The envelope is sampled across all 60 seconds and all craft variants at 120 Hz; the scene throws before rendering if any check fails. Fixed-angle preview cameras are checked at each rendered frame. The test suite also places a planet beyond the filmed route in one wing's path to verify that the wider envelope catches it, injects planets and rings into the visible path, and checks both side-shot occlusions.

`FrogVoyagerMotionBlur` is an optional composition using Remotion's [`<HtmlInCanvasMotionBlur>`](https://www.remotion.dev/docs/motion-blur/html-in-canvas-motion-blur) around the same Three Fiber scene. It renders four fractional-frame samples with a 180-degree shutter (1/60 second at 30 fps). Blur is disabled at the nine hard cuts; in the POV, it affects the 3D camera image while the technical HUD is composited afterward and stays crisp. The Studio preview omits blur for responsive editing. Remotion's [ThreeCanvas guidance](https://www.remotion.dev/docs/three-canvas) calls for frame-driven 3D animation, which the scene already uses. Render a blurred sample with `npx remotion render FrogVoyagerMotionBlur out/frog-motion-blur.mp4 --frames=90-110 --scale=0.5 --timeout=120000 --concurrency=1`. This costs several scene renders per output frame, so the standard `FrogVoyager` composition remains available for faster drafts.

## Portrait cut and social viewing

`FrogVoyagerPortrait` and `FrogVoyagerPortraitMotionBlur` are full 60-second, 1080×1920 compositions. They reuse the landscape cut points, flight, frog attitude, head motion, planets, stars, wide galaxy shot, camera hardware, and VHS POV. `src/frog/portraitCamera.ts` reframes those shared passes with a wider vertical field of view and selected camera pullbacks. The two side orbits retain their moving camera positions. The POV retains the studio lens as its viewpoint while aiming at the blue planet with small movement to keep it centered in the narrower screen.

`src/frog/PortraitCameraHUD.tsx` rearranges the recorded-feed graphics for a phone. A compact circular galactic map, system stream, and recording header occupy the upper central safe area; the tracked planet stays visible beneath them. The minimap is a stylized orientation aid, not a catalog of Voyager's actual nearby stars. The lower signal graph and framing corners are decorative. The clean portrait compositions contain no safe-area markings. Open `FrogVoyagerPortraitSafeArea` in Studio to inspect a conservative social-app UI footprint: 14% top, 35% bottom, and 6% at each side. [Meta's Reels guidance](https://en-gb.facebook.com/business/ads-guide/update/image/instagram-reels/outcome-leads) supplies those guide dimensions; [TikTok notes that its safe area varies with captions and add-ons](https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads?lang=en), and [YouTube's Shorts editor warns when overlays approach unsafe edges](https://support.google.com/youtube/answer/16215842?hl=en-See). Final placement should still be checked in each target app with the intended caption.

The portrait motion-blur composition uses the same four-sample 180° shutter as landscape. Blur pauses on cuts; its POV telemetry stays sharp because the HUD is drawn over the blurred 3D feed. `tests/frogPortraitFraming.test.ts` samples the full route for portrait camera collisions, checks the craft silhouette inside the vertical frame, and checks that the frog and POV planet remain inside the central area used for social viewing.

```bash
npx remotion render FrogVoyagerPortrait out/frog-voyager-portrait.mp4 --codec=h264
npx remotion render FrogVoyagerPortraitMotionBlur out/frog-voyager-portrait-blur.mp4 --codec=h264 --timeout=120000
```

`src/frog/blink.ts` generates slightly varied blink intervals from a fixed seed, about every 3–6 seconds. Each blink closes in 80 ms, pauses briefly, and reopens over 130 ms. The eyeball narrows into its green socket and a shallow green crease appears at closure. Timing uses absolute seconds, so Studio and video renders produce the same blinks.

```bash
npm run test:collisions
npm test
npm run lint
```

For geographical context, [NASA puts Voyager 1 at one light-day from Earth on 18 November 2026](https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/), about 25.9 billion km, well beyond the heliosphere. [NASA describes its outbound path as 35 degrees north of the ecliptic toward Ophiuchus](https://science.nasa.gov/mission/voyager/frequently-asked-questions/). That is still close to the Sun on galactic scales, so the backdrop represents an inside-the-Milky-Way view, not an external view of the spiral galaxy. The luminous flattened band, bright center, and absorbing dust follow the morphology in [ESA's Gaia all-sky map](https://www.esa.int/media/interactive-map-of-the-sky-from-gaia-s-early-data-release-3) and [NASA's central Milky Way image](https://science.nasa.gov/image-article/apod-2009-may-19-sagittarius-and-the-central-milky-way/). The star palette follows [NASA's temperature/color explanation](https://science.nasa.gov/exoplanets/stars/). The sky band is framed artistically and is not aligned to a specific Voyager camera attitude.

```bash
npx remotion still FrogVoyager out/frog-voyager.png --frame=45 --props=presets/frog-voyager-balanced.json
npx remotion render FrogVoyager out/frog-voyager-flight.mp4 --codec=h264
```

## Preview and output

```bash
npm run dev
npx remotion still PlushFrogRig out/frog-wave.png --frame=90
npx remotion still PlushFrogRig out/frog-rest.png --frame=45 --props=presets/frog-rest.json
npx remotion still PlushFrogRig out/frog-spread.png --frame=45 --props=presets/frog-spread.json
npx remotion still PlushFrogRig out/frog-portrait.png --frame=180 --props=presets/frog-portrait60.json
npx remotion still PlushFrogRig out/frog-back.png --frame=45 --props=presets/frog-back.json
npx remotion still PlushFrogRig out/frog-side.png --frame=45 --props=presets/frog-side.json
```

Change `outputWidth`, `outputHeight`, and `outputFps` together in a preset for another format. The shared composition metadata keeps the preview eight seconds long and rounds dimensions to even pixels.

The preview composition also accepts `cameraYaw` in radians; `0` faces the front and `Math.PI` faces the back. This rotates the camera for inspection without changing the reusable frog rig.

For example, `presets/frog-hd60.json` renders the same 3.0-second pose at frame 180 that the default 30 fps composition renders at frame 90.

The three optional `VastSpaceQuietVoid`, `VastSpaceRemoteGalaxy`, and `VastSpaceStellarDrift` compositions offer comparison stills at frame 1032. The main films use a dedicated wide pass immediately before the final POV. That pass uses a distant front-oblique filming camera, a larger sky volume, sparse galaxy accents, and left-to-right screen travel. Radio bursts are suppressed there to keep the empty-space image quiet.

The final flyby's camera rises to a high view from the frog's opposite side before the 18-second cut. The following side track opens close to the frog and low on his left, giving the edit an unambiguous change of scale and angle. A regression test requires more than a 60-degree difference between the two viewing directions.

For portrait flybys, the first two filming cameras stay on fixed world-space tracks as the frog passes and recedes. This avoids the false acceleration caused when the earlier minimum-distance pullback followed him after the pass. The elevated third camera begins farther from the route, so its path remains smooth without entering the pullback zone. Tests check receding distance and camera-speed continuity within every shot; the intentional cuts are excluded from that continuity test.

`public/audio/theme.mp3` supplies the background music for both aspect ratios and their motion-blur versions. `src/frog/FrogVoyagerTimelineScene.tsx` adds it outside the blur sampling tree, trims it to the 60-second composition, plays it at 65% volume, and fades in for 1.5 seconds and out for 2.5 seconds. The source MP3 is retained in Git.
