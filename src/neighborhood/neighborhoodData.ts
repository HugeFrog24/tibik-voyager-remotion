export type NeighborhoodBuilding = {
  id: string;
  function: string;
  bounds: [number, number, number, number];
  height: number;
  source: string;
  walls: number[];
  roofs: number[];
  ground: number[];
};

export type SchoolFacadeSource = {
  sourceWallIndex: number;
  sourceTriangleOffsets: number[];
  points: [number, number, number][];
};

export type SchoolCourtyardFacade = SchoolFacadeSource & {
  courtyard: string;
  profile: "teaching-two" | "teaching-one-low" | "teaching-three" | "teaching-three-low" | "link-north" | "link-south" | "stair-end";
};

export type SchoolEastFacade = SchoolFacadeSource & {
  profile: "blank-gable" | "upper-glazed-gable" | "gym-hall" | "link-south";
};

export type SchoolSouthFacade = SchoolFacadeSource & {
  profile: "teaching-front" | "teaching-three" | "teaching-upper" | "hall-return";
};

export type SchoolWestFacade = SchoolFacadeSource & {
  profile: "blank-gable" | "aula" | "link-entry" | "van-high-strip";
};

export type AwoFacadeSource = SchoolFacadeSource & {
  buildingId: string;
  profile: "green-curve" | "white-wing" | "courtyard" | "pavilion" | "legacy";
};

export type ResidentialFacadeSource = SchoolFacadeSource & {
  buildingId: string;
  profile: "north" | "glass-stair";
};

export type NeighborhoodData = {
  address: string;
  center: { lat: number; lon: number; easting: number; northing: number };
  crs: string;
  gridNorthConvergenceDegrees: number;
  verticalDatum: string;
  baseElevation: number;
  sizeMeters: number;
  terrain: { divisions: number; heights: number[] };
  buildings: NeighborhoodBuilding[];
  schoolCourtyardFacades: SchoolCourtyardFacade[];
  schoolRoofStepFacades: (SchoolFacadeSource & { glazed: boolean })[];
  schoolEastFacades: SchoolEastFacade[];
  schoolSouthFacades: SchoolSouthFacade[];
  schoolWestFacades: SchoolWestFacade[];
  schoolAlternativeEntrance: SchoolFacadeSource;
  schoolNorthSideAccessFacade: SchoolFacadeSource;
  awoFacades: AwoFacadeSource[];
  residentialFacades: ResidentialFacadeSource[];
  zerbsterSouthFacade?: SchoolFacadeSource & {buildingId:string};
  westGrassBoundary: [number, number][];
  westGroundTrees: { id: string; aerialPixel: [number, number]; position: [number, number, number]; height: number; crownRadius: number; heightSource: string }[];
  perimeterTrees: {id:string;side:string;position:[number,number,number];height:number;crownRadius:number;heightSource:string}[];
  approvedTreeAdditions?: {
    id: string; zone: string; auditCrownIds: string[];
    position: [number, number, number]; height: number; crownRadius: number;
    heightSource: string; domTopElevation: number; dgmRootElevation: number;
    aerialPixel: [number, number];
  }[];
  trees: {
    id: number;
    position: [number, number, number];
    height: number;
    crownRadius: number;
  }[];
  paths: { id: number; kind: string; name: string; points: [number, number, number][] }[];
  perimeterWays: {id:number;tags:Record<string,string>;points:[number,number][]}[];
};

/** Local axes: +X grid east, +Y up, -Z grid north; 1 scene unit = 1 m. */
export const terrainHeight = (data: NeighborhoodData, x: number, z: number) => {
  const { divisions, heights } = data.terrain;
  const col = Math.max(0, Math.min(divisions, (x / data.sizeMeters + 0.5) * divisions));
  const row = Math.max(0, Math.min(divisions, (z / data.sizeMeters + 0.5) * divisions));
  const c0 = Math.floor(col);
  const r0 = Math.floor(row);
  const c1 = Math.min(divisions, c0 + 1);
  const r1 = Math.min(divisions, r0 + 1);
  const u = col - c0;
  const v = row - r0;
  const sample = (r: number, c: number) => heights[r * (divisions + 1) + c];
  return (1 - v) * ((1 - u) * sample(r0, c0) + u * sample(r0, c1))
    + v * ((1 - u) * sample(r1, c0) + u * sample(r1, c1));
};

/** Height on the actual two-triangle terrain cell, rather than a bilinear approximation. */
export const terrainSurfaceHeight = (data: NeighborhoodData, x: number, z: number) => {
  const { divisions: n, heights } = data.terrain;
  const c = Math.max(0, Math.min(n - 1e-8, (x / data.sizeMeters + 0.5) * n));
  const r = Math.max(0, Math.min(n - 1e-8, (z / data.sizeMeters + 0.5) * n));
  const col = Math.floor(c), row = Math.floor(r), u = c - col, v = r - row;
  const a = heights[row * (n + 1) + col], b = heights[row * (n + 1) + col + 1];
  const d = heights[(row + 1) * (n + 1) + col], e = heights[(row + 1) * (n + 1) + col + 1];
  return u + v <= 1 ? a + u * (b - a) + v * (d - a) : e + (1 - u) * (d - e) + (1 - v) * (b - e);
};

export const neighborhoodCamera = (seconds: number, azimuth: number, altitude: number, distance: number, orbit: boolean,
  focus: readonly [number, number, number] = [0, 10, 0]) => {
  // An elevated inspection orbit; the camera stays outside the crop and above its roofs.
  const angle = azimuth * Math.PI / 180 + (orbit ? seconds / 24 * Math.PI * 0.62 : 0);
  return { position: [focus[0] + Math.sin(angle) * distance, altitude, focus[2] + Math.cos(angle) * distance] as const,
    target: focus };
};
