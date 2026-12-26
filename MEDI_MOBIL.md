# Medi mobil, Am Gastronom

This pass models the round pavilion west of the school visible at the start of
the courtyard descent. It replaces only the context wall/flat-roof rendering of
`DEST_DESTLIKA0000SG4U`. The official LoD2, DGM, orthophoto and all other source
building arrays remain unchanged.

The building centre is X−97.373/Z−6.781. Its retained source wall diameter is
about 35.55 m; the roof overhang radius is 19.2 m. Independent DOP20 roof-edge picks
are checked against that radius, and the proof artifact overlays both the
original footprint and modeled paving/vehicle envelopes on the source image.
Run `npm run audit:medi-mobil`, then visually inspect the two panes; a coordinate
conversion test alone cannot establish that an image feature was interpreted
correctly. Heights and garden fixtures are image interpretations, not a measured
finished-ground survey.

## Survey

The existing Maps tab was navigated around the east entrance, northeast glazing,
northern fork and parking entrance, and along the southern public approach.
Sources inspected on December 26,2026:

| Panorama | Date | Camera latitude/longitude | Evidence |
| --- | --- | --- | --- |
| kaXu397-C9sHuyDng_KOKQ | July 2022 |51.474141,11.9163853 | East entrance, blue gate, brick/window/blind groups, conifer and garden lamps |
| JukAXY_HF2zEQ6ZIoWllfw | July 2022 |51.474052,11.9163869 | Southern entrance-side garden, canopy/table/chairs and pots |
| UHR0kRa6SaztVWadhSBM_Q | July 2022 |51.4742296,11.9163843 | Northeast window groups, low chain-link fence and road |
| CIHM0ogKEICAgICxhZr2twE | May 2023 |51.4742698,11.9163808 | North fork, paving, physical white X, garden fencing |
| CIHM0ogKEICAgICxhZr2Zw | May 2023 |51.4744524,11.9163315 | Parking gate, white vans, yellow small car, wheelie bins and pedestrian-zone/bicycle-frei sign |

Contributed sphere locations can be imprecise. The official footprint and aerial
image take precedence for registration. The business POI is near the entrance,
not the roof centre. Google navigation arrows, labels and nadir circles are not
physical road paint or manhole covers and were not copied into the scene.

## Modeled details and limits

- Fifty radial roof ribs: annular DOP intensity analysis peaks at 50 after fitting
  the convergence centre; visually checked against the radial aerial pattern.
  The roof rises toward the eaves. DOM1 samples support an inner shell around
  Y 12.86, outer shell around 13.94 and dome around 13.7; the source flat roof was an
  approximation. Fold amplitude, edge construction and glazing are interpreted.
- Red brick, white window frames, gray horizontal blinds, upper clerestory and
  cream panels; entrance pilasters, flat canopy, glazed door and wall light.
  Hidden western repeats are conservative, not a verified full window census.
- Low chain-link fencing, blue vertical-bar entrance gate with brick piers and a
  blue mailbox, northern vehicle gate, paver paths and apron, asphalt lane to the
  already modeled junction, garden canopy/table/four chairs and terracotta pots.
- Two glazed cylindrical garden lanterns with shallow conical caps; a pedestrian
  zone sign with bicycle-frei supplementary plate, wheelie bins and physical X.
- Source-correlated broadleaf trees, shrubs and a narrow original spruce. The
  spruce uses the same deterministic solar/wind uniforms in visible, shadow-depth
  and distance passes. Every added tree uses the central soil-only planting gate.
- Six representative vehicles on independently picked aerial centres. A compact
  van dimension preset uses the 2015 VW Caddy brochure, through the existing shared
  van geometry, slim planar seals, aperture-fitted glass and all existing fittings.
  Oebisfelder placements/specifications are retained. Mixed-date imagery does not
  establish vehicle identity, ownership, or constant occupancy.
- No new cover was confidently identifiable in the inspected public approaches.
  Dense vegetation and unavailable close western coverage prevent a complete
  hidden-fixture census. No speculative lids or unreadable private text added.

Inspect `HalleMediMobilMap` and `HalleMediMobilEntrance` in Studio, then the actual
movie descent. Inspection attribution remains; the movie's labels remain hidden.
