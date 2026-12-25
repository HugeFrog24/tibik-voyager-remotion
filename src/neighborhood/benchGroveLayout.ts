import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import { groundNoise } from "./groundSurfaceGeometry.ts";
import { groundRectangle } from "./sceneGeometry.ts";

export const BENCH_GROVE = {
  center: [11.5, 33.2] as const,
  size: [17, 7.2] as const,
  bushOutline: [
    [3, 29.5],
    [17.6, 29.5],
    [20.6, 33.2],
    [17.6, 36.9],
    [3, 36.9],
  ] as [number, number][],
  treeRowsZ: [30.3, 36.1] as const,
  treeXs: [5, 11.5, 18] as const,
  benchXs: [7.3, 15.7] as const,
  benchRowsZ: [31.3, 35.1] as const,
  passageHalfWidth: 0.65,
  benchAngle: Math.PI / 6,
  westPath: {centerX:1.5,width:1.4},
};
/** Preserve dirt access on both sides of the later paved western garden link. */
export const benchGroveGroundPolygons = () => {
  const c=BENCH_GROVE,z=c.center[1],x=c.westPath.centerX,half=c.westPath.width/2;
  return [c.bushOutline,
    groundRectangle(-2.7,x-half,z-.65,z+.65),
    groundRectangle(x+half,3,z-.65,z+.65),
    groundRectangle(19.5,22.2,z-.65,z+.65),
  ];
};
export const benchGroveLayout = (data: NeighborhoodData) => {
  const c = BENCH_GROVE,
    boxes: (FacadeBox & { rotationY?: number })[] = [];
  const benches: {
    center: [number, number, number];
    yaw: number;
    facing: [number, number];
  }[] = [];
  const foliage: {
    position: [number, number, number];
    scale: [number, number, number];
    color: string;
  }[] = [];
  const trees: {
    position: [number, number, number];
    height: number;
    inward: number;
  }[] = [];
  c.treeRowsZ.forEach((z, row) =>
    c.treeXs.forEach((x, i) =>
      trees.push({
        position: [x, terrainSurfaceHeight(data, x, z), z],
        height: [6.5, 7.1, 6.6][i] - 0.12 * row,
        inward: row === 0 ? 1 : -1,
      }),
    ),
  );
  c.benchRowsZ.forEach((z, row) =>
    c.benchXs.forEach((x, column) => {
      const y = terrainSurfaceHeight(data, x, z),
        back = row === 0 ? -1 : 1,
        yaw = c.benchAngle * (row === column ? 1 : -1),
        cos = Math.cos(yaw),
        sin = Math.sin(yaw),
        wood = "#98734b",
        metal = "#454c43";
      benches.push({
        center: [x, y, z],
        yaw,
        facing: [-back * sin, -back * cos],
      });
      const box = (
        position: [number, number, number],
        scale: [number, number, number],
        color: string,
      ) => {
        const dx = position[0] - x,
          dz = position[2] - z;
        boxes.push({
          position: [
            x + dx * cos + dz * sin,
            position[1],
            z - dx * sin + dz * cos,
          ],
          scale,
          color,
          rotationY: yaw,
        });
      };
      for (let i = 0; i < 5; i++)
        box([x, y + 0.45, z - 0.2 + i * 0.1], [2, 0.055, 0.086], wood);
      for (let i = 0; i < 3; i++)
        box(
          [x, y + 0.64 + i * 0.115, z + back * 0.27],
          [2, 0.098, 0.055],
          wood,
        );
      for (const dx of [-0.72, 0.72]) {
        for (const dz of [-0.17, 0.2])
          box([x + dx, y + 0.215, z + dz], [0.055, 0.43, 0.055], metal);
        box([x + dx, y + 0.395, z], [0.055, 0.055, 0.49], metal);
        box([x + dx, y + 0.46, z + back * 0.28], [0.045, 0.9, 0.045], metal);
      }
    }),
  );
  for (const [i, t] of trees.entries()) {
    const [x, y, z] = t.position,
      h = t.height;
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      foliage.push({
        position: [
          x + Math.cos(a) * 1.15,
          y + h * 0.75 + (n % 2) * 0.15,
          z + t.inward * 0.95 + Math.sin(a) * 0.95,
        ],
        scale: [1.65, h * 0.25, 1.7],
        color: ["#506f3c", "#638047", "#597941"][n % 3],
      });
    }
    foliage.push({
      position: [x, y + h * 0.77, z + t.inward * 0.85],
      scale: [1.7, h * 0.25, 1.8],
      color: i % 2 ? "#58753e" : "#5c7b43",
    });
  }
  // Five connected sides wrap around the seating. Omit a short interval at
  // each east/west mouth; allow for the actual clump radii, not just their centers.
  c.bushOutline.forEach(([ax, az], edge) => {
    const [bx, bz] = c.bushOutline[(edge + 1) % c.bushOutline.length];
    const count = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.48);
    for (let n = 0; n < count; n++) {
      const t = (n + 0.5) / count;
      const x = ax + (bx - ax) * t + (groundNoise(n, edge) - 0.5) * 0.08;
      const pz = az + (bz - az) * t + (groundNoise(edge, n + 3) - 0.5) * 0.08;
      if (Math.abs(pz - c.center[1]) < c.passageHalfWidth + 0.78) continue;
      for (let level = 0; level < 4; level++) {
        const y = terrainSurfaceHeight(data, x, pz) + 0.76 + level * 1.02;
        foliage.push({
          position: [x, y, pz],
          scale: [0.64 + groundNoise(n + 8, level) * 0.1, 0.7, 0.64],
          color: ["#456332", "#4d6c38", "#58743e"][(n + level + edge) % 3],
        });
      }
    }
  });
  return { boxes, trees, benches, foliage };
};
