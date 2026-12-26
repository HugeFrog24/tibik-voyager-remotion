# Southern residential frontage

The pass completes the ground strip opposite the school and sports field along
Zscherbener Straße, local X62.2–169.2, plus its existing western access return.
The completed residential facades, roof/source arrays and AWO building remain.

Navigated July 2022 panoramas cover the western exit, concrete service aisle in
both directions and eastern termination. References:
[west](https://www.google.com/maps/@51.4735099,11.918017,3a,75y,268.71h,90t/data=!3m4!1e1!3m2!1sT1JyhiYr-7ZJrzBH9ECS5A!2e0),
[centre](https://www.google.com/maps/@51.4734938,11.9187221,3a,75y,270h,90t/data=!3m4!1e1!3m2!1sQ55oCADEgoo4WpLduepYhw!2e0),
[east](https://www.google.com/maps/@51.4734715,11.9196317,3a,75y,91.7h,90t/data=!3m4!1e1!3m2!1s08bj9h9u76EE4toAdybDTg!2e0).
No Google imagery is embedded. The registered official DOP20 orthophoto provides
plan alignment; source attribution remains in the existing manifest.

The 2500px raster covers500m: px=(X+250)*5, py=(Z+250)*5. Independently picked
vehicle footprints and three geolocated Street View camera roots constrain the
separate parking strip and aisle. Parking is5.2m deep, aisle3.2m wide, with the
existing1.4m building walk alongside. Eleven representative cars are fitted
within0.58m of the picked image centres, with their entire padded mirror envelopes
inside concrete and all44 tyre contacts on the original DGM triangles. These
are image-based placements, not a finished-ground survey or a vehicle census.
Brands/paint are synthesis; the easternmost car follows the angled/parallel pocket.

There are jointed concrete panels without invented stall paint; herringbone
entrance paving, planted median, two compact yard lamps, three interpreted refuse
screens, a rectangular drainage grate, and the western zone-end/yield supports.
Unreadable supplementary wording stays blank. Existing main-road paint and signs
are retained. The eastern utility/private-house area is not turned into another
through-road. Hidden covers and tree-obscured edges remain uncertain.

Cars use ParkedVehicleFleet and parkingVehiclePlacement, extracted from the
Oebisfelder implementation. Body openings, mirrors, flat seals, physically shaded
glass and trim geometry are shared unchanged. Existing vehicle-revision tests
still exercise the actual geometry, including the flat seal profiles.

Inspection compositions: HalleResidentialForecourtMap and
HalleResidentialForecourtStreet. Regression tests cover the source anchors,
access continuity, parking envelopes, four tyre contacts, soft-ground planting
and a deliberately invalid pavement tree. Prior composition values are frozen.

Review artifacts in outputs/school-revisions-review (local, ignored):
frontage-alignment-before.png, frontage-alignment-after.png,
frontage-alignment-proof.json, frontage-map/, frontage-street/ and frontage-flyby/.
The overlay was visually compared with the source imagery and rendered views;
tests alone are not presented as proof of photo alignment. Fixture dimensions
and partly hidden roots/edges remain interpretations, roughly1m uncertainty.
