# School movie verification — 26 December 2026

This is the historical87-second export record for the source commit below.
The current85.5-second export is documented in
[the newer verification](SCHOOL_MOVIE_REVIEW_85P5_2026-12-26.md).
The older MP4 is retained locally as `renders/school-movie-full-87s-20261226.mp4`.

The consolidated export is **87 seconds, 1080 × 1920, 30 fps, 2610 frames**.
Part 1 remains 34 seconds and Part 2 is 53 seconds. The final file is
`renders/school-movie-full.mp4`, rendered with Remotion's bundled browser,
ANGLE and the existing six-second chunk exporter.

Source checked: `37e05df6a6cfa048ba7060c0954d23ab35533cbe`.
Movie SHA-256: `a4dafdc1ce1572a758b71c3da6975d17ce7088f8193283c8f31a7fa2ccfd8887`.
The adjacent export JSON records frame ranges, reused chunks and the audio mix.
Local verification artifacts are under `outputs/school-revisions-review/`;
generated media, source evidence and private references remain untracked.

## Western sandbox revision

The two western playground sand areas now have four straight timber sides and
right-angle corners. Their boundaries use the extremal bounds of the retained
image registrations: north X −54.4…−37.6 / Z 8.2…25.8, south X −54.6…−37.8 /
Z 28.8…37.8 metres. The three-metre grass separation, equipment and shade sail
remain. The uneven, independently seeded sand relief is retained. Terrain-fitted
timber sections overlap to close joints. This is a requested footprint revision,
not a claim that the original satellite outline was rectangular.

The actual rendered yard view is
`western-rectangles-final/element-0.png`; both rectangular areas were visually
checked. See also [the sand inventory](SCHOOL_SAND_INVENTORY.md).

## Frame independence and motion

Independent native-resolution captures cover 75 frames, including every shot
and chunk boundary and selected motion extremes. **70 match the cached native
PNGs byte for byte.** Five have small GPU edge differences: frame 137 at a crow,
1020/1040/1079 at foliage/refraction edges behind entrance glazing, and 1080 at
a rice edge. Enlarged crops were reviewed, rather than calling these identical.
The largest mean channel difference is 0.000444 on a 0–255 scale; at most 12
pixels in a frame differ by more than 24 levels. Evidence:
`final-native-proof.json`, `minor-native-contact.jpg`.

This process exposed a real arrival reflection-history defect. EffectComposer
disables automatic clearing, so a reused cube face could retain color/depth
from an earlier probe capture. Arrival capture now explicitly clears those
buffers and restores renderer state afterward. The existing GPU regression was
strengthened: native frames 360 and 389 must match after continuous and sparse
seek histories. Both hashes match exactly on ANGLE. Reproduce with
`npm run test:school-reflections`; evidence is `reflection-fixed-proof/proof.json`.

The final all-frame RGB/audio findings are recorded in `review87.json` and
`full-quality.json`. The screen combines native decoded hashes/timestamps with
270 × 480 optical-flow triplets. Candidate flashes are reviewed against actual
camera-plane reprojection, animated crow triangles and authored drum-impact
geometry. Injected plane flashes serve as positive controls. This is evidence
against broad flicker, duplicate frames and motion discontinuities; it cannot
prove the absence of all subpixel shimmer or judge every aesthetic choice.

The completed scan finds zero duplicate frames, zero motion-spike candidates
and a maximum timestamp error of 0.000000667 seconds. All 29 raw flash candidates
were individually classified: 21 camera/plane reprojection events, seven actual
crow occlusions and one authored puff/hand impact. All three injected plane-flash
controls are detected. No candidate remains unexplained in this screen.

## Cloud visibility

All 2610 frames were checked with a sky/cloud field diagnostic. The entire
180-frame departure was additionally checked using original physical glazing
and local reflection cubemaps. The earlier geometric mask discarded glass and
found clear rays; the optical pass narrowed the real coverage hole to 20 frames.
A departure-only distant mist bank now fills those rays. It is fixed in world
space, starts 600 metres away, stays beyond the surveyed foreground and has a
maximum opacity of 0.32. The original high-cloud shader and density field are
byte-identical in other shots. This is authored weather, not a reconstruction
of measured historical weather.

The combined field check finds sky contribution in **1469 frames**, with **no
missing-cloud frames**. The minimum cloud share of detected sky pixels is 25%.
Zero-cloud controls correctly fail wherever sky contributes; a control without
sky is correctly inapplicable. Diagnostic thresholds were not relaxed.
Natural departure frames 2280, 2339, 2414 and 2459 were also visually reviewed.

The diagnostic uses Vulkan to isolate field transport; the natural film and
independent native replay use ANGLE. Analytic diagnostic lights are zeroed, and
field masks are 270 × 480. This does not certify that every tiny reflected sky
pixel contains a recognizable cloud. Evidence: `cloud-optical87/verified-coverage.json`,
its `method.json`, retained earlier failure masks and no-cloud controls.

## Audio and chunk reuse

The only enabled final-export source is the supplied `audio/school-theme.mp3`.
Other ambience, bells and drum effects remain in the project, muted. The music
runs continuously across shots/chunks and fades over 85–87 seconds; there are
no provisional inter-part pickups in this consolidated export. The AAC decode
is compared with an independently decoded source mix at 48 kHz, including each
editorial cut and chunk joint. Numerical audio findings are in `review87.json`.
The decode contains 4,176,000 stereo sample frames, peak amplitude 0.603, source
correlation 0.99949 and 29.93 dB reference SNR. There are zero unexpected silent
10-ms windows; the largest joint sample-step residual is 0.00620, below 0.03.

The last mist correction refreshes chunks 12 and 13 only. The other **13 chunk
files retain identical SHA-256 hashes**. All **2250 decoded frames outside the
refreshed chunks** retain their preceding-export hashes. Within refreshed chunks,
207 decoded frames differ, from 2253 through 2459; H.264 rate decisions can also
change preceding frames in a re-encoded chunk. Evidence:
`final-cache-reuse-proof.json`, `pre-cloud-bank.framemd5`, `post-cloud-bank.framemd5`.

## Source checks and clean clone

All **388 geometry/animation regression tests pass** under Node 24.12 with
`--jitless` (`npm run test:reference`). Types, lint, strict unused-code checks,
dependency boundaries and publication checks pass. No geometry tolerance was
relaxed. A normal parallel Node run intermittently failed a dining contact
assertion that passed on focused rerun; a Node 22 control crashed inside V8.
The reference mode avoids that observed host optimizer instability, while the
separate reflection check exercises actual GPU rendering.

A genuine isolated `git clone --no-hardlinks` in a separate temporary checkout
was advanced to the checked source commit. It has separate `node_modules`, with 427 packages from
`npm ci`. Reference tests pass **386/388 with two expected private-evidence
skips**, production bundling succeeds, and its Studio starts at port 38001
(HTTP 200). npm audit reports **zero vulnerabilities**. No private reference
frames were copied into the clone. This confirms install/build/test/Studio
startup; final native media was reviewed in the primary checkout.

## Survey evidence and remaining limits

The Medi mobil pavilion and southern residential frontage were inspected in
Street View and aligned against registered orthophotos. The pavilion's maximum
independent roof-edge discrepancy is 0.181 metres, within about 0.4 metres of
image interpretation uncertainty. Its 50 roof ribs are independently supported
by the radial image pattern. Shared vehicle geometry, slim seals and existing
northern vehicle poses remain unchanged; only a Caddy dimension preset is added.
Hidden western fixtures and mixed-date parking identities remain estimates.
See [Medi mobil](MEDI_MOBIL.md) and [the frontage survey](RESIDENTIAL_FRONTAGE.md).

Each of the fifteen shots received an individual visual color judgment; only
the previously dull swing shot gets a scoped fill. There is no blanket grade.
The cream rice and tomato-red sauce remain distinct from the white plate and
golden Schnitzel. The close dining camera retains 0.87–0.90 metres of posed head
clearance with its original angular pan.

The drone/crane sweep retains one small northern background strip near local
X158/Z−120 as a follow-up: it still uses base imagery, is partly tree-hidden near
the opening edge and leaves frame by two seconds into the descent. No additional
major road gap was identified in the sampled flyby/departure views. See
[the aerial surface review](AERIAL_SURFACE_REVIEW.md). The neighborhood is not
claimed to be completely modeled throughout its entire 500-metre context.
