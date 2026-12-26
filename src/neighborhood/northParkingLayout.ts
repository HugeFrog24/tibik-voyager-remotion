import type { NeighborhoodData } from "./neighborhoodData.ts";
import {
  parkedVehicleLayout,
  parkedVehiclePoint,
} from "./parkingVehiclePlacement.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { groundPolygonRemainder } from "./groundPolygonDifference.ts";
import { SCHOOL_NORTH, ENTRANCE_PAVING } from "./schoolNorthLayout.ts";

/** DOP20 + navigated July 2022 Street View: perpendicular west slab pocket,
 * parallel curb row farther east. Brands, plates and occupancy are synthesized;
 * centres/axes follow visible aerial footprints, not ownership or staff records. */
const NORTH_PARKED_CARS = [
  { id: "P01", model: "up", center: [-5.5, -49.3], yaw: 0, color: "#4d8c99" },
  {
    id: "P02",
    model: "golf",
    center: [-2.8, -49.3],
    yaw: Math.PI,
    color: "#333a3e",
  },
  {
    id: "P03",
    model: "qashqai",
    center: [-0.1, -49.4],
    yaw: 0,
    color: "#8b4c3a",
  },
  { id: "P04", model: "a3", center: [5.0, -49.25], yaw: 0, color: "#71879d" },
  {
    id: "P05",
    model: "transit",
    center: [9.3, -49.7],
    yaw: 0,
    color: "#e1e4dc",
  },
  {
    id: "P06",
    model: "octavia",
    center: [12.0, -49.6],
    yaw: Math.PI,
    color: "#d6dbd4",
  },
  { id: "P07", model: "up", center: [14.7, -49.5], yaw: 0, color: "#ba913c" },
  {
    id: "P08",
    model: "bmw3",
    center: [17.4, -49.5],
    yaw: Math.PI,
    color: "#53595a",
  },
  {
    id: "P09",
    model: "qashqai",
    center: [20.2, -49.5],
    yaw: 0,
    color: "#e2e3d9",
  },
  {
    id: "P10",
    model: "golf",
    center: [37.8, -47.7],
    yaw: Math.PI / 2 + 0.015,
    color: "#b4b8af",
  },
  {
    id: "P11",
    model: "bmw3",
    center: [43.5, -47.7],
    yaw: Math.PI / 2 + 0.015,
    color: "#323b43",
  },
  {
    id: "P12",
    model: "a3",
    center: [49.1, -47.9],
    yaw: -Math.PI / 2 + 0.015,
    color: "#922e37",
  },
  {
    id: "P13",
    model: "golf",
    center: [55.4, -48.0],
    yaw: Math.PI / 2 + 0.015,
    color: "#a63540",
  },
  {
    id: "P14",
    model: "bmw3",
    center: [62.3, -48.1],
    yaw: Math.PI / 2 + 0.015,
    color: "#36536d",
  },
  {
    id: "P15",
    model: "up",
    center: [68.2, -48.1],
    yaw: -Math.PI / 2 + 0.015,
    color: "#d7dcda",
  },
  {
    id: "P16",
    model: "qashqai",
    center: [74.1, -48.2],
    yaw: -Math.PI / 2 + 0.015,
    color: "#5d655b",
  },
  {
    id: "P17",
    model: "golf",
    center: [79.6, -48.3],
    yaw: Math.PI / 2 + 0.015,
    color: "#343e42",
  },
  {
    id: "P18",
    model: "octavia",
    center: [102.1, -49.0],
    yaw: -Math.PI / 2 + 0.015,
    color: "#d9ddd7",
  },
  {
    id: "P19",
    model: "a3",
    center: [109.0, -49.1],
    yaw: Math.PI / 2 + 0.015,
    color: "#547c9a",
  },
  {
    id: "P20",
    model: "bmw3",
    center: [115.0, -49.2],
    yaw: Math.PI / 2 + 0.015,
    color: "#4e5357",
  },
] as const;

const NORTH_PARKING_SURFACES: {
  id: string;
  kind: "slab" | "asphalt";
  polygon: GroundPoint[];
}[] = [
  {
    id: "west slab pocket",
    kind: "slab",
    polygon: [
      [-9, -51.1],
      [-6, -52.0],
      [7.7, -52.4],
      [8.2, -53.2],
      [10.8, -53.2],
      [11.3, -52.6],
      [22.7, -52.8],
      [24.8, -50.0],
      [24.8, -46.8],
      [-9, -46.2],
    ],
  },
  {
    id: "Oebisfelder parking approach",
    kind: "asphalt",
    polygon: [
      [-12, -49.0],
      [27, -49.5],
      [84, -50.5],
      [126, -51.3],
      [126, -43.1],
      [-12, -40.0],
    ],
  },
];
/** Retained canopy-root islands; the new surface does not relocate any tree. */
const treeIslands: GroundPoint[] = [
  [-10.5, -50.5],
  [4.5, -52.5],
  [30.5, -51.5],
  [35.5, -50.5],
  [91.5, -49.5],
];
export const northParkingSoilIslands = () =>
  treeIslands.map(([x, z]) =>
    Array.from(
      { length: 20 },
      (_, i): GroundPoint => [
        x + Math.cos((i * Math.PI) / 10) * 0.9,
        z + Math.sin((i * Math.PI) / 10) * 0.9,
      ],
    ),
  );
export const northParkingGroundLayout = () => {
  const sidewalk: GroundPoint[] = [
    [-26, ENTRANCE_PAVING.sidewalkFront - 0.15],
    [30, ENTRANCE_PAVING.sidewalkFront - 0.15],
    [30, ENTRANCE_PAVING.sidewalkBack],
    [-26, ENTRANCE_PAVING.sidewalkBack],
  ].map(([x, z]) =>
    parkedVehiclePoint(
      [SCHOOL_NORTH.origin[0], SCHOOL_NORTH.origin[2]],
      SCHOOL_NORTH.yaw,
      x,
      z,
    ),
  );
  const holes = northParkingSoilIslands();
  return NORTH_PARKING_SURFACES.flatMap((p, i) =>
    groundPolygonRemainder(
      [p.polygon],
      [...holes, sidewalk, ...(i ? [NORTH_PARKING_SURFACES[0].polygon] : [])],
    ).map((polygon) => ({ ...p, polygon })),
  );
};

export const northParkingLayout = (data: NeighborhoodData) =>
  parkedVehicleLayout(data, NORTH_PARKED_CARS);
