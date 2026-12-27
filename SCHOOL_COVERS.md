Four editable school cover studies, 2026-12-27. Each exports a native **1080 × 1920 (9:16) PNG** and uses only the words **LBZ / HALLE**. The characters and facade come from this project's existing models. These are deliberately framed poster compositions rather than crops of the movie.

| Study | Intention | PNG | Studio |
| --- | --- | --- | --- |
| 01 · Facade | Recognizable mural and entrance stairs, with waving Tibik in the foreground. Strongest direct school identification. | [Facade](renders/school-covers/facade-1080x1920.png) | [HalleSchoolCoverFacade](http://localhost:3000/HalleSchoolCoverFacade) |
| 02 · Map | A simplified actual campus footprint with a locator and Tibik. Strong graphic alternative. | [Map](renders/school-covers/map-1080x1920.png) | [HalleSchoolCoverMap](http://localhost:3000/HalleSchoolCoverMap) |
| 03 · Portrait | Large friendly Tibik portrait against yellow, with a tilted school landmark card. Strongest character emphasis. | [Portrait](renders/school-covers/portrait-1080x1920.png) | [HalleSchoolCoverPortrait](http://localhost:3000/HalleSchoolCoverPortrait) |
| 04 · Collage | Diagonal school/Tibik and cape-performer panels. The stage view is a tight left-side head/shoulders view from below, with a slight Dutch tilt under the existing colored beams. | [Collage](renders/school-covers/collage-1080x1920.png) | [HalleSchoolCoverCollage](http://localhost:3000/HalleSchoolCoverCollage) |

[Comparison with actual 180-pixel previews](renders/school-covers/comparison.png) · [Grayscale comparison](renders/school-covers/comparison-grayscale.png) · [Render manifest](renders/school-covers/manifest.json) · [Readability measurements](renders/school-covers/readability.json)

The seven new Still compositions live under **Halle / Movie / Covers** in Studio. The three asset stills live in its Assets subfolder. Existing movie compositions, inspection labels, timing, models and delivered movie files are unchanged.

To reproduce the covers using the bundled font and committed image plates:

```sh
npm run covers:render
npm run covers:review
```

The review command requires Python with Pillow. The render command writes all four PNGs, starts independent fresh Chromium captures to compare each result, and records source, font, plate and output SHA-256 hashes in the manifest. No network request or generative image model is required for reproduction.

To refresh an underlying 3D plate after changing its model, pose, lighting or camera:

```sh
npm run covers:render -- --refresh-stage
npm run covers:render -- --refresh-facade
npm run covers:render -- --refresh-assets
npm run covers:review
```

The frozen plates support inexpensive layout iteration. A 3D refresh still uses the actual rig and scene; exact pixels may differ across GPU, browser or dependency versions. The four final layout captures were byte-identical across independent fresh browsers on the tested renderer. The manifest records those versions and hashes.

Edit [SchoolCovers.tsx](src/covers/SchoolCovers.tsx) for literal editable text, colors, image positions and clipping. The typeface is locally bundled Atkinson Hyperlegible Bold, with its SIL Open Font License in [FONT-LICENSE.txt](public/thumbnail-assets/FONT-LICENSE.txt). [SchoolCoverAssets.tsx](src/covers/SchoolCoverAssets.tsx) defines the dedicated 3D camera and lighting plates. Tibik uses a fixed wave pose at 1.8 seconds. The Aula performer uses the existing stage rig and microphone at 2.2 seconds with the school lighting time fixed to 13:00.

The stage camera is 1.05 m above the audience floor, below the performer's face, 1.85 m forward of the performer and 0.85 m toward the performer's left. The performer faces local −Z, so that left-side camera offset is local +X. It aims at height 1.95 m, uses a 35° vertical field of view and rolls −0.11 radians (about −6.3°). The closer camera and narrower lens emphasize the head and shoulders while keeping the upward concert perspective. Neither Aula movie camera is changed.

The facade plate uses camera height 10.8 m in project coordinates, target height 10.6 m, distance 18 m and a 44° vertical field of view. Lowering the camera and its aim, together with the closer position and narrower lens, removes much of the earlier sky and enlarges the entrance stairs. The first layout puts Tibik left of the stairs, and the collage fits the facade inside a shorter panel so its diagonal seam preserves more of the approach.

An actual-pixel comparison of the two facade source plates measures top-connected sky at 31.0% before and 9.5% after. The central sky strip shrinks from 343 to 56 pixels in the 1100-pixel-high plate. [Framing measurements](renders/school-covers/framing.json) describe the method; the composition and the unobstructed stairs were also inspected in the final cover PNGs and the live Studio preview.

The map generator [prepare-school-cover-map.mjs](scripts/prepare-school-cover-map.mjs) reads the retained project scene data. Its 25 LoD2 ground footprints and 13 road ways share the same coordinates as the school model; the highlighted school retains its four courtyard holes. Color, road widths and the locator are diagrammatic. This is not a new survey or a satellite screenshot. Provenance and source IDs are in [map-source.json](public/thumbnail-assets/map-source.json). Source credit: GeoBasis-DE / LVermGeo ST, dl-de/by-2-0; OpenStreetMap contributors, ODbL.

Mobile review uses actual rendered PNGs at 180 × 320, plus grayscale and an optional central 3:4 crop stress test. The two labels remain unobstructed in the reviewed designs. Their authored solid-panel contrast exceeds 9.7:1, and the smallest measured letter height is at least 12 pixels in the 180-pixel-wide preview. These checks support legibility; they do not certify every viewer's accessibility needs or any platform's changing crop behavior. Important text stays inside the central 240–1680 vertical pixel band of the original 9:16 design.

Validation records are in [school-covers-2026-12-27.json](reports/school-covers-2026-12-27.json). The existing composition preservation test explicitly admits the seven new stills while retaining every captured original default value. The preserved 4K and 1080p movie files were compared to their delivery hashes after this work.

Camera and still-export behavior were checked against the official [Three.js PerspectiveCamera reference](https://threejs.org/docs/pages/PerspectiveCamera.html) and [Remotion renderStill reference](https://www.remotion.dev/docs/renderer/render-still). The previous cover revision is retained locally in `renders/school-covers/before-camera-refinement/` for comparison.
