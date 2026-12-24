export const APRON_SHRUB_BED = {
  minX: -14,
  maxX: -7.7,
  minZ: 20,
  maxZ: 25.8,
  tree: [-10.85, 22.9] as const,
  treeHeight: 5.7,
};
export const apronBedEastEdge = (z: number) =>
  -7.888 + (z - 18.972) * (0.186 / (26.222 - 18.972));
export const APRON_SHRUB_POLYGON: [number, number][] = [
  [APRON_SHRUB_BED.minX, APRON_SHRUB_BED.minZ],
  [apronBedEastEdge(APRON_SHRUB_BED.minZ), APRON_SHRUB_BED.minZ],
  [apronBedEastEdge(APRON_SHRUB_BED.maxZ), APRON_SHRUB_BED.maxZ],
  [APRON_SHRUB_BED.minX, APRON_SHRUB_BED.maxZ],
];
// Later user annotation: taller individual shrubs emerge from the low groundcover.
export const TALL_APRON_SHRUBS = [
  { center: [-12.6, 21.2], height: 1.45, radius: 0.52 },
  { center: [-9.2, 21.25], height: 1.7, radius: 0.57 },
  { center: [-13.0, 24.2], height: 1.28, radius: 0.48 },
  { center: [-11.3, 25.0], height: 1.55, radius: 0.51 },
  { center: [-8.75, 24.1], height: 1.35, radius: 0.49 },
] as const;
