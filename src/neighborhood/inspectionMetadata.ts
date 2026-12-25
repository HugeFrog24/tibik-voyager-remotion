export type InspectionMetadata = {
  title: string;
  location: string;
  subject: string;
  view: string;
  addressCertainty: string;
  sourceBuildingId?: string;
};

const row = {
  location: "Zerbster Str. 1–23, north of the school",
  subject: "Five-storey residential row",
  addressCertainty: "Whole-row range confirmed; individual entrance numbers are not assigned",
};
const highrise = {
  location: "Katharinen-Wohnanlage, Zerbster Str., northwest of the school",
  subject: "First ten-storey compound-house section: sixteen paired bays and south screen gable",
  addressCertainty: "Site identified by the user and map; Street View road label is not assigned as a verified building house number",
  sourceBuildingId: "DEST_DESTLIKA0000SG2W",
};
const eastRow = {
  location: "Zscherbener Str., residential row east of AWO",
  subject: "Five-storey row with projecting glazed stair entrances",
  addressCertainty: "Entrance no. 3 identified; full modeled row number range not verified",
};

/** Clarifies existing inspection IDs without changing render URLs or duplicating views. */
export const inspectionMetadata = {
  HalleKatharinenRear: {location:"Katharinen-Wohnanlage, park-facing west facade",subject:"Rear facade of source sections SG2W and SG2R–V",addressCertainty:"Site identified; individual entrance numbers not asserted",title:"Katharinen-Wohnanlage · west rear panorama",view:"Existing source extent only; northern boundary remains a scene cutoff"},
  HalleKatharinenRearFirstSection: {...highrise,title:"Katharinen-Wohnanlage · first section · west rear",view:"Paired windows and alternating flower-box cages on the park side"},
  HalleKatharinenRearBalconies: {location:"Katharinen-Wohnanlage, west side of the attached wing",subject:"Recessed loggias with pale fronts and metal rails",addressCertainty:"Bay count follows visible repeat; tree-hidden details remain estimated",title:"Katharinen-Wohnanlage · rear loggias",view:"Park-side balcony detail; occasional striped awnings and planters"},
  HalleKatharinenRearEntrance: {location:"Katharinen-Wohnanlage, southern tiled connector on the park side",subject:"West passage, tiled glazing strip and adjoining rear profiles",addressCertainty:"Source-registered entrance; hardware and steps interpreted",sourceBuildingId:"DEST_DESTLIKA0000SG2R",title:"Katharinen-Wohnanlage · west entrance junction",view:"Rear side of the existing through-passage"},
  HalleKatharinenAttachedFacade: {location:"Katharinen-Wohnanlage, Zerbster Str., attached sections R–V",subject:"East facade within retained scene extent",addressCertainty:"Site identified; individual house numbers unassigned",title:"Katharinen-Wohnanlage · attached east facade",view:"Panoramic inspection; facade continues beyond the northern scene boundary"},
  HalleKatharinenAttachedEntrance: {location:"Katharinen-Wohnanlage, first attached tiled connector",subject:"Recessed entrance and three-pane glazing",addressCertainty:"Street View road labels are not verified house numbers",sourceBuildingId:"DEST_DESTLIKA0000SG2R",title:"Katharinen-Wohnanlage · southern tiled connector",view:"East entrance and join to the preserved 16-pair section"},
  HalleKatharinenAttachedScreens: {location:"Katharinen-Wohnanlage, attached white wing",subject:"White screen bands and pale tiled entrance porch",addressCertainty:"Individual entrance numbers unassigned",sourceBuildingId:"DEST_DESTLIKA0000SG2S",title:"Katharinen-Wohnanlage · attached screens and porch",view:"East detail; three screen rows and recessed porch entrance"},
  HalleKatharinenAttachedNorth: {location:"Katharinen-Wohnanlage, northern connector within scene",subject:"Second tiled connector and northern partial white section",addressCertainty:"Facade continues beyond retained model; no end gable asserted",title:"Katharinen-Wohnanlage · northern tiled connector",view:"East detail within existing source geometry"},
  HalleKatharinenFacade: {...highrise,title:"Katharinen-Wohnanlage · first 16 pairs · east facade",view:"East facade; first sixteen paired bays only"},
  HalleKatharinenStreetView: {...highrise,title:"Katharinen-Wohnanlage · southern street perspective",view:"Oblique east frontage from Oebisfelder Weg end"},
  HalleKatharinenFlowers: {...highrise,title:"Katharinen-Wohnanlage · alternating flower-box cages",view:"East middle/lower detail; hidden bloom occupancy estimated"},
  HalleKatharinenService: {...highrise,title:"Katharinen-Wohnanlage · three service doors and construction skip",view:"Southern east facade, paved apron and two round covers"},
  HalleZerbsterRowNorth: {...row, title: "Zerbster Str. 1–23 · north entrance facade", view: "North facade"},
  HalleZerbsterRowSouth: {...row, title: "Zerbster Str. 1–23 · south balcony facade", view: "South facade; tree-hidden repeats remain provisional"},
  HalleZerbsterRowEntrance: {...row, title: "Zerbster Str. 1–23 · eastern north-facade entrance", view: "East-end entrance detail; individual house number unassigned"},
  HalleZerbsterRowBalconies: {...row, title: "Zerbster Str. 1–23 · south balcony detail", view: "South balcony detail"},
  HalleZerbsterRowWestEnd: {...row, title: "Zerbster Str. 1–23 · west end gable", view: "West end"},
  HalleZerbsterRowEastEnd: {...row, title: "Zerbster Str. 1–23 · east end gable", view: "East end"},
  HalleZerbsterSouth: {...highrise, title: "Katharinen-Wohnanlage · south screen gable", view: "South gable"},
  HalleZerbsterScreenDetail: {...highrise, title: "Katharinen-Wohnanlage · patterned screen detail", view: "South screen detail"},
  HalleResidentialBlock: {...eastRow, title: "Zscherbener Str. · row east of AWO · north facade", view: "North facade overview"},
  HalleResidentialEntrance: {...eastRow, title: "Zscherbener Str. 3 · glazed stair entrance", view: "North entrance detail", sourceBuildingId: "DEST_DESTLIKA0000SG1v"},
  HalleAwoBuilding: {location:"AWO complex across Zscherbener Str. from the school",subject:"AWO building ensemble",addressCertainty:"Site established; house number not asserted",title:"AWO · Zscherbener Str. · ensemble",view:"Overview"},
  HalleAwoFacade: {location:"AWO complex across Zscherbener Str. from the school",subject:"AWO green leaf-shaped wing",addressCertainty:"Site established; house number not asserted",title:"AWO · Zscherbener Str. · green wing facade",view:"Green wing facade"},
  HalleAwoEntrance: {location:"AWO complex across Zscherbener Str. from the school",subject:"AWO glazed entrance pavilion",addressCertainty:"Site established; house number not asserted",title:"AWO · Zscherbener Str. · pavilion entrance",view:"Pavilion entrance"},
} satisfies Record<string, InspectionMetadata>;
