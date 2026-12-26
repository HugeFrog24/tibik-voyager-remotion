# Halle neighborhood and school model

The Halle compositions use a metric, offline 500 m scene around Oebisfelder Weg 2.
The school retains its Halle Atrium footprint, four courtyards, surveyed roofs and
source-wall registration. Interior partitions, furniture, materials and some
openings are interpreted reconstructions rather than measured floor plans.

## Run and inspect

Run `npm install`, then `npm run dev`. Compositions are grouped under Halle:
School, Interiors, Walkthroughs, AWO and Residential. School exterior views live
under `School/Exterior`, grouped by direction, grounds and lighting. Interiors
use `floor/room/direction`: Keller, Erdgeschoss and 1-OG through 4-OG. Direction
names describe where the camera looks; `Plan` holds maps. Each floor's overall
inspection is under `Whole-school/Plan`. Walkthroughs have their own section,
including a separate `Between-floors` bin. Every existing composition ID and URL
is retained once; folders do not create copies of scenes or geometry.

The six whole-school floor views reuse the same registered geometry. Gray areas have no modeled
interior. Aula, Turnhalle and the north/west entrance hallways share the elevated
1. OG datum; the classroom uses the modeled rooftop level. Partial upper-floor
and cellar coverage must not be interpreted as a complete building survey.

`public/neighborhood/halle-oebisfelder/scene.json` contains the registered terrain,
buildings and source polygon associations. Ground-height, facade opening, room
registration and camera-clearance helpers live under `src/neighborhood/`.
Preserve exact source triangle masks and the distinction between surveyed geometry
and interpreted dimensions when changing these models.

Zerbster Str. 1–23 uses the twelve original LoD2 row parts. The facade pass follows
a navigated July 2022 Street View survey: twelve north entrances, 36 ordinary
window columns across five rows, nine patterned stair panels per entrance, and
blank end walls. Five balcony levels, white frames and blue-violet panels follow
visible southern bays; repeats hidden by trees, dimensions and individual
blind/green-surround schedules remain interpreted. Inspect `HalleZerbsterRowNorth`,
`South`, `Entrance`, `Balconies`, `WestEnd` and `EastEnd` in Residential.

`HalleZerbsterRowSouth` includes visible sports foliage. Four additional eastern
crown registrations use retained DOM1–DGM1 heights and the same deterministic
wind/leaf/shadow shaders as existing trees. `HalleSchoolSportsTrees` shows these
and the terrain-following paved link between the table-tennis area and runway.

Residential inspection bins now distinguish Zerbster Str. 1–23, the separate
northwest Katharinen-Wohnanlage, and the Zscherbener Str. row east of AWO. The identified
glazed entrance is Zscherbener Str. 3; other unverified house numbers are not
assigned. Twenty-one contextual views expose descriptive `inspection` props.
Existing composition IDs and URLs remain unchanged. Exterior directional bins
say `North-facade`, etc.; interior directional bins describe the viewing direction.

The Katharinen-Wohnanlage east facade refines only the first compound-house
section, source `DEST_DESTLIKA0000SG2W`: sixteen paired bays across ten rows,
with three single electrical service doors replacing the lowest southern pairs.
Its 314 windows, alternating shallow metal flower-box cages, pale plaster and
frames, gray plinth and louvers follow a navigated July 2022 Street View survey.
The southern paved apron includes the covered green construction skip and two
round covers; its footprint also follows the retained official aerial. The
earlier south screen gable is retained. Inspect `HalleKatharinenFacade`, `HalleKatharinenStreetView`,
`HalleKatharinenFlowers` and `HalleKatharinenService` under
`Residential/Katharinen-Wohnanlage-Zerbster-Strasse/East-facade-First-16-pairs`.
Visible lower flower occupancy is transcribed; blurred, distant and hedge-hidden
pots use sparse estimates. Dimensions, per-window shutters and precise fixture
positions are interpreted. Frozen morning lighting is chosen for inspection,
not asserted as the Street View capture time. No Google imagery is embedded.

A separate attached-wing pass now refines source parts SG2R–SG2V within the
existing scene extent, as requested. The first 16-pair section, its fixtures,
four cameras and south screen remain unchanged. The navigated July 2022 survey
resolves ten rows of two-pane units on the white wing, three rows of elongated
decorative screens, two blue-gray tiled connectors with four groups of three-pane
glazing across nine rows, and two small tiled entrance porches. Source-fitted
coverage comprises 43 white-wing column positions: 351 ordinary windows and
75 screened bays, plus 72 connector window groups. Four ground windows are
replaced by the two porch entrances. Tree-hidden repeats and individual shutters
are estimates; the observed screen rhythm is continued only within existing
source faces. Both connector passages have real openings through duplicate part
boundaries, warm interior light, stairs and metal rails. The two porch returns
reuse the exact source outlines and roofs. Original source assets are unchanged.
The facade continues north beyond this scene: its final source boundary is not
an asserted real end gable. No extension of the terrain or compound was requested.

Inspect the new `HalleKatharinenAttachedFacade` panoramic view,
`HalleKatharinenAttachedEntrance`, `HalleKatharinenAttachedScreens` and
`HalleKatharinenAttachedNorth` under
`Residential/Katharinen-Wohnanlage-Zerbster-Strasse/East-facade-Attached-sections`.

The west/park-facing Katharinen facade has its own source-fitted profiles.
The first sixteen-pair section retains shallow alternating flower cages; the
attached white wing has recessed loggias with pale cream panel fronts, slim
silver rails, full-height partitions and occasional striped awnings. The two
blue-gray connector strips retain open passages through the building and have
rear garden steps. Original footprints and roofs remain unchanged, as do the
east facade schedules and all eight east inspection camera settings.

Two navigated park-side contribution panoramas supplied the rear reference.
Their image footer reads June 2020, while the contribution header reads March
2021. Trees obscure lower bays and parts of the long frontage. The modeled
schedule continues visible rhythms across those obscured areas: 320 paired
windows on the first section, 72 connector window groups and 220 loggia fronts
(including ten partial fronts at the existing northern scene cutoff). These are
model counts, not a fully unobscured photographic census. Individual awnings,
flowers, shutters and rear entrance stair dimensions remain interpretations.
No panorama pixels or private room contents are embedded.

Inspect `HalleKatharinenRear`, `HalleKatharinenRearFirstSection`,
`HalleKatharinenRearBalconies` and `HalleKatharinenRearEntrance` under
`Residential/Katharinen-Wohnanlage-Zerbster-Strasse/West-rear-facade`.
These views use chosen frozen afternoon light and omit trees for inspection.

The south play area has a narrower western hill skirt and an eastward-extended
woodchip base. The later annotated path request adds three narrow links and a
south return, with shared gray/brick paving and pale intersection crosses.
The center link occupies the separation between the woodchips and hills.
The northwest tennis table has a later interpreted enlarged footprint, with one
east-facing bench on the west edge and one south-facing bench on the north edge.
The independent sports-field table retains its dimensions. A further themed
link runs immediately west of the south tree-and-bench grove, connecting the
building frontage paving to the southern return. A raised brick flower
bed is fitted inside the grass pocket between the terrace and garden path,
clear of both footprints. These refinements interpret user annotations; their
dimensions are not surveyed. Source terrain and registered tree assets are retained.

The east-yard recess beside the southern connector now has terrain-following gray
slabs with muted brick edging on the lawn boundaries. Its outline follows the
retained DOP20 aerial and source building footprint, including the shadowed
southwest pocket. It reaches the recessed door and joins the east frontage path,
while retaining the southern lawn bay and outer grass verge. The paving outline,
joint grid and border dimensions are image interpretations; the aerial capture
date is unconfirmed. Inspect the result in `HalleSchoolSports`.
An additional narrow connector crosses the adjacent outer grass gap from this
main path to the running loop, with its far end fitted to the rotated track edge.

Three marked areas around the trampoline have 17 additional trees: four north,
four south and nine in the eastern field across the fence. They reuse the existing
wind/leaf/shadow system and keep full crown plus wind clearance from sports
surfaces and fences. North/south heights use local DOM1–DGM1 canopy peaks; eastern
new planting uses nearby canopy heights as references. Root placements, crown
spreads and species are interpreted. The trampoline close-up shows these sports
trees while retaining its unobstructed distant-context setting.

The current 500 m coverage review can be regenerated with
`node scripts/export-perimeter-audit.mjs`, followed by the GIS-environment scripts
`scripts/audit-terrain-coverage.py` and `scripts/build-terrain-coverage-view.py`.
Outputs stay in the ignored `outputs/terrain-review/` directory. Aerial-backed
ground already has DGM terrain geometry: this audit measures custom material and
structure footprints, canopy support and possible root overlaps, rather than
certifying visibility, registration, drainage or a complete building survey.

The abandoned row at Zscherbener Str. 12–15 now has a separate north/east
facade pass. Four retained LoD2 house parts provide the registration, including
their projecting entrance boxes and the low annex beside no. 13. The north side
has ten rows, seven structural bays per house, ribbed ivory infill, white frames,
and three rows of genuinely perforated diamond screens. Cement patches, pale
mortar margins and closed shutters distinguish the sealed lower openings. The
east end has nine recessed loggias with cream fronts and narrow metal rails.

The north cellar accesses are broad terrain openings with concrete retaining
walls, continuous front guards and lower landings. Following the user's close
reference, their stairs run parallel to the facade and occupy only the far half
of both the length and width. The original DGM positions/heights remain intact;
only the rendered mesh is cut and triangulated at these four local footprints.
Approach slabs follow the original terrain and remain clear of the openings.

The reference is navigated Google Street View, July 2022, along Zscherbener and
Schönebecker streets, supplemented by the user's close cellar reference at
no. 14. Tree-hidden sealing schedules and cellar repeats, opening dimensions,
recess depths, paving and weathering are interpretations rather than measured
construction data. No Google pixels are embedded. The later street-fixture pass
below completes the lanterns and road paint. Original roofs, footprints, protected
source assets and all earlier inspection presets are retained.

Inspect `HalleZscherbener12To15North`, `HalleZscherbener12To15Screens`,
`HalleZscherbener12To15SealedGround`, `HalleZscherbener12To15Cellar` and
`HalleZscherbener12To15East` under `Residential/Zscherbener-Strasse-12-15`.
The cellar close-up uses no. 14, matching the later detailed reference.

The separate west/south pass retains those completed north/east profiles. The
west end has nine recessed loggias, asymmetric concrete piers, pale ribbed fronts,
a single muted brown balcony band, patchy upper weathering and a sealed lowest
panel above a dark basement gap. The southern side uses broad three-pane windows
with low transoms, smaller two-pane sashes, ivory ribbed infill and pale sealed
or shuttered ground openings. Slim paired service pipes follow the house joins.
The two rooms beside the end loggias omit the extra small outer window.

This pass uses the navigated July 2022 Harzgeroder/Schönebecker Street View
panoramas and a May 2023 ground-side contribution panorama. Its modeled schedule
has 378 ordinary upper southern window groups and 42 sealed lower units, plus
nine west loggias. These are reconstructed counts, not a fully unobscured photo
census. Tree-hidden bays, shutter occupancy, finish wear, recess depths and sash
dimensions remain estimates. No panorama pixels or real graffiti are embedded.
All five added source face masks are combined with the prior masks in original
triangle-index space. Roofs, footprints, terrain cuts and earlier presets remain
unchanged; regressions freeze the completed front implementation and camera values.

Inspect `HalleZscherbener12To15West`, `HalleZscherbener12To15Southwest`,
`HalleZscherbener12To15South`, `HalleZscherbener12To15SouthWindows` and
`HalleZscherbener12To15SouthGround` in the same residential bin, under `West-end`
and `South-rear-facade`. Generated facade meshes follow the source geometry;
the individual camera presets remain editable in Studio.

The street-fixture pass follows a separate July 2022 Street View traversal of
Zscherbener, Harzgeroder and Schönebecker streets, correlated with the retained
DOP20/OSM layout. Nine lamps distinguish seven taller galvanized single-arm
street fixtures from the two shorter pale and green rear-lane variants. Their
roots touch the actual DGM triangles; shallow oblong housings, curved necks and
base hatches follow the visible designs. Heights and exact offsets remain estimates.

Main-road paint includes the broken center line, opposing stop lines and dashed
pedestrian-guide boundaries at the western signal crossing, plus side-mouth
priority dashes. Five rear parking bays use interpreted faded separator ticks;
the narrow access lanes stay unmarked. All paint is clipped to the original
terrain at +8 mm and clears retained building footprints. The existing eastern
zebra, all building profiles, cellar terrain cuts and prior 143 presets are retained.
Traffic signals themselves are outside this lantern/paint pass.

Inspect `HalleZscherbener12To15StreetOverview`, `HalleZscherbener12To15StreetLamp`,
`HalleZscherbener12To15RearStreet` and `HalleZscherbener12To15StreetNight` under
`Residential/Zscherbener-Strasse-12-15/Street-lanterns-and-markings`. The generated
survey fixtures form a shared code-controlled layer; the four camera presets
remain editable in Studio. Blue-hour illumination is an estimate: solar altitude
drives all glowing housings, with lightweight terrain-following diffuse light pools.
These avoid increasing the light count in every neighborhood material and do not
simulate measured optics. No source panorama pixels are shipped.
For cold CLI exports of the blue-hour view, allow `--timeout=90000` for the full
neighborhood GPU warm-up; the bundled-browser QA still was verified with that budget.

## Western Zscherbener crossing signals

The July 2022 Street View pass traversed both main-street approaches and the
western Harzgeroder spur, then rotated/zoomed both curb assemblies. Two staggered
galvanized masts carry four opposing three-lens road heads, two lower pedestrian
units, yellow request boxes, short brackets and small white top fixtures. Their
muted-green housings have open deep visors, with clear lens apertures checked
by ray tests. Roots follow retained OSM street geometry and actual DGM triangles;
completed road paint, lanterns and building/cellar geometry remain unchanged.

Positions, heights and obscured pedestrian details are visual estimates. The
white top fixtures' function and make were not established. Original generic
pedestrian figures interpret the partly hidden symbols. The displayed phase is
frozen road-green / pedestrian-red; local cycle timings and sounds are not modeled.
No panorama imagery is included. The generated signal meshes are code-controlled;
three editable literal camera presets live in
`Residential/Zscherbener-Strasse-12-15/Street-lanterns-and-markings/Western-crossing-signals`:
`HalleZscherbener12To15CrossingSignals`, `HalleZscherbener12To15NorthSignal` and
`HalleZscherbener12To15SouthSignal`. All earlier IDs and default values are preserved.

## Zscherbener eastern street continuation

The new corridor runs from Am Gastronom, local X -76, through the existing zebra
to the eastern school/field boundary and the Tangermünder junction returns at
X 214. Live July 2022 Street View was traversed eastward and reviewed in reverse;
side views covered the southern accesses, sidewalk material and eastern junction.
Street-map/satellite topology was compared with the retained official DOP20 and
OSM geometry. The main road, short side-street returns, southern access fork and
adjoining residential frontage lane now have continuous terrain-following asphalt,
slab sidewalks, shallow curb ramps, curb faces, approach/center/priority paint,
interpreted covers and drains. Public sidewalks use their observed muted gray
palette, independently of the school-yard paving theme.

Five additional school-side curved-arm lanterns and one eastern-return fixture
reuse the unchanged original lamp mesh. The original nine registrations remain
fixed. The common renderer appends new sites and sizes its single solar-driven
night-pool shader accordingly; no extra global point/spot lights are introduced.
The seven zebra stripes/hardware, western signals, completed facades/cellar cuts,
original road paint and all source survey/raster arrays are retained. The source
reader confirms every earlier composition's ID/default values remain unchanged.

Offsets, dimensions, bonds, hidden repeats, repairs, covers/drains and night output
are interpretations rather than a measured engineering survey or complete census.
No Google panorama/satellite pixels or advertising are included. Street signs and
signposts are reserved for the next requested pass. Generated road/paving/fixture
meshes form a shared code-controlled layer. Seven editable camera presets live in
`School/Exterior/Surrounding-streets/Zscherbener-east-to-Tangermuender`: map, overview,
zebra, access junctions, Tangermünder junction, street level and blue hour.
`tests/zscherbenerEastStreet.test.ts` checks rendered road continuity, DGM contact,
source-footprint clearance, ramp/fixture placement and preservation of the zebra
and western signal assemblies. Local review overlays/stills are under
`outputs/zscherbener-east-street-review/` and are excluded from publication.

## Zscherbener street signs and missed fixtures

A second live July 2022 Street View survey navigated and rotated through the
completed corridor and into Tangermünder Straße. Twelve support sites carry
seven blue street-name blades, ten identified regulatory plates and one observed
unreadable metal back. Plates have separate printed fronts, metal rear caps and
brackets; only street-name blades have readable artwork on both sides. Locally
drawn symbols include priority diamonds, the children/no-stopping stack, faded
no-parking disc, traffic-calmed/dead-end stack, yield and the 30-zone entrance.
No panorama pixels or municipal artwork are embedded.

The audit also adds two red/white utility cabinets, three open concrete bins,
one north-lane cover, a terminal main-road lantern and the small white X opposite
Tangermünder. The southern frontage edge is corrected to the observed longer
solid segment. Only the older Am Gastronom lamp estimate moves, from x -64.7 to
-57.4, onto its northeast curb return rather than inside the completed mouth.
The preservation test allows only that literal/comment exception against its
original hash; the other eight roots and original paint/mesh remain protected.
The eastern lamp array now has seven entries, with sixteen street/rear lanterns
in total sharing the existing night-pool shader.

Offsets, sizes, weathering and obscured fixtures are photo interpretations.
The central lamp plate's front remains unresolved: its modeled plain metal
appearance records the visible back without inventing text. No unobserved extra
electrical box is asserted at Tangermünder. Required source arrays and completed
facade/cellar/zebra/western signals remain intact. These generated fixture meshes
share one code-controlled layer, while five new literal inspection cameras live
under `Zscherbener-east-to-Tangermuender/Signs-and-fixtures`. All 157 prior IDs and
default values are retained. Earlier deferred-sign wording describes the prior
pass and is superseded by this section and `zscherbenerStreetSigns` in sources.json.
Local review stills and the registration audit are in the ignored
`outputs/zscherbener-signs-review/`; regression coverage is in
`tests/zscherbenerSigns.test.ts`.

## Dense Hundewiese planting

The separate eastern grass-field fence (retained way 203934727) contains a new
user-designed layered grove: 107 trees, 1003 shrubs and 16948 deterministic
flowers. Existing source trees, the earlier eastern grove, fence, street and
sports geometry are retained. Roots use the original DGM triangles; full crown
and wind envelopes stay inside the fence. An understated meadow-floor overlay
replaces baked aerial shadows only within this planting footprint, without
changing source rasters or elevation arrays. Crown-envelope sampling covers
over 95% of the field interior, with flowers filling lower gaps and margins.

The pinned shared SchoolFoliage system supplies root-anchored wind, leaf flutter,
normal corrections and sun backlighting. Flowers use the same frame/FPS-derived
uniforms in visible, depth and distance-shadow passes: four original 3D forms
(daisy, cup, spike and umbel), seven color drifts and varied heights/radii.
Sixteen instanced form/material batches avoid thousands of scene objects.
Placement is stateless and repeatable; no wall-clock animation or runtime random
state is introduced. This is visual wind animation, not structural physics.

This explicitly requested local planting stays visible when generic context
trees are hidden. Three literal source-saveable cameras under
School/Exterior/Grounds/Hundewiese-east-of-sports preserve all 162 prior
composition defaults. Planting density, species-like shapes and sizes are
synthetic design choices, not a botanical/as-built survey. Nearby canopy-height
references inform the new 8.69–13.03m trees. No new external assets are needed.
See hundewieseLayout.ts, meadowFlowerGeometry.ts and tests/hundewiese.test.ts;
local review outputs are under outputs/hundewiese-review/.

## Sources and credits

- Official LoD2 buildings, DGM1/DOM1 height rasters and DOP20 imagery:
  [GeoBasis-DE / LVermGeo Sachsen-Anhalt](https://www.lvermgeo.sachsen-anhalt.de/),
  [Datenlizenz Deutschland – Namensnennung 2.0](https://www.govdata.de/dl-de/by-2-0).
- Map context: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Mural photographic adaptation: see
  [PHOTO-CREDITS.md](public/neighborhood/halle-oebisfelder/PHOTO-CREDITS.md).
- Architectural type reference:
  [KMK Typenschulbauten, building catalogue](https://www.kmk.org/fileadmin/Dateien/veroeffentlichungen_beschluesse/1999/1999_01_01-Typenschulbauten-4-Gebaeudekatalog.pdf).
  Its generic dimensions are not substitutes for this site's retained geometry.

Source attribution, endpoints and required asset hashes are retained in
`public/neighborhood/halle-oebisfelder/sources.json`. Original survey/raster inputs
needed by preservation regressions remain byte-identical. Private photographs,
video stills, sketches and working notes are excluded from publication; see
[PUBLICATION.md](PUBLICATION.md).

## Validation

`npm test` checks geometry, furniture counts, window alignment, registered doors,
source-preservation hashes and bidirectional camera clearance. `npm run test:python`
checks the shared media tooling. `npm run lint` and `npm run build` validate the
render graph. Tests use anonymized numerical fixtures, so public checkouts do not
need private source footage. When the local private archive is available, separate
checks also verify its original frames against the published anonymous hashes.

## Northern landscape and lawn infill

`HalleZerbsterLandscape` and `HalleZerbsterLandscapeMap` inspect the added northern canopy belts and open lawns. The 136 trees comprise 71 retained-image/DOM apex registrations, 60 densifying canopy-cell interpretations and five small row trees with borrowed 3.2m heights. These are synthesized tree forms around source-supported canopy locations, not a measured trunk census. The 1,481 shrubs use deterministic coordinate hashes inside traced belts. Leaves share the existing frame/FPS wind and shadow shaders. The broad lawn behind Zerbster Str. 1–23 stays open.

`HalleCampusLawnsMap` shows about 3,987m² of additional campus turf, with about 12,383m² in the northern context. New turf follows actual terrain triangles and shares the original west-lawn texture. Existing paving, courts, sand/play surfaces, beds, approaches, stair projections and source roofs cut the new layer. Original west-lawn triangles and source data remain unchanged.

`HalleCampusTrackCovers` shows two additional round covers beside the southwest track bend; `HalleNorthApproachCover` shows the additional north sidewalk lid east of the entrance stairs. These are medium-confidence satellite interpretations with ±1.2m positional allowance and estimated sizes/types. The previous entrance, west-yard and gravel-field lids remain. Deep shade/occluded ground prevents a complete drainage inventory.

Run `node scripts/export-perimeter-audit.mjs`, then `scripts/audit-north-landscape.py` in the GIS environment to recreate the source overlays, eight close-up sectors, cover-source cards and metrics under `outputs/zerbster-landscape-review/`. Pixel roundtrip is an arithmetic check; source-height samples and annotated imagery supply the source correlation. Disk coverage of a 1m canopy mask is not actual visible-leaf coverage or independent survey accuracy. Google satellite was navigated for corroboration only; Google pixels are not published. All 165 earlier composition IDs/default values are preserved; five additional literal inspection views bring the total to 170.

## North approach parking

`HalleSchoolNorthParking` and `HalleSchoolNorthParkingMap` inspect 20 representative parked vehicles on the Oebisfelder Weg approach. Navigated July 2022 Street View resolves perpendicular parking on the western concrete slabs and parallel curb parking farther east. The retained DOP20 supplies approximate footprint centres and axes. Models, colours, occupancy and fictional `DEMO` plates are synthesized; neither vehicle ownership nor a staff total is established. Source-centre and paving-edge interpretations allow about +/-1m under canopy and shadow.

Seven original body templates use Audi A3, BMW 3 Series, Nissan Qashqai, VW Golf/up!, Skoda Octavia Combi and the existing Ford Transit dimension references, recorded in `parkingVehicleSpecs.ts` and `sources.json`. These are interpreted forms, not licensed manufacturer CAD or exact trim replicas. Open wheel arches and cabin apertures contain tyres, alloy wheels/discs, seats, dashboard, steering wheel and interior mirror. Exterior mirrors, handles, seams, fuel flap, exhaust, antenna, front/rear wipers, unlit lamp groups, reverse lamps, high brake lamp and plates are modeled. Pane and mirror materials share the existing physical reflection capture; no new renderer or timing loop is added.

All four tyre contacts use actual source-terrain triangles with small independent suspension corrections (maximum about 10.3mm). Parking paving follows the unchanged DGM at +4mm, cuts the earlier sidewalk and retains tree islands. Only overlapping new lawn/shrub material is cut back; all 136 northern tree registrations, original survey/raster arrays and the earlier red courtyard Transit stay unchanged. Twenty padded mirror/body envelopes are on paving; the tightest inter-vehicle gap is about 0.405m. Those are model consistency checks, not independent survey accuracy.

Run `node scripts/export-perimeter-audit.mjs`, `node scripts/export-north-parking-audit.mjs`, then `scripts/audit-north-parking.py` in the GIS environment for same-scale source/footprint overlays and independent polygon-clearance checks under `outputs/north-parking-review/`. Eight literal Studio-saveable presets add the overview/map and six vehicle close-ups while preserving all 170 previous composition IDs and default values (178 total).

## Lower red Transit and flush window seals

The subsequent user-requested cab revision selects the Ford 2007 MWB **low-roof** FWD envelope for the red courtyard van: 2.047m at the roof, 0.316m below the earlier medium-roof estimate. The manufacturer's drawing gives a 1.987-2.047m low-roof range with the same 5.230m length, 1.974m body width and 3.300m wheelbase. See [Ford's period specification/dimension drawing, printed pp.8-9](https://xr793.org/wp-content/uploads/2022/09/2007-Ford-Panel-Vans-Specs-UK.pdf#page=5), an original Ford publication hosted by a brochure archive. The photographed conversion/trim remains unconfirmed. This later request supersedes preservation of the former red body height; its wheel mesh, 0.335m tyre radius, axles, terrain placement and parking pose remain unchanged. The northern white shuttle retains its separate medium-roof dimensions.

Wheel cutouts compensate for the lower body profile and remain clear of the unchanged tyres. Front lamp/grille skins follow rays onto the actual rounded metal; rear stop/tail, amber and reverse lenses now sit outside the shell that previously hid them. The red van also has a high brake lamp, rear-facing exterior mirror surfaces, an interior mirror, readable fictional `DEMO FT` plates, windshield-following front wipers, interpreted rear wash/wipe, roof aerial, side repeaters, fuel flap and exhaust. Its wide sliding door, track, other handles and seven real glazing apertures remain. Parked lamps are unlit.

All 20 northern vehicles now use flat 8mm side/10mm front-and-rear gasket bands, 1.5mm outside the pane. Acute corners bevel rather than spike; flat metal pillars replace rounded tubes. Actual metal header strips close the gap between the curved roof and straight glass edge, which the former thick trim had concealed. Physical glass/reflection materials, pane openings, fleet dimensions and placements are preserved. `vehicleRevision.test.ts` checks tyre clearance, exterior lamp placement, rear-facing mirrors, planar seals, unobstructed glass, header closure and clear camera sightlines. `HalleSchoolWestVanFront` and `HalleSchoolWestVanSide` add close inspections while all 178 earlier presets retain their values (180 IDs total). Local before/after renders and measurements are in `outputs/transit-seal-review/`.


## School movie opening

See [SCHOOL_MOVIE.md](SCHOOL_MOVIE.md) for the proposed60-second portrait cut and the16-second opening assembly. The north shot is at pedestrian eye level on the school-side sidewalk northwest of the Haupteingang, looking southeast. The ten-second west approach uses the original Voyager plush with fixed world-space foot plants and freely hanging, opposed arm swing. The main movie has no on-screen credit/header overlays; standalone inspections retain them. All180 previous presets and surveyed school/terrain assets are preserved.

Southern residential service frontage (Dec 26): see RESIDENTIAL_FRONTAGE.md.
The concrete parking and aisle now occupy Z57.6..62.8 and62.8..66, respectively;
the old extrapolated lane overlapped the existing planting/entrance geometry.
Existing facade source masks, roofs and stair towers are unchanged. Shared vehicle
rendering retains the already corrected flat window seals and physically fitted
panes; Oebisfelder placements and tyre support math retain their previous values.

Circular Medi mobil pavilion (Dec26): see [MEDI_MOBIL.md](MEDI_MOBIL.md).
The source footprint is retained and independently checked against DOP20;
the radial roof, facade, garden gates/fencing, parking and fixtures now replace
the flat context rendering. `npm run audit:medi-mobil` generates the source-image
overlay and numerical checks. Unseen garden details remain explicitly estimated.
