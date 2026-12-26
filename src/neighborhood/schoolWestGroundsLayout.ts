import type { GroundPoint } from "./sceneTypes.ts";
import { groundRectangle } from "./sceneGeometry.ts";
import { TABLE_TENNIS_PAD } from "./schoolPlaygroundLayout.ts";
import { planterPoint, WEST_PLANTERS } from "./schoolWestGardenLayout.ts";
import { APRON_SHRUB_BED } from "./apronGardenLayout.ts";
import { groundPolygonRemainder, subtractGroundPolygon } from "./groundPolygonDifference.ts";
import {
  pathJunctionPolygon,
  SCHOOL_PATH_THEME,
  themePathStrip,
} from "./schoolPathTheme.ts";
type PavingMaterial = "slab" | "sett" | "brick";
export type PavingZone = {
  polygon: GroundPoint[];
  material: PavingMaterial;
  gridYaw?: number;
  color?: string;
  pitch?: readonly [number, number];
  bond?: "herringbone";
  gridOrigin?: readonly [number, number];
  gap?: number;
  role?: "path" | "field" | "pad" | "junction";
};
export type SandArea = {
  id: string;
  aerialPixels: GroundPoint[];
  polygon: GroundPoint[];
  shade: boolean;
  offsetXZ: GroundPoint;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const aerialGroundPoint = ([x, y]: readonly number[]): GroundPoint => [
  (x - 1250) * 0.2,
  (y - 1250) * 0.2,
];
const WEST_SOUTH_SAND_OFFSET: GroundPoint = [-0.6, 3.4];

// DOP20 pixel registration, read against the user's two annotated west-view sand areas.
// Tree-obscured edges are interpreted; these are not surveyed playground boundaries.
export const WEST_SAND_AREAS: SandArea[] = [
  {
    id: "north sand area",
    shade: false,
    offsetXZ: [0, 0],
    aerialPixels: [
      [987, 1291],
      [1062, 1295],
      [1062, 1339],
      [1049, 1344],
      [1055, 1364],
      [1039, 1379],
      [987, 1379],
      [978, 1353],
      [978, 1311],
    ],
    polygon: [],
  },
  {
    id: "south sand area with green shade sail",
    shade: true,
    // User correction: move the complete southern area screen-right and open a grass gap.
    offsetXZ: WEST_SOUTH_SAND_OFFSET,
    aerialPixels: [
      [988, 1380],
      [1022, 1377],
      [1039, 1383],
      [1058, 1390],
      [1064, 1412],
      [1052, 1422],
      [988, 1422],
      [980, 1407],
    ],
    polygon: [],
  },
].map((area) => {
  const mapped = area.aerialPixels.map((pixel) => {
    const [x,z]=aerialGroundPoint(pixel);
    return [x+area.offsetXZ[0],z+area.offsetXZ[1]];
  });
  // User's rectangular-border revision. Preserve the original image picks and
  // equipment registrations; square off within their existing extremal bounds.
  return ({
  ...area,
  aerialPixels: area.aerialPixels as GroundPoint[],
  offsetXZ: area.offsetXZ as GroundPoint,
  polygon: groundRectangle(Math.min(...mapped.map(p=>p[0])),Math.max(...mapped.map(p=>p[0])),Math.min(...mapped.map(p=>p[1])),Math.max(...mapped.map(p=>p[1]))),
});});

export const WEST_GROUNDS_MATERIALS = {
  slab: {
    color: "#a5a395",
    pitch: [0.5, 0.5] as const,
    gap: 0.006,
    roughness: 0.94,
  },
  sett: {
    color: "#777b6e",
    pitch: [0.14, 0.14] as const,
    gap: 0.005,
    roughness: 0.98,
  },
  brick: {
    color: "#957d71",
    pitch: [0.2, 0.1] as const,
    gap: 0.004,
    roughness: 0.96,
  },
  sand: "#b09a74",
  timber: "#796b54",
  sail: "#6fc4ae",
};

const rectangle = groundRectangle;

export const westPavingZones = (): PavingZone[] => {
  const zones: PavingZone[] = [];
  const add = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    material: PavingMaterial,
  ) =>
    zones.push({
      polygon: rectangle(x0, x1, z0, z1),
      material,
      role: material === "slab" ? "path" : "field",
    });
  // Pale slab grid around gray sett fields, with two muted red-brown insets.
  // DOP20 court footprint: approximately pixels 1076–1150 / 1280–1420.
  const xs = [-34.8, -33.5, -28.3, -26.8, -21.3, -20.0],
    zs = [6, 7.3, 12.5, 14, 19, 20.5, 26, 27.5, 32.6, 34];
  for (let x = 0; x < xs.length - 1; x++)
    for (let z = 0; z < zs.length - 1; z++) {
      const material =
        x % 2 === 0 || z % 2 === 0
          ? "slab"
          : (x === 1 && z === 1) || (x === 3 && z === 5)
            ? "brick"
            : "sett";
      if (x % 2 === 0 && z % 2 === 0)
        zones.push({
          polygon: pathJunctionPolygon(
            xs[x],
            xs[x + 1],
            zs[z],
            zs[z + 1],
            z > 0,
            z < zs.length - 2,
            x > 0,
            x < xs.length - 2 || z === 2,
          ),
          material: "slab",
          role: "junction",
          color: SCHOOL_PATH_THEME.junction,
          pitch: [0.45, 0.45],
        });
      else add(xs[x], xs[x + 1], zs[z], zs[z + 1], material);
    }
  // March 2025 yard photo: pale central slabs and thin brown edging within gray fields.
  add(-20, -4.8, 11.5, 12.0, "sett");
  add(-20, -4.8, 12.0, 14.2, "slab");
  add(-20, -4.8, 14.2, 16.3, "sett");
  // User correction: continue the same 2.2m red-edged path to the west door,
  // with gray sett shoulders instead of the former widening white pad.
  add(-4.8, -0.3, 11.5, 12.0, "sett");
  add(-4.8, -0.3, 12.0, 14.2, "slab");
  add(-4.8, -0.3, 14.2, 16.3, "sett");
  // Southern return and the landing at the newly positioned terrace stair foot.
  const bed = APRON_SHRUB_BED;
  add(-20, bed.minX, 24, bed.maxZ, "slab");
  add(bed.maxX, -3, 24, bed.maxZ, "slab");
  add(-20, -3, bed.maxZ, 27.8, "slab");
  add(-34.75, -16.0, 3.8, 6.0, "slab");
  // Gray apron between the former separate entrance arms, as marked by the user.
  add(-20.0, -8.4, 6.0, 11.5, "sett");
  // The Aula corner north of Z 6 is dirt around the fan bench and reserved bed.
  add(-8.4, -0.3, 7.5, 11.5, "sett");
  add(-20.0, -0.3, 16.3, 18.75, "sett");
  add(-20, -3, 18.75, bed.minZ, "sett");
  add(-20, bed.minX, bed.minZ, 24, "sett");
  add(bed.maxX, -3, bed.minZ, 24, "sett");
  // Western garden: gray paths visible in DOP20, with planted pockets left open.
  const gardenStart = zones.length;
  add(-61.6, -47.2, -13.2, -11.9, "sett");
  add(-61.6, -47.2, -1.3, 0, "sett");
  add(-61.6, -60.3, -11.9, -1.3, "sett");
  add(-48.5, -47.2, -11.9, -1.3, "sett");
  // User-confirmed ground-level paved table-tennis platform inside the loop.
  zones.push({ polygon: TABLE_TENNIS_PAD, material: "slab", role: "pad" });
  add(-60.3, -34.75, 0, 1.4, "sett");
  // Carry the 1.5m path around the wider flower bed, giving its south lawn the
  // same extra east-west span. Keep the two original planter loops in place;
  // their southern link now passes along the enlarged bed's northern side.
  add(-26.8, -25.3, -19.0, -5.0, "sett");
  // The paths hug each rotated brick bed rather than leaving rectangular lawn pockets.
  for (const bed of WEST_PLANTERS) {
    const l = bed.length / 2 + 0.1,
      w = bed.width / 2 + 0.1,
      path = 0.78;
    for (const strip of [
      rectangle(-l - path, l + path, -w - path, -w),
      rectangle(-l - path, l + path, w, w + path),
      rectangle(-l - path, -l, -w, w),
      rectangle(l, l + path, -w, w),
    ])
      zones.push({
        polygon: strip.map(([x, z]) => planterPoint(bed, x, z)),
        material: "sett",
        gridYaw: bed.yaw,
      });
  }
  const link = (a: GroundPoint, b: GroundPoint, width: number) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz),
      nx = ((-dz / length) * width) / 2,
      nz = ((dx / length) * width) / 2;
    zones.push({
      polygon: [
        [a[0] + nx, a[1] + nz],
        [b[0] + nx, b[1] + nz],
        [b[0] - nx, b[1] - nz],
        [a[0] - nx, a[1] - nz],
      ],
      material: "sett",
    });
  };
  link([-33.0, -11.55], [-33.5, -19.2], 1.0);
  link([-33.5, -19.2], [-26.0, -19.2], 1.0);
  // User-marked north garden access, joining the north approach to the bed paths.
  link([-30.45, -35.1], [-34.0, -15.0], 1.3);
  link([-33.0, -8.6], [-30.0, -6.5], 0.85);
  link([-27.05, -4.75], [-26.0, -4.75], 0.85);
  link([-29.0, -4.65], [-34.0, -4.0], 0.85);
  zones.push({
    polygon: [
      [-47.2, -13.2],
      [-33.7, -9.1],
      [-33.7, -7.7],
      [-47.2, -11.8],
    ],
    material: "sett",
  });
  const paved = zones.flatMap((zone, index): PavingZone[] => {
    if (zone.role === "junction") return [zone];
    if (zone.role === "path" || (index >= gardenStart && zone.role !== "pad"))
      return themePathStrip(zone.polygon).map((p) => ({ ...p, role: "path" }));
    if (zone.material === "sett" && index < gardenStart)
      return [
        {
          ...zone,
          color: SCHOOL_PATH_THEME.field,
          pitch: [0.2, 0.1],
          bond: "herringbone",
        },
      ];
    return [
      {
        ...zone,
        color:
          zone.material === "slab"
            ? SCHOOL_PATH_THEME.center
            : zone.material === "brick"
              ? SCHOOL_PATH_THEME.edge
              : zone.color,
      },
    ];
  });
  // Subtract retained paving before rendering each new link, so its ends cannot
  // add coplanar faces across the existing planter loops.
  const appendLink = (outline: GroundPoint[]) => {
    const additions = themePathStrip(outline).flatMap(patch =>
      groundPolygonRemainder([patch.polygon],paved.map(p=>p.polygon)).map(polygon=>({...patch,polygon,role:"path" as const})),
    );
    paved.push(...additions);
  };
  // Latest marked strip: carry the west side of the enlarged bed north to the
  // lower garden approach. Clip against the existing planter loops as well.
  appendLink(rectangle(-34.75,-33.25,-9.5,3.8));
  // A square-laid pale junction replaces the crooked/protruding approach caps.
  // Cut all branches back to this single pad; each interior point has one face.
  const junction = rectangle(-35,-32.2,-9.2,-7.4);
  return [
    ...paved.flatMap(patch=>subtractGroundPolygon(patch.polygon,junction).map(polygon=>({...patch,polygon}))),
    {polygon:junction,material:"slab" as const,color:SCHOOL_PATH_THEME.junction,
      pitch:[.45,.45] as const,gap:.006,gridYaw:0,gridOrigin:[-35,-9.2] as GroundPoint,role:"junction" as const},
  ];
};

export const pointInGroundPolygon = (
  x: number,
  z: number,
  polygon: GroundPoint[],
) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[i],
      [c, d] = polygon[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
      inside = !inside;
  }
  return inside;
};

export const WEST_SHADE_SAIL = {
  // Anchors lie inside the southern registered sand polygon. Heights are photo estimates.
  anchors: [
    [-49.4, 3.25, 28.2],
    [-42.5, 3.75, 28.8],
    [-41.9, 3.15, 32.7],
    [-48.8, 3.6, 33.0],
  ].map(
    ([x, h, z]) =>
      [x + WEST_SOUTH_SAND_OFFSET[0], h, z + WEST_SOUTH_SAND_OFFSET[1]] as [
        number,
        number,
        number,
      ],
  ),
};
