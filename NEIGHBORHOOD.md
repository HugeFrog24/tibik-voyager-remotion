# Halle neighborhood and school model

The Halle compositions use a metric, offline 500 m scene around Oebisfelder Weg 2.
The school retains its Halle Atrium footprint, four courtyards, surveyed roofs and
source-wall registration. Interior partitions, furniture, materials and some
openings are interpreted reconstructions rather than measured floor plans.

## Run and inspect

Run `npm install`, then `npm run dev`. Compositions are grouped under Halle:
School, AWO, Residential, Floor-inspections and Interiors. The six whole-school
floor views reuse the same registered geometry. Gray areas have no modeled
interior. Aula, Turnhalle and the north/west entrance hallways share the elevated
1. OG datum; the classroom uses the modeled rooftop level. Partial upper-floor
and cellar coverage must not be interpreted as a complete building survey.

`public/neighborhood/halle-oebisfelder/scene.json` contains the registered terrain,
buildings and source polygon associations. Ground-height, facade opening, room
registration and camera-clearance helpers live under `src/neighborhood/`.
Preserve exact source triangle masks and the distinction between surveyed geometry
and interpreted dimensions when changing these models.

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
