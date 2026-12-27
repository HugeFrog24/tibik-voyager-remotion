Seven editable school cover studies, 2026-12-27. Each exports a native **1080 × 1920 (9:16) PNG** and uses only the words **LBZ / HALLE**. The characters and facade come from this project's existing models. These are deliberately framed poster compositions rather than crops of the movie.

**Selected: 06 · Yellow collage.** All seven native PNGs are retained in the versioned [cover library](public/school-covers/README.md), together with a hash manifest and this reproducible generator. The selected [06 PNG](public/school-covers/06-yellow-collage.png) uses a lower free-hand pose to separate the glove from the braid in its tilted stage photograph. That poster pose is independent of the movie rig. All seven designs were regenerated after the wider campus-ground coverage repair, with seven fresh byte-identical layout replays. Their framing and character poses are retained; the stairs and performer were also inspected in the actual 180-pixel selected cover. The current [coverage delivery report](reports/campus-coverage-fix-2026-12-27.json) records the new hashes. The source manifest now includes the added ground layer and its compiled data.

| Study | Intention | PNG | Studio |
| --- | --- | --- | --- |
| 01 · Facade | Recognizable mural and entrance stairs, with waving Tibik in the foreground. Strongest direct school identification. | [Facade](renders/school-covers/facade-1080x1920.png) | [HalleSchoolCoverFacade](http://localhost:3000/HalleSchoolCoverFacade) |
| 02 · Map | A simplified actual campus footprint with a locator and Tibik. Strong graphic alternative. | [Map](renders/school-covers/map-1080x1920.png) | [HalleSchoolCoverMap](http://localhost:3000/HalleSchoolCoverMap) |
| 03 · Portrait | Large friendly Tibik portrait against yellow, with a tilted school landmark card. Strongest character emphasis. | [Portrait](renders/school-covers/portrait-1080x1920.png) | [HalleSchoolCoverPortrait](http://localhost:3000/HalleSchoolCoverPortrait) |
| 04 · Collage | Diagonal school/Tibik and cape-performer panels. The stage view is a tight left-side head/shoulders view from below, with a slight Dutch tilt under the existing colored beams. | [Collage](renders/school-covers/collage-1080x1920.png) | [HalleSchoolCoverCollage](http://localhost:3000/HalleSchoolCoverCollage) |
| 05 · Remix | The Portrait's yellow flyer colors, large Tibik, a school landmark card and a rectangular performer-on-stage photo sticker over a teal accent. | [Remix](renders/school-covers/remix-1080x1920.png) | [HalleSchoolCoverRemix](http://localhost:3000/HalleSchoolCoverRemix) |
| 06 · Yellow collage | The broad facade/stage panels of 04, with yellow paper, navy typography, a cream separator and restrained Tibik outline. | [Yellow collage](renders/school-covers/yellow-collage-1080x1920.png) | [HalleSchoolCoverYellowCollage](http://localhost:3000/HalleSchoolCoverYellowCollage) |
| 07 · Photo prints | Two large overlapping cream-bordered scene photographs, tilted +2° and −3°, with Tibik overlapping their left edges. | [Photo prints](renders/school-covers/photo-prints-1080x1920.png) | [HalleSchoolCoverPhotoPrints](http://localhost:3000/HalleSchoolCoverPhotoPrints) |

[Comparison with actual 180-pixel previews](renders/school-covers/comparison.png) · [Grayscale comparison](renders/school-covers/comparison-grayscale.png) · [Render manifest](renders/school-covers/manifest.json) · [Readability measurements](renders/school-covers/readability.json)

[06 and 07 side by side, including actual mobile previews](renders/school-covers/hybrids-comparison.png) · [180-pixel mobile pair](renders/school-covers/hybrids-mobile.png)

The seven cover compositions live under **Halle / Movie / Covers** in Studio. Three reusable asset compositions live in its Assets subfolder. Movie composition IDs, inspection labels, timing, cameras and character poses are retained. The shared North entrance grass coverage is reflected in the refreshed facade plates and targeted movie export chunks.

To reproduce the covers using the bundled font and committed image plates:

```sh
npm run covers:render
npm run covers:review
npm run covers:archive
```

The review command requires Python with Pillow. The render command writes all seven PNGs, starts independent fresh Chromium captures to compare each result, and records source, font, plate and output SHA-256 hashes in the manifest. No network request or generative image model is required for reproduction.

To refresh an underlying 3D plate after changing its model, pose, lighting or camera:

```sh
npm run covers:render -- --refresh-stage
npm run covers:render -- --refresh-selected-stage
npm run covers:render -- --refresh-facade
npm run covers:render -- --refresh-collage-facade
npm run covers:render -- --refresh-assets
npm run covers:review
```

The frozen plates support inexpensive layout iteration. A 3D refresh still uses the actual rig and scene; exact pixels may differ across GPU, browser or dependency versions. The seven final layout captures were byte-identical across independent fresh browsers on the tested renderer. The manifest records those versions and hashes.

Edit [SchoolCovers.tsx](src/covers/SchoolCovers.tsx) for literal editable text, colors, image positions and clipping. The typeface is locally bundled Atkinson Hyperlegible Bold, with its SIL Open Font License in [FONT-LICENSE.txt](public/thumbnail-assets/FONT-LICENSE.txt). [SchoolCoverAssets.tsx](src/covers/SchoolCoverAssets.tsx) defines the dedicated 3D camera and lighting plates. Tibik uses a fixed wave pose at 1.8 seconds. The Aula performer uses the existing stage rig and microphone at 2.2 seconds with the school lighting time fixed to 13:00. Only selected option 06 uses `stage-selected.png`, frozen at 8.2 seconds: this repeats the original root position while lowering the free hand. The other stage covers retain their original plate. `--refresh-selected-stage` refreshes only that dedicated plate; the movie's rig and animation are not edited.

The stage camera is 1.05 m above the audience floor, below the performer's face, 1.85 m forward of the performer and 0.85 m toward the performer's left. The performer faces local −Z, so that left-side camera offset is local +X. It aims at height 1.95 m, uses a 40.5° vertical field of view and rolls −0.24 radians (about −13.8°). This widens the preceding 35° close-up slightly and increases its earlier −6.3° tilt while keeping the upward concert perspective. Neither Aula movie camera is changed.

The facade plate uses camera height 10.8 m in project coordinates, target height 10.6 m, distance 18 m and a 44° vertical field of view. Lowering the camera and its aim, together with the closer position and narrower lens, removes much of the earlier sky and enlarges the entrance stairs. The first layout puts Tibik left of the stairs, and the collage fits the facade inside a shorter panel so its diagonal seam preserves more of the approach.

The collage has its own `facade-collage.png` plate, generated by the same facade component with `fieldOfView: 50` and `azimuth: 155`. Its 25° oblique view reveals the protruding entrance/mural block and stair depth while preserving the low camera and entrance aim. The frontal 44° plate used in studies 01 and 03 is retained. The collage's Tibik layer stays at left −58, top 610, width 470 and height 627 pixels; reframing the background does not resize or move him. The renderer passes explicit input props to both composition selection and still capture and records the two facade cameras separately in the manifest.

Study 05 is an additional template, preserving study 03. It reuses the same Tibik asset, oblique school plate and performer-on-stage plate. The second sticker is a rectangular scene photo with the actual performer, microphone, ribbed stage backdrop and colored beams retained. A cream border, a −6° card tilt, shadow and teal accent give it the flyer treatment. The Tibik remains a large outlined foreground character.

Studies 06 and 07 are separately authored in [SchoolCoverHybrids.tsx](src/covers/SchoolCoverHybrids.tsx). Both reuse the same facade plates, font and exact Tibik image as 04. His image layer remains left −58, top 610, width 470 and height 627 pixels in both templates. Option 06 retains 04's diagonal panel geometry and its separately frozen lower-hand stage pose; option 07 uses two wide photo prints so the stairs are above their overlap and the performer stays unobstructed in the lower print. Source-authored image layers and titles remain independently selectable in Studio. Options 01–05 remain available, with current output hashes in the cover-library manifest.

An actual-pixel comparison of the two facade source plates measures top-connected sky at 31.0% before and 9.5% after. The central sky strip shrinks from 343 to 56 pixels in the 1100-pixel-high plate. [Framing measurements](renders/school-covers/framing.json) describe the method; the composition and the unobstructed stairs were also inspected in the final cover PNGs and the live Studio preview.

The map generator [prepare-school-cover-map.mjs](scripts/prepare-school-cover-map.mjs) reads the retained project scene data. Its 25 LoD2 ground footprints and 13 road ways share the same coordinates as the school model; the highlighted school retains its four courtyard holes. Color, road widths and the locator are diagrammatic. This is not a new survey or a satellite screenshot. Provenance and source IDs are in [map-source.json](public/thumbnail-assets/map-source.json). Source credit: GeoBasis-DE / LVermGeo ST, dl-de/by-2-0; OpenStreetMap contributors, ODbL.

Mobile review uses actual rendered PNGs at 180 × 320, plus grayscale and an optional central 3:4 crop stress test. The two labels remain unobstructed in the reviewed designs. Their authored solid-panel contrast exceeds 9.7:1, and the smallest measured letter height is at least 12 pixels in the 180-pixel-wide preview. These checks support legibility; they do not certify every viewer's accessibility needs or any platform's changing crop behavior. Important text stays inside the central 240–1680 vertical pixel band of the original 9:16 design.

The earlier thumbnail-only validation is retained in [school-covers-2026-12-27.json](reports/school-covers-2026-12-27.json) and the [release audit](reports/school-cover-release-2026-12-27.json). The later [North entrance coverage refresh](reports/north-entrance-verge-2026-12-27.json) records the updated movie and cover hashes. The composition preservation test retains every captured original default value. Each cover refresh verifies seven independent layout replays and records the actual source, font, plate and PNG hashes in the current library manifest.

`npm run test:release` runs the full numerical suite in Node's interpreter mode using the existing TypeScript compiler through a test-only [module loading hook](scripts/lib/register-test-typescript.mjs). This avoids the native access violations observed on this Windows machine without skipping assertions, weakening tolerances or changing production compilation. `npm run lint` and the audit TypeScript check remain separate type-check gates. The approach follows Node's [synchronous module hooks](https://nodejs.org/api/module.html#moduleregisterhooksoptions) and TypeScript's [compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API).

Camera and still-export behavior were checked against the official [Three.js PerspectiveCamera reference](https://threejs.org/docs/pages/PerspectiveCamera.html) and [Remotion renderStill reference](https://www.remotion.dev/docs/renderer/render-still). The user's later render cleanup moved obsolete cover drafts, including `before-camera-refinement/`, to the Windows Recycle Bin. All seven current designs, their mobile/review outputs and the reproducible generator remain available. See the [cleanup manifest](reports/render-cleanup-2026-12-27.json).
