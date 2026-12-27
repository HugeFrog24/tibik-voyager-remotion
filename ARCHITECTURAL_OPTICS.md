# Architectural and stationary optics pass

This is a separately selected render mode, `--architectural-optics`. It covers
physical transmissive building panes and stationary glass, existing opaque
stationary shadow casters, and local reflections on glass and metallic panels.
It is included in the validated 85.5-second
[optical-mode UHD export](renders/school-movie-full-4k.mp4).
The [1080p delivery](renders/school-movie-full.mp4) retains native interior chunks
and uses lossless UHD-derived exterior frames. See the
[latest selective refresh](reports/school-departure-export-2026-12-27.json) and
[preceding optical review](SCHOOL_MOVIE_OPTICAL_REVIEW_2026-12-27.md).
The user recycled superseded full movies and redundant `-optics` aliases;
all partial chunk caches remain preserved. See the
[cleanup manifest](reports/full-movie-cleanup-2026-12-27.json).

## Rendering policy

- Preserve source apertures, indices, world/instance transforms and visible glass
  materials. Existing opaque stationary casters use explicit two-sided shadow
  depth. Unnamed fixtures are included; characters, foliage and alpha masks keep
  their existing policies. `Street` is not classified as `tree`.
- Use sixteen depth-ordered, deterministic direct-sun transmission layers. Each
  interface event applies linear RGB Fresnel/Beer–Lambert attenuation. Closed
  pane volumes contribute their entry surface once; open sheets work from either
  direction. Per-instance tint is retained. Ordinary opaque PCF shadows remain.
- Compare depths before interpolating transmitted energy. The receiver uses the
  actual sun projection and normal/depth bias. A seventeenth peel detects insufficient
  layer capacity; an overflow rejects the export instead of silently truncating.
- Keep opaque mirrors and reflective metal present in local cubemap captures.
  Capture materials use the sky environment rather than the previous local probe,
  so the approximation has no previous-frame reflection feedback. Final visible
  glass retains its physical material. Captures use linear HDR and clear each face.
- Refresh the incident sun direction and shadow projection for every requested
  frame. Reapply receiver hooks when inline React material props replace them.
  The latter caused the first-frame/later-seek tint discrepancy: the atlas itself
  was identical, while a later React update had removed the receiver shader hook.

The mode requires WebGL2 and `EXT_color_buffer_float`. Two float texture arrays
store the layers at 1024²; this adds roughly 288 MiB of color attachments plus
depth attachments. Multi-material transmissive draws must first be split; they
are rejected explicitly. Vehicle glazing retains the separately verified fleet
policy. Opacity-based aquarium overlays and effects are not silently reclassified
as physical volumes. The full inventory is in OPTICAL_SURFACES.md.

## Verification

`npm run test:architectural-optics` compares 30 continuous entrance frames with a
sparse seek history, using the bundled browser. The initial
[pilot proof](reports/architectural-optics-2026-12-27.json) used 540×960 and eight
layers; it is retained as historical evidence. The completed UHD movie now has
111 independent native pixel comparisons, 30 production/reflection comparisons
and 99 runtime geometry observations. The latter cover finite positions, valid
indices and native 2160×3840 buffers, including a scene with 11.20 million vertices
and 14.55 million indices. See the current full-movie review linked above.

The controlled 640×480 linear-output fixture checks clear light, one and two
panes, an opaque front-facing blocker, a receiver above the pane, a closed-volume
entry and changing sunlight. The single/double samples are RGB (12,31,56)/(2,16,51),
against clear (61,61,61); the opaque control is black. Repeating the baseline and
changing seek history preserve the PNG pixels. The current sixteen-layer fixture
supports nine panes and rejects the seventeen-layer overflow control. Unit tests
also cover independent CPU ray intersections, topology and React hook replacement.

The first production optical export exposed a capacity limit that the sparse
pilot views had missed: the aquarium's light frustum includes stacked building
window instances, with a few pixels requiring more than eight interfaces. The
guard rejected that capture. Capacity was raised to sixteen without changing
attenuation, geometry or visible materials. All 270 aquarium frames then passed
the capacity guard at the same 1024² light-map resolution. The fixture now also
includes a supported nine-pane case and a rejected seventeen-pane case. The
eight-layer measurements in the original release proof are historical pilot
results, rather than evidence for the expanded production capacity. The
[capacity correction proof](reports/architectural-capacity-2026-12-27.json)
records the expanded fixture and eighteen pixel-identical native compatibility
captures. The final UHD review has 111/111 pixel-identical independent samples
and 30/30 exact continuous reflection samples.

Shader compile/link errors now reject a captured pass even when image files were
produced. The mode has a distinct chunk cache/signature and rejects old-mode seed
footage. The initial optical export needs new-mode chunks; later small changes
can again refresh only explicitly selected chunks. No existing completed render
progress is discarded.

Example for the optical-mode export:

```powershell
npm run render:chunks -- --composition HalleSchoolMovieFull --width 2160 --height 3840 --gl angle --concurrency 1 --capture-frames --architectural-optics --output renders/school-movie-full-4k.mp4
```

## Guidance and limits

[Remotion ThreeCanvas](https://www.remotion.dev/docs/three-canvas) requires
frame-derived animation; no elapsed playback clock or accumulated samples are
used. [Three's renderer](https://threejs.org/docs/pages/WebGLRenderer.html) provides
the render targets and shader-error checks. Its
[physical material](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)
defines visible transmission and absorption; its
[material shadow side](https://threejs.org/docs/pages/Material.html) is a separate
policy from visible face culling. The
[OpenGL culling reference](https://registry.khronos.org/OpenGL-Refpages/gl4/html/glCullFace.xhtml)
explains front/back face selection.

NVIDIA's [shadow-content guidance](https://developer.nvidia.com/blog/fixing-ray-traced-shadow-content-issues-with-rtx-dev/)
distinguishes occlusion direction, single-sided geometry and translucent shadow
policy. Its [PCF discussion](https://developer.nvidia.com/gpugems/gpugems/part-ii-lighting-and-shadows/chapter-11-shadow-map-antialiasing)
supports comparison-before-filtering, and the
[colored-shadow research](https://research.nvidia.com/sites/default/files/pubs/2011-02_Colored-Stochastic-Shadow/McGuireI3D11Shadows.pdf)
describes multiplicative colored transmission. These sources guide the design;
the project-specific tests supply its validation.

This renderer still uses raster shadow maps, thin-slab parallel transmission and
a local cubemap approximation. It is not RTX/path tracing, refractive caustics,
multi-bounce global illumination or per-pane parallax. Depth-layer resolution and
the finite layer budget remain limits. Do not equate this implementation with a complete
physical simulation of all interiors or every reflective object in the city.
