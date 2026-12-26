# Drone and crane surface review

The December 26 review uses native 1080×1920 start/middle/end captures, source
DOP20 crops, projected ground points and retained-LoD2 building occlusion rays.
It is a survey of visible gaps, not a blanket claim that all 500 m of context have
been modeled. Reproduce the numerical candidate checks with
`node scripts/audit-aerial-surfaces.mjs`; the JSON includes the manually judged
findings separately from the projection/occlusion results.

| Shot | Full-timeline frames inspected | Finding |
| --- | --- | --- |
| West courtyard descent |90,150,240,330,389 in the87s baseline | Circular pavilion, garden and southern verge modeled. The formerly remaining northern strip is completed in the later pass documented below. |
| South courtyard flyby |1980,2055,2129 | Paths, lawns, play areas and completed southern residential parking/paving visible. No additional major road gap identified in these samples. |
| West departure crane |2280,2370,2459 | Modeled west apron/path, entrance and van throughout the sampled lift; no exposed satellite road identified. |

Two apparent northern service-aisle gaps at X130/Z−105 and X160/Z−105 were ruled
out: their projected pixels fall on intervening source roofs (`SG4s`/`SG4u`).
Simply projecting a ground point inside the frame would have produced a false
finding. The western residential forecourt probe X−92/Z63 is also already inside
the existing authored paving band (local outward distance 6.452 m, within 6.4–10.5 m).

The former small context candidate around X158/Z−120 is now authored lawn and a
worn-soil shortcut, with registered formal footpaths. See
[the northern completion evidence](NORTHERN_BACKGROUND.md). The latest native
opening checks use frames45/60/75/105 after the1.5-second hook trim; unchanged
older camera samples map45 frames earlier. The target is partly tree-hidden near
the initial left edge and leaves frame by two seconds into the descent. This
bounded completion does not certify every surface throughout the500m context.

Review artifacts are in `outputs/school-revisions-review/aerial-*-contact.jpg`
and the native frame subdirectories. The pavilion's independent source overlay
and measurements are in `outputs/medi-mobil-audit/`; those confirm its footprint
and vehicle centres, while obscured fixtures remain estimates.
