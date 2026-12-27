# Confirmed campus ground coverage repairs

The repair extends the existing turf and paving into the outdoor source-backed
areas identified by the red/control readback audit. It preserves the original
survey/raster arrays, four open courtyards, existing grass islands, door pads,
sandboxes, paths, fixtures, vegetation and film timing.

The compiled additions contain about 1,057 m² of turf, 547 m² of courtyard slabs
and 205 m² of western service hardstanding. The sports approach's gray source
patch lies in the existing documented southeast lawn bay and is covered with
turf. The verge beside Am Gastronom follows the retained garden boundary and
existing road/parking footprints.

The courtyard outlines use the imported wall-foot coordinates, including their
skew. Independent checks place the source vertices within 0.8 mm of the generated
outlines. This is a model-registration check, not a claim of millimetre site
survey accuracy. Lawn edges hidden by trees, paving sizes and material choices
remain source/photo interpretations. The retained DOP20 overlay and numerical
checks are saved in the local coverage review artifacts.

The rounded bench-grove artifacts had a separate cause: a floor offset of 5 mm
with 14 mm of relief let troughs sink below the DGM. Above-ground undulating
surfaces now retain at least 1 mm clearance, while their peaks and deliberately
below-ground surfaces retain their existing behavior. Sand relief is separate
and unchanged.

The floor meshes clip to the actual DGM triangles. New surface ownership is
resolved before rendering, rather than covering old paving with a second grass
layer. The lowered north access is excluded, and the Aula cellar/west ground
hall cuts remain active. New hard surfaces are registered with the common tree
placement guard.

To regenerate the static polygon data:

```powershell
python -m pip install -r scripts/coverage-requirements.txt
node --no-opt scripts/build-campus-coverage.mjs
```

Set the optional SCHOOL_AUDIT_PYTHON environment variable when the GIS packages
live in a separate Python environment. The Node generator reads current source
geometry and registered owners. Shapely compiles non-overlapping remainders and
constrained triangles into campusCoverageData.ts. Runtime rendering does not
perform these expensive polygon booleans. Tests bind the data to both the source
file hash and the regenerated layout inputs.

Run the diagnostic into its own output directory to retain earlier evidence:

```powershell
node --no-opt scripts/render-coverage-audit.mjs --render --resume --output-dir outputs/campus-coverage-fix/audit-final
python scripts/review-coverage-readbacks.py --directory outputs/campus-coverage-fix/audit-final
```

Source imagery through unmodeled indoor/background areas, intentional joints in
older paving and distant neighborhood context must still be judged separately.
The red detector is not a blanket missing-mesh classifier.

The final paired audit reads 513 sampled frames at 360 × 640, six samples per
second. Original medium-priority peak samples fall from 66,924 to 11,311 marked
pixels at the same frames/rectangles (83.1% fewer). Across the complete audit,
marker pixel-samples fall from 1,578,939 to 634,894. These are screen measurements,
not percentages of land area. The 59 residual screen zones have written manual
judgments, including existing paving joints, distant context and source-backed
background through windows. The audit never hides single-pixel findings.

Seven native UHD preflight stills and a final opening-drone still cover the new
surfaces under the production optical mode. Indexed geometry has no reported
errors; the architectural optical audit reports no overflow of its 16 layers.
The regression suite passes 433 tests, including source ownership, real audited
ground-ray points, terrain clearance, relief troughs and UHD delivery checks.

The export refresh uses chunks 0, 1, 5 and 8–14. The other five interior-only
chunks retain their old bytes. Changed exterior geometry can also affect window
and vehicle reflection probes, so visible-ground-only culling is insufficient
for selecting these chunks.

The 1080p refresh can reuse the validated lossless UHD captures:

```powershell
node --no-opt scripts/render-film-chunks.mjs --composition HalleSchoolMovieFull --output renders/school-movie-full-1080p-coverage.mp4 --width 1080 --height 1920 --changed 0,1,5,8,9,10,11,12,13,14 --capture-frames --architectural-optics --gl angle --concurrency 1 --from-uhd renders/school-movie-full-4k-coverage.mp4 --retain-frames outputs/campus-coverage-fix/retained-hd-frames.json
```

This converts exterior master PNGs one-for-one with Lanczos, then uses the
existing chunk encoder and continuous soundtrack muxer. It does not decode and
recompress the UHD H.264 stream. Five cached interior HD chunks remain untouched.
An explicit retention manifest restores 270 approved native HD interior PNGs
inside mixed chunks 1, 5 and 8. The other 1,395 refreshed frames use the lossless
UHD master. All retained frames are byte-verified, and 30 first/middle/last samples
across the ten changed chunks are separately checked against their declared source.

The first all-derived HD assembly had a measurable sharpness step at frame 900
(30 seconds), where its native aquarium footage met downsampled footage. Retaining
the original interior frames removes that change of rendering method inside the
continuous shot. Only three HD chunks were re-encoded to correct it; the UHD
render was retained. Both resolutions then pass all fourteen chunk-join screens
without temporal, duplicate-frame or sharpness-jump flags.

Each chunk records its actual source method, source chunk hash and any retained
native frame hashes. The `--retain-frames` JSON contains the matching composition,
renderingVariant, width, height, fps and frameCount; a sourceVideoSha256 for the
approved old delivery; and a frames array of frame number, immutable PNG file
path and sha256. Save those unchanged native PNGs before deriving the new output.
Mismatched timing, optics, dimensions, duplicate/out-of-range indices or changed
PNG hashes fail validation. Retention is an explicit choice for unchanged scenes,
not an automatic assumption that an old frame remains appropriate after an edit.

The implementation follows Three.js
[buffer geometry](https://threejs.org/docs/pages/BufferGeometry.html) and
[material](https://threejs.org/docs/pages/Material.html) APIs and Remotion's
[frame capture](https://www.remotion.dev/docs/renderer/render-frames).
The geometry/clearance checks also account for the finite depth precision
described by [NVIDIA](https://developer.nvidia.com/blog/visualizing-depth-precision/);
raising output resolution is not a substitute for fitting adjacent surfaces.
