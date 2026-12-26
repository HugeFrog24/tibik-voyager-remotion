# Tree planting invariant

All live trunks render through `FoliagePlants` and `checkedPlanting`. Its provider requires the scene's surface catalogue. An invalid tree throws with its ID, position and conflicting surface; it is never silently hidden or randomly relocated.

The entire root disk must fit a known grass/dirt polygon. The radius is the maximum root flare measured across the four pinned bark variants and three LODs, scaled by crown radius, plus an 8 cm soil margin. Canopies may overhang paths. Unknown land cover is rejected. Outdoor root elevation must also match the source terrain within 10 cm, accommodating retained rounded/bilinear source samples. This pass covers trees; the separate leaf-only shrub instances retain their existing placement rules.

Hard surfaces take precedence: modeled paving, sports surfaces, sand play areas, building roof footprints (courtyard holes preserved), parking, roads, kerbs, entrance stairs and the Aula terrace. The existing lawn-exclusion helper can omit actual planting surfaces without changing its original default output. Parking soil islands reuse the actual holes cut from the parking mesh. Outside the modeled campus, OSM road/footway corridors supplement the hard catalogue; their conservative widths and shaded DOP20 garden edges are estimates, not surveys.

The hallway ficus is checked against its real pot's 21.8 cm soil radius and soil elevation. This cannot authorize planting an arbitrary outdoor tree on pavement.

The December 26 sweep inventories 398 live trees: 37 OSM, 13 west, 64 perimeter, 12 approved additions, 136 northern, 4 sports, 17 trampoline, 107 Hundewiese, 6 grove, 1 apron and 1 potted ficus. The dead fan-bench stump is furniture, not a live planting.

Twenty-five explicit render corrections resolve roots on hard surfaces or without adequate soil clearance. The user-marked `osm-7114172595` moves from X/Z `(-25.64, 6.81)` to `(-24.6, 3.1)`, northeast onto the grass beside the Aula approach. Other corrections are at most 3.4 m. `treeRootCorrections.ts` preserves stable IDs and original survey/registration arrays and resamples the unchanged terrain at the new positions. No tree is removed, and the original west lawn triangles remain unchanged.

`tests/treePlanting.test.ts` checks every final root, the unchanged source data, actual bark buffers at all LODs, partial root overlap, invalid future insertions, pot containment, corrected-root separation, and every foliage/provider call site. Native ANGLE stills in `outputs/tree-planting-audit/` check the drum view and school perimeter. Standalone/main-timeline/repeated drum frame 49 are byte-identical. `coverage.html` shows original and corrected roots over the retained orthophoto; it is a model-surface audit, not a certified land-cover survey.
