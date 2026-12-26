import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { FoliagePlant, GroundPoint } from "./sceneTypes.ts";
import { parkedVehicleLayout } from "./parkingVehiclePlacement.ts";
import { pointInGroundPolygon } from "./schoolWestGroundsLayout.ts";

export const MEDI_MOBIL_ID = "DEST_DESTLIKA0000SG4U";
import { MEDI_MOBIL_IMAGE } from "./mediMobilAnchors.ts";
const mediImagePoint = ([x, y]: readonly number[]): GroundPoint => [
  x / 5 - 250,
  y / 5 - 250,
];
export const mediMobilRegistration = (data: NeighborhoodData) => {
  const b = data.buildings.find((b) => b.id === MEDI_MOBIL_ID)!;
  return {
    center: [
      (b.bounds[0] + b.bounds[2]) / 2,
      (b.bounds[1] + b.bounds[3]) / 2,
    ] as GroundPoint,
    wallRadius: (b.bounds[2] - b.bounds[0] + b.bounds[3] - b.bounds[1]) / 4,
    base: Math.min(...b.walls.filter((_, i) => i % 3 === 1)),
    sourceTop: Math.max(...b.walls.filter((_, i) => i % 3 === 1)),
    // DOP20 radial frequency count = 50; DOM1 roof annuli rise outwards.
    roofRadius: 19.2,
    ribs: 50,
    innerRoofY: 12.86,
    outerRoofY: 13.94,
    domeRadius: 2.45,
    domeTop: 13.7,
  };
};
const mediCircle = (
  center: GroundPoint,
  radius: number,
  n = 100,
): GroundPoint[] =>
  Array.from({ length: n }, (_, i) => [
    center[0] + radius * Math.cos((i * Math.PI * 2) / n),
    center[1] + radius * Math.sin((i * Math.PI * 2) / n),
  ]);
const rectangle = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
): GroundPoint[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
const corridor = (
  a: GroundPoint,
  b: GroundPoint,
  width: number,
): GroundPoint[] => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    n = Math.hypot(dx, dz),
    x = ((-dz / n) * width) / 2,
    z = ((dx / n) * width) / 2;
  return [
    [a[0] + x, a[1] + z],
    [b[0] + x, b[1] + z],
    [b[0] - x, b[1] - z],
    [a[0] - x, a[1] - z],
  ];
};
type Surface = {
  id: string;
  polygon: GroundPoint[];
  color: string;
  pitch: readonly [number, number];
  gap: number;
  stagger?: boolean;
};
export const mediMobilGround = (data: NeighborhoodData) => {
  const r = mediMobilRegistration(data),
    surfaces: Surface[] = [];
  const add = (
    id: string,
    polygon: GroundPoint[],
    color: string,
    paving = false,
  ) =>
    surfaces.push({
      id,
      polygon,
      color,
      pitch: paving ? [0.2, 0.1] : [1000, 1000],
      gap: paving ? 0.006 : 0,
      stagger: paving,
    });
  const road: GroundPoint[] = [
    [-66.57, 36.5],
    [-67.787, -4.291],
    [-68.787, -37.926],
  ];
  road
    .slice(1)
    .forEach((b, i) =>
      add(`Am Gastronom asphalt ${i}`, corridor(road[i], b, 4.4), "#62665f"),
    );
  const fork: GroundPoint[] = [
    [-81.743, -40.037],
    [-68.787, -37.926],
    [-46, -38.7],
  ];
  fork
    .slice(1)
    .forEach((b, i) =>
      add(`north fork pavers ${i}`, corridor(fork[i], b, 4.0), "#929589", true),
    );
  add(
    "northwest diagonal public footpath",
    corridor([-109.352, -69.204], [-81.743, -40.037], 2.7),
    "#aaa99a",
    true,
  );
  add(
    "north public footpath",
    corridor([-70.7, -70], [-68.787, -37.926], 1.6),
    "#aaa99a",
    true,
  );
  add(
    "parking fork connection",
    [
      [-99, -36.7],
      [-88.8, -36.7],
      [-82.8, -41],
      [-78.7, -37.5],
      [-88.8, -33.5],
      [-99, -33.5],
    ],
    "#96988a",
    true,
  );
  add(
    "north parking west",
    [
      [-102, -36.7],
      [-88.8, -36.7],
      [-89.1, -25.1],
      [-100.5, -25.1],
    ],
    "#96988a",
    true,
  );
  add(
    "north parking east",
    [
      [-88.9, -36.5],
      [-70.9, -35.3],
      [-68.4, -29.3],
      [-72.3, -22.3],
      [-82.8, -24.3],
    ],
    "#96988a",
    true,
  );
  add(
    "southeast parking shoulder",
    rectangle(-73.6, 7.6, -68.5, 15.9),
    "#8b8d7e",
    true,
  );
  add(
    "entrance approach",
    [
      [-79.7, -1.7],
      [-70.1, -0.8],
      [-69.9, 3.8],
      [-80.8, 4.7],
    ],
    "#9ca08f",
    true,
  );
  add(
    "garden seating apron",
    [
      [-89, 11],
      [-78, 8.5],
      [-75.5, 16.9],
      [-82, 20],
      [-90, 17],
    ],
    "#8d8e7c",
    true,
  );
  const inner = mediCircle(r.center, r.wallRadius + 0.05),
    outer = mediCircle(r.center, 20.25);
  outer.forEach((p, i) =>
    add(
      `facade path ${i}`,
      [
        inner[i],
        p,
        outer[(i + 1) % outer.length],
        inner[(i + 1) % inner.length],
      ],
      "#a09e8c",
      true,
    ),
  );
  return surfaces;
};
export const MEDI_MOBIL_SOIL = rectangle(-125, -70, -72.9, 45.4);
export const mediMobilLayout = (data: NeighborhoodData) => {
  const r = mediMobilRegistration(data),
    surfaces = mediMobilGround(data),
    y = (x: number, z: number): [number, number, number] => [
      x,
      terrainSurfaceHeight(data, x, z) + 0.009,
      z,
    ];
  const trees = [
    [-119, -19, 10.5, 3.4],
    [-116, 13, 9.3, 3.1],
    [-104, 23, 11, 3.7],
    [-77.5, -17, 9.5, 3.0],
    [-76, -8, 8.5, 2.4],
  ];
  const plants: FoliagePlant[] = trees.map(
    ([x, z, height, crownRadius], i) => ({
      id: `medi-tree-${i}`,
      position: [x, terrainSurfaceHeight(data, x, z), z],
      height,
      crownRadius,
    }),
  );
  // Source-correlated hedge line; intentionally leave the blue entrance open.
  for (let z = -26; z < 23; z += 1.17)
    if (z < -0.8 || z > 5.4)
      plants.push({
        id: `medi-hedge-${z.toFixed(2)}`,
        position: y(-74.2, z),
        height: 1.05 + (Math.sin(z * 1.7) + 1) * 0.19,
        crownRadius: 0.58,
        shrub: true,
      });
  for (let i = 0; i < 14; i++) {
    const a = 1.0 + i * 0.32,
      x = r.center[0] + Math.cos(a) * 21.6,
      z = r.center[1] + Math.sin(a) * 21.6;
    if (x < -87)
      plants.push({
        id: `medi-shrub-${i}`,
        position: y(x, z),
        height: 0.65 + (i % 4) * 0.16,
        crownRadius: 0.65,
        shrub: true,
      });
  }
  return {
    registration: r,
    surfaces,
    plants: plants.filter(
      (p) =>
        !p.shrub ||
        Array.from({ length: 25 }, (_, i) =>
          i === 24
            ? [p.position[0], p.position[2]]
            : [
                p.position[0] + Math.cos((i * Math.PI) / 12) * p.crownRadius,
                p.position[2] + Math.sin((i * Math.PI) / 12) * p.crownRadius,
              ],
        ).every(
          ([x, z]) =>
            !surfaces.some((s) => pointInGroundPolygon(x, z, s.polygon)),
        ),
    ),
    conifer: {
      id: "medi-entrance-spruce",
      position: [-77.2, terrainSurfaceHeight(data, -77.2, 5.9), 5.9] as [
        number,
        number,
        number,
      ],
      height: 7.1,
      crownRadius: 1.22,
    },
    cars: parkedVehicleLayout(
      data,
      MEDI_MOBIL_IMAGE.vehicles.map(([px, py, model, color, yaw], i) => ({
        id: `M${i + 1}`,
        center: mediImagePoint([px, py]),
        model,
        color,
        yaw,
      })),
      0.009,
    ),
    fences: [
      [
        [-73.8, -25.9],
        [-73.2, -4],
      ],
      [
        [-73.2, -4],
        [-72.8, -0.4],
      ],
      [
        [-72.8, 4.4],
        [-73, 22.9],
      ],
      [
        [-73, 22.9],
        [-112, 26.4],
      ],
      [
        [-112, 26.4],
        [-124, 15.7],
      ],
      [
        [-124, 15.7],
        [-124, -29],
      ],
      [
        [-124, -29],
        [-108, -34.2],
      ],
      [
        [-108, -34.2],
        [-103, -34.2],
      ],
    ] as [GroundPoint, GroundPoint][],
    gate: [y(-72.8, -0.4), y(-72.8, 4.4)] as const,
    northGate: [y(-100.5, -36.5), y(-94.3, -36.5)] as const,
    lamps: [y(-70.6, 5.4), y(-70.9, -36.2)],
    seating: y(-82.5, 14),
    bins: [y(-107.5, -33), y(-106.6, -33), y(-105.7, -33)],
    pedestrianSign: y(-72, -36.7),
  };
};
