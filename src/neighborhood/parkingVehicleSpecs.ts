export type ParkingVehicleSpec = {
  id: string;
  label: string;
  style: "hatch" | "saloon" | "suv" | "estate" | "city" | "van";
  length: number;
  width: number;
  mirrorWidth: number;
  height: number;
  wheelbase: number;
  frontOverhang: number;
  wheelRadius: number;
  track: number;
  sources: string[];
  precision: string;
};

/** Manufacturer dimensions in metres. Original interpreted bodywork, not licensed CAD.
 * Mirror span/tyres/track are interpreted where absent from the cited sheet. */
export const PARKING_VEHICLE_SPECS: ParkingVehicleSpec[] = [
  {
    id: "caddy",
    label: "Volkswagen Caddy compact van class, 2015",
    style: "van",
    length: 4.408,
    width: 1.793,
    mirrorWidth: 2.065,
    height: 1.836,
    wheelbase: 2.682,
    frontOverhang: 0.879,
    wheelRadius: 0.303,
    track: 1.54,
    sources: ["https://autocatalogarchive.com/wp-content/uploads/2019/06/VW-Caddy-Van-2015-UK-.pdf"],
    precision: "Manufacturer brochure dimension drawing; representative window van using the shared parametric van body. Tyres, track, trim and observed vehicle identity interpreted.",
  },
  {
    id: "a3",
    label: "Audi A3 Sportback class, 2020",
    style: "hatch",
    length: 4.34,
    width: 1.82,
    mirrorWidth: 2.04,
    height: 1.43,
    wheelbase: 2.64,
    frontOverhang: 0.9,
    wheelRadius: 0.31,
    track: 1.55,
    sources: [
      "https://uploads.audi-mediacenter.com/system/production/uploaded_files/16638/file/034dd413456320a449d1dea6302f8381f64dd556/PresseInformation_Audi_A3_Sportback.pdf?1585302671=&disposition=attachment",
    ],
    precision:
      "Rounded published Audi 2020 exterior dimensions. Mirror span and trim-specific details interpreted.",
  },
  {
    id: "bmw3",
    label: "BMW 320d saloon, F30 LCI 2015",
    style: "saloon",
    length: 4.633,
    width: 1.811,
    mirrorWidth: 2.031,
    height: 1.429,
    wheelbase: 2.81,
    frontOverhang: 0.779,
    wheelRadius: 0.316,
    track: 1.56,
    sources: [
      "https://www.press.bmwgroup.com/global/article/attachment/T0234765EN/349813/The_new_BMW_3_Series_Sedan_The_new_BMW_3_Series_Touring_Specifications_EN.pdf",
      "https://www.press.bmwgroup.com/global/article/attachment/T0214827EN/347575",
    ],
    precision:
      "May 2015 manufacturer specification and exterior dimension drawing; tyre/trim details interpreted.",
  },
  {
    id: "qashqai",
    label: "Nissan Qashqai J11, brochure 2017",
    style: "suv",
    length: 4.377,
    width: 1.806,
    mirrorWidth: 2.07,
    height: 1.59,
    wheelbase: 2.646,
    frontOverhang: 0.88,
    wheelRadius: 0.337,
    track: 1.565,
    sources: [
      "https://www.nissan-cdn.net/content/dam/Nissan/ch/fr/brochures/pkw/20170118-nissan-qashqai-chfr-brochure-listedeprix.pdf",
    ],
    precision:
      "Manufacturer dimension drawings, PDF pages 36-37. 2WD dimensions; body contours and trim interpreted.",
  },
  {
    id: "golf",
    label: "Volkswagen Golf VII, standard 2017",
    style: "hatch",
    length: 4.258,
    width: 1.799,
    mirrorWidth: 2.03,
    height: 1.452,
    wheelbase: 2.637,
    frontOverhang: 0.87,
    wheelRadius: 0.309,
    track: 1.54,
    sources: [
      "https://www.volkswagen-newsroom.com/en/vehicle-data-golf-7-profile-20039",
    ],
    precision:
      "VW factory archive standard 2017 model dimensions; mirror span and trim interpreted.",
  },
  {
    id: "octavia",
    label: "Skoda Octavia Combi, 2017 2WD",
    style: "estate",
    length: 4.667,
    width: 1.814,
    mirrorWidth: 2.03,
    height: 1.465,
    wheelbase: 2.686,
    frontOverhang: 0.886,
    wheelRadius: 0.315,
    track: 1.545,
    sources: [
      "https://cdn.skoda-storyboard.com/2017/03/170307-Geneva-2017-Press-Kit.pdf",
      "https://www.skoda-storyboard.com/en/press-kits/skoda-octavia-bestseller-in-new-top-shape-following-comprehensive-revisions/attachment/sk371_final-3/",
    ],
    precision:
      "Manufacturer dimensions and orthographic drawing; mirror span, roof fittings and body contours interpreted.",
  },
  {
    id: "up",
    label: "Volkswagen up! four-door, 2012",
    style: "city",
    length: 3.54,
    width: 1.641,
    mirrorWidth: 1.91,
    height: 1.478,
    wheelbase: 2.42,
    frontOverhang: 0.585,
    wheelRadius: 0.282,
    track: 1.43,
    sources: [
      "https://www.volkswagen-newsroom.com/en/up-four-door-driving-presentation-3073/up-four-door-overview-3116",
    ],
    precision:
      "Manufacturer length, width, mirror span, height, wheelbase and overhangs; wheel/trim details interpreted.",
  },
  {
    id: "transit",
    label: "Ford Transit MWB medium-roof shuttle, 2007 class",
    style: "van",
    length: 5.23,
    width: 1.974,
    mirrorWidth: 2.36,
    height: 2.363,
    wheelbase: 3.3,
    frontOverhang: 0.933,
    wheelRadius: 0.335,
    track: 1.82,
    sources: [
      "Existing project Ford 2007 technical drawing registration, fordTransitLayout.ts",
    ],
    precision:
      "Reuses the earlier project manufacturer dimensions; new white shuttle body interpreted. Original red courtyard Transit stays unchanged.",
  },
];
