# Satellite coverage readback audit

The original [2026-12-27 review](reports/coverage-readbacks-2026-12-27.json)
identified the confirmed setback, courtyard and perimeter/sports omissions.
The subsequent [ground repairs](CAMPUS_GROUND_COVERAGE.md) add existing turf and
paving without changing source survey geometry or film timing.

The [post-repair review](outputs/campus-coverage-fix/audit-final/review.html)
contains 513 paired samples and 59 individually judged screen zones, with a
[red proxy](outputs/campus-coverage-fix/audit-final/red.mp4),
[control proxy](outputs/campus-coverage-fix/audit-final/control.mp4) and all raw
lossless pixel masks. The original medium-priority peak samples retain 11,311
marker pixels versus 66,924 before repair, an 83.1% reduction at the same frames
and screen rectangles. This is not a percentage of campus area modeled.

The repaired broad ground areas stay opaque in the marker pass. Remaining
markers include existing paving joints, source background through window bands,
distant roofs and residential context beyond the detailed campus. The total
marker pixel-samples fell from 1,578,939 to 634,894. These residuals are retained
and individually described; this audit does not certify complete world coverage.
All nine contact sheets were inspected, rather than automatically treating
detector flags as holes. The original evidence is retained in
`outputs/coverage-readback/` for before/after comparison.

This diagnostic marks the source orthophoto on DGM terrain and imagery-backed
context roofs. It does not mark modeled paving, grass, vehicles, mural/sign
textures or other red objects. A red region means exposed source imagery; it
does not automatically mean an erroneous hole. Distant context and intentional
coverage limits need individual review.

```powershell
node --no-opt scripts/render-coverage-audit.mjs --steady
node --no-opt scripts/render-coverage-audit.mjs --render --resume
python scripts/review-coverage-readbacks.py
```

The paired control/red passes use identical cameras, geometry, animation,
clipping and clouds. Both disable dynamic reflections and shadow maps to bound
cost. Normal movie renders retain their approved optical settings. The input
prop `__aerialCoverageAudit` accepts `control` or `red`; absent or unrecognized
values leave normal rendering intact.

Output is isolated in `outputs/coverage-readback/`. `control.mp4` and `red.mp4`
are silent 360 × 640 review proxies for the full 85.5-second film. Six samples
per second come from every fifth original 30 fps frame; animation is never
retimed. Isolated interior scenes have no source orthophoto in their render
graph, so their two proxy tracks use identical downscaled production frames.

The detector reads the lossless PNG pixels before video encoding. It requires
new red dominance relative to the matched control, rather than thresholding
ordinary red props. `readbacks.json` records every sampled timestamp and every
connected component, including single pixels. Raw masks remain in `masks/`.
Peak comparisons in twelve screen zones per shot provide review crops and
contact sheets; a screen zone can contain several physical surfaces. Every
flagged zone needs a written judgment rather than an automatic pass/fail.

The masks retain red values of at least 55, dominance over green/blue of at
least 24, an increase in dominance of at least 18 and an absolute RGB change of
at least 16 levels. Tests cover unchanged red props, dark and cloud-veiled
markers, signed arithmetic and isolated pixels. Thresholds, sampling and the
reduced optical pass can miss very faint/subpixel surfaces or briefly exposed
areas between samples. These are coverage checks, not flicker, alignment,
reflection or complete geometry certification.

The renderer uses Remotion's supported
[input props](https://www.remotion.dev/docs/get-input-props) and bundled-browser
frame capture. The one-pixel marker uses Three.js
[DataTexture](https://threejs.org/docs/pages/DataTexture.html), preserving the
existing geometry and terrain clipping shaders. Completed passes can be reused
after a browser transport failure only when their configuration signature and
requested frame list match.
