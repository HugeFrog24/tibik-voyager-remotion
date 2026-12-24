# School path inventory — before refinement 65

Scope: circulation inside the school enclosure shown in the user's aerial,
including the west gardens, south frontage, eastern approaches and courtyard
door connections. The two public streets, Hundewiese, AWO and residential
approaches are separate sites. Their surfaces do not inherit the school theme.

The original path and paving coordinates are recorded in
[SCHOOL_PATH_INVENTORY.json](SCHOOL_PATH_INVENTORY.json) before any theme edits.
OSM centerlines supplement the rendered geometry; they do not measure tile or
path widths and are not an instruction to pave across walls or planted beds.

| Area | Inventory and existing source | Treatment |
|---|---|---|
| West schoolyard grid | Three north–south strips and five transverse bands; 45 paving cells in `schoolWestGroundsLayout.ts` | Gray four-column walking strips, red edges; white plus/T intersections |
| West entrance arm | One east–west route to the flush corridor doors, pale center already approved | Retain its footprint; align exactly four tile columns and share palette |
| Transit apron / Aula stair approach | Gray paved fields, southern return around the apron tree bed, and terrace-stair landing connection | Fields stay gray; circulation strips share the theme; preserve dirt beside fan bench and cellar cut |
| West garden | Four loop edges around table-tennis pad, east spine, southern return, six connector lines, diagonal link and eight strips around two rotated beds | Apply same colors with four columns fitted to existing narrow footprints; preserve planted clearances |
| West-zone total | **83 polygons: 44 slab, 35 sett, 4 brick** before this pass; includes paths, pads and fields | Classify before theming; courts and large fields are not four-tile paths |
| South frontage | Walk visible beside the three south entrances and route east toward the hills; mostly photographic ground texture rather than explicit continuous paving | Model the visible frontage circulation using source facade alignment and aerial route; connect flush entries |
| Foot-bell area | One instrument surround, one approach and four narrow strips around the eastern hedge pocket | Theme approach and pocket paths; keep silver keys, grate and planted interior distinct |
| Bench grove / play areas | Dirt grove floor and open east/west access; timber S walkway, rubber pads, woodchip/sand surfaces | Retain these materials; do not turn them into paved paths |
| East approach | Flush connector entrance path (`SchoolEastFacades.tsx`), raised Turnhalle stairs and frontage circulation beside sports field | Theme ground routes; retain stairs, blue railings and storage voids |
| Courtyards | Eight flush door approach pads, generated from source courtyard faces | Share palette/edging; retain door widths and existing court interiors |
| North approaches | Main stair forecourt, bike pads, public-side paving, alternative entrance approach and divided west access ramp | Share neutral paving palette on school approaches; retain their photo-specific footprints, stair/ramp geometry and public pavement boundary |
| Sports and play pads | Two table-tennis islands, basketball slab court, red gravel field, running track and sandbox areas | Retain their separate purpose and materials |

Shared target: muted red edging, grayish slab center, four columns across each
walking strip, with white junctions. Main routes use approximately 0.45 m slabs;
tile width adapts at existing narrow garden paths instead of widening through
hedges. All dimensions remain interpreted, not a normative or measured site plan.
