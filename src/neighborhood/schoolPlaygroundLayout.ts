import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { eastFacingOutdoorBench } from "./outdoorBenchLayout.ts";

export type PlayPoint = [number, number, number];
export type PlayBox = {
  position: PlayPoint;
  scale: PlayPoint;
  color: string;
  material: "wood" | "concrete" | "paint";
  rotationY?: number;
};
export type PlayBar = {
  a: PlayPoint;
  b: PlayPoint;
  radius: number;
  color: string;
  material: "wood" | "rope" | "metal";
};

// User sketch: east-side tower, ladder immediately west, net farther west.
// The slide leaves the north side. Dimensions are interpreted, not surveyed.
/** @internal Test/build inspection API; retained outside the render graph. */
export const CLIMBING_FRAME = {
  towerX: -41.7,
  towerZ: 18.3,
  towerWidth: 1.8,
  towerDepth: 1.8,
  deckHeight: 1.35,
  guardHeight: 0.68,
  eaveHeight: 2.75,
  roofHeight: 3.35,
  ladderWestX: -44.05,
  netWestX: -47.25,
  frameHeight: 2.45,
  slideRun: 3.8,
  slideWidth: 0.72,
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const TABLE_TENNIS = {
  centerX: -54.4,
  centerZ: -6.6,
  // User's later visual size correction; interpreted dimensions, not regulation size.
  length: 3.7,
  width: 2.05,
  height: 0.76,
};
export const TABLE_TENNIS_PAD = [
  [-60.3, -11.9],
  [-48.5, -11.9],
  [-48.5, -1.3],
  [-60.3, -1.3],
] as [number, number][];

/** Two photo-confirmed benches at the north-west of the existing tennis platform.
 * Positions and facing direction interpret the north-up aerial, not a survey.
 */
export const northwestTennisBenchesLayout = (data: NeighborhoodData) =>
  [
    eastFacingOutdoorBench(data, [-59.2, -9.1], 1.8),
    eastFacingOutdoorBench(data, [-57.2, -10.8], 1.8, -Math.PI / 2),
  ];

export const climbingFrameLayout = (data: NeighborhoodData) => {
  const c = CLIMBING_FRAME,
    x = c.towerX,
    z = c.towerZ;
  const sandAt = (px: number, pz: number) =>
    terrainSurfaceHeight(data, px, pz) + 0.045;
  const ground = Math.max(
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        sandAt(x + (sx * c.towerWidth) / 2, z + (sz * c.towerDepth) / 2),
      ),
    ),
  );
  const deckY = ground + c.deckHeight,
    eaveY = ground + c.eaveHeight,
    topY = ground + c.roofHeight;
  const boxes: PlayBox[] = [],
    bars: PlayBar[] = [],
    knots: PlayPoint[] = [];
  const box = (position: PlayPoint, scale: PlayPoint, color = "#9b7952") =>
    boxes.push({ position, scale, color, material: "wood" });
  const timber = (a: PlayPoint, b: PlayPoint, radius = 0.075) =>
    bars.push({ a, b, radius, color: "#97734c", material: "wood" });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const px = x + (sx * c.towerWidth) / 2,
        pz = z + (sz * c.towerDepth) / 2;
      const bottom = sandAt(px, pz) - 0.18;
      box(
        [px, (bottom + eaveY) / 2, pz],
        [0.15, eaveY - bottom, 0.15],
        "#8c6b47",
      );
    }
  // Deck joists, then individual floorboards and boxed timber guard panels.
  for (const dz of [-0.73, 0.73])
    box([x, deckY - 0.14, z + dz], [1.95, 0.19, 0.14], "#806344");
  for (let i = 0; i < 13; i++)
    box(
      [x - 0.9 + ((i + 0.5) * 1.8) / 13, deckY - 0.025, z],
      [1.8 / 13 - 0.006, 0.075, 1.85],
      i % 3 ? "#a8875e" : "#92734f",
    );
  const guard = (a: [number, number], b: [number, number]) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz),
      n = Math.ceil(length / 0.13);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      box(
        [a[0] + dx * t, deckY + c.guardHeight / 2, a[1] + dz * t],
        [
          Math.abs(dx) > 0 ? length / n - 0.007 : 0.055,
          c.guardHeight - 0.035,
          Math.abs(dz) > 0 ? length / n - 0.007 : 0.055,
        ],
        i % 3 ? "#a17a50" : "#8a6845",
      );
    }
    timber(
      [a[0], deckY + c.guardHeight, a[1]],
      [b[0], deckY + c.guardHeight, b[1]],
      0.05,
    );
  };
  guard([x - 0.9, z + 0.9], [x + 0.9, z + 0.9]);
  guard([x + 0.9, z - 0.9], [x + 0.9, z + 0.9]);
  guard([x - 0.9, z - 0.9], [x - 0.5, z - 0.9]);
  guard([x + 0.5, z - 0.9], [x + 0.9, z - 0.9]);
  guard([x - 0.9, z - 0.9], [x - 0.9, z - 0.4]);
  guard([x - 0.9, z + 0.4], [x - 0.9, z + 0.9]);
  for (const sz of [-1, 1]) {
    timber(
      [x - 0.9, ground + 0.3, z + sz * 0.9],
      [x + 0.65, deckY - 0.2, z + sz * 0.9],
      0.045,
    );
    timber(
      [x - 0.95, eaveY, z + sz * 1.05],
      [x + 0.95, eaveY, z + sz * 1.05],
      0.055,
    );
  }
  // A ladder bay and red square-mesh rope climbing bay share a timber frame.
  const frameZ = z,
    frameTop = ground + c.frameHeight;
  for (const px of [c.netWestX, c.ladderWestX, x - 0.9]) {
    const bottom = sandAt(px, frameZ) - 0.18;
    box(
      [px, (bottom + frameTop) / 2, frameZ],
      [0.16, frameTop - bottom, 0.16],
      "#8e6e49",
    );
  }
  box(
    [(c.netWestX + x - 0.9) / 2, frameTop, frameZ],
    [x - 0.9 - c.netWestX + 0.18, 0.17, 0.17],
  );
  for (let rung = 0; rung < 8; rung++)
    timber(
      [c.ladderWestX + 0.08, ground + 0.25 + rung * 0.28, frameZ],
      [x - 0.98, ground + 0.25 + rung * 0.28, frameZ],
      0.044,
    );
  const cols = 7,
    rows = 5,
    net: PlayPoint[][] = [];
  for (let col = 0; col <= cols; col++) {
    net[col] = [];
    for (let row = 0; row <= rows; row++) {
      const u = col / cols,
        v = row / rows;
      const point: PlayPoint = [
        c.netWestX + 0.09 + u * (c.ladderWestX - c.netWestX - 0.18),
        ground + 0.23 + v * (c.frameHeight - 0.31),
        frameZ + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.08,
      ];
      net[col].push(point);
      knots.push(point);
    }
  }
  const rope = (a: PlayPoint, b: PlayPoint) =>
    bars.push({ a, b, radius: 0.019, color: "#b9362d", material: "rope" });
  for (let col = 0; col <= cols; col++)
    for (let row = 0; row <= rows; row++) {
      if (col < cols) rope(net[col][row], net[col + 1][row]);
      if (row < rows) rope(net[col][row], net[col][row + 1]);
    }
  // Four pitched roof faces over the standing platform.
  const corners: PlayPoint[] = [
    [x - 1.12, eaveY, z - 1.12],
    [x + 1.12, eaveY, z - 1.12],
    [x + 1.12, eaveY, z + 1.12],
    [x - 1.12, eaveY, z + 1.12],
  ];
  const roof: number[] = [];
  corners.forEach((corner, i) => {
    roof.push(...corner, x, topY, z, ...corners[(i + 1) % 4]);
  });
  // A curved metal slide exits north, bending slightly east as in the sketch.
  const slide: PlayPoint[] = [],
    slidePositions: number[] = [],
    slideIndices: number[] = [];
  const sections = 40,
    cross = [-0.43, -0.39, -0.35, -0.3, 0, 0.3, 0.35, 0.39, 0.43],
    rise = [0.15, 0.15, 0.07, 0, 0, 0, 0.07, 0.15, 0.15];
  const endX = x + 0.55,
    endZ = z - 0.9 - c.slideRun,
    endY = sandAt(endX, endZ) + 0.065;
  for (let i = 0; i <= sections; i++) {
    const t = i / sections,
      ease = t * t * (3 - 2 * t);
    const center: PlayPoint = [
      x + 0.55 * t,
      deckY + 0.035 + (endY - deckY - 0.035) * ease,
      z - 0.9 - c.slideRun * t,
    ];
    slide.push(center);
    cross.forEach((offset, j) =>
      slidePositions.push(
        center[0] + (offset * c.slideWidth) / 0.72,
        center[1] + rise[j],
        center[2],
      ),
    );
    if (i < sections)
      for (let j = 0; j < cross.length - 1; j++) {
        const a = i * cross.length + j,
          b = a + cross.length;
        slideIndices.push(a, a + 1, b + 1, a, b + 1, b);
      }
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < slide.length - 1; i++) {
      const a = slide[i],
        b = slide[i + 1];
      bars.push({
        a: [a[0] + sign * 0.41, a[1] + 0.155, a[2]],
        b: [b[0] + sign * 0.41, b[1] + 0.155, b[2]],
        radius: 0.018,
        color: "#afb6b4",
        material: "metal",
      });
    }
  for (const t of [0.2, 0.55]) {
    const p = slide[Math.round(t * sections)];
    timber(
      [p[0], sandAt(p[0], p[2]) - 0.1, p[2]],
      [p[0], p[1] - 0.03, p[2]],
      0.06,
    );
  }
  return {
    boxes,
    bars,
    knots,
    roof,
    slide,
    slidePositions,
    slideIndices,
    deckY,
    topY,
    ground,
  };
};

export const tableTennisLayout = (
  data: NeighborhoodData,
  t = TABLE_TENNIS,
  yaw = 0,
) => {
  // Scale horizontal supports with their own table, including the independent sports table.
  const lengthScale = t.length / 2.74, widthScale = t.width / 1.525;
  const boxes: PlayBox[] = [],
    bars: PlayBar[] = [];
  const point = (p: PlayPoint): PlayPoint => {
    const x = p[0] - t.centerX,
      z = p[2] - t.centerZ,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    return [t.centerX + x * c + z * s, p[1], t.centerZ - x * s + z * c];
  };
  const groundAt = (x: number, z: number) => {
    const p = point([x, 0, z]);
    return terrainSurfaceHeight(data, p[0], p[2]);
  };
  const top =
    Math.max(
      ...[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) =>
          groundAt(t.centerX + sx * 0.82 * lengthScale, t.centerZ + sz * 0.48 * widthScale),
        ),
      ),
    ) + t.height;
  const box = (
    position: PlayPoint,
    scale: PlayPoint,
    color: string,
    material: PlayBox["material"] = "concrete",
  ) =>
    boxes.push({
      position: point(position),
      scale,
      color,
      material,
      rotationY: yaw,
    });
  box(
    [t.centerX, top - 0.045, t.centerZ],
    [t.length, 0.09, t.width],
    "#b7bcb3",
  );
  box(
    [t.centerX, top + 0.003, t.centerZ],
    [t.length - 0.025, 0.012, t.width - 0.025],
    "#627f88",
    "paint",
  );
  for (const side of [-1, 1]) {
    const px = t.centerX + side * 0.8 * lengthScale,
      floor = groundAt(px, t.centerZ) + 0.008;
    box(
      [px, (floor + top - 0.1) / 2, t.centerZ],
      [0.23 * lengthScale, top - 0.1 - floor, 1.03 * widthScale],
      "#a1a99e",
    );
    box([px, floor + 0.045, t.centerZ], [0.6 * lengthScale, 0.09, 1.17 * widthScale], "#b0b6aa");
    box(
      [t.centerX, top + 0.013, t.centerZ + side * (t.width / 2 - 0.025)],
      [t.length - 0.035, 0.008, 0.02],
      "#e4e6d9",
      "paint",
    );
    box(
      [t.centerX + side * (t.length / 2 - 0.025), top + 0.013, t.centerZ],
      [0.02, 0.008, t.width - 0.035],
      "#e4e6d9",
      "paint",
    );
  }
  box(
    [t.centerX, top + 0.014, t.centerZ],
    [t.length - 0.035, 0.008, 0.012],
    "#e4e6d9",
    "paint",
  );
  const wire = (a: PlayPoint, b: PlayPoint, radius = 0.004) =>
    bars.push({
      a: point(a),
      b: point(b),
      radius,
      color: "#66716b",
      material: "metal",
    });
  for (const side of [-1, 1])
    wire(
      [t.centerX, top, t.centerZ + side * (t.width / 2 + 0.05)],
      [t.centerX, top + 0.17, t.centerZ + side * (t.width / 2 + 0.05)],
      0.016,
    );
  for (let row = 0; row <= 3; row++)
    wire(
      [t.centerX, top + 0.02 + row * 0.045, t.centerZ - t.width / 2 - 0.05],
      [t.centerX, top + 0.02 + row * 0.045, t.centerZ + t.width / 2 + 0.05],
    );
  for (let col = 0; col <= 30; col++) {
    const pz = t.centerZ - t.width / 2 + (col / 30) * t.width;
    wire([t.centerX, top + 0.02, pz], [t.centerX, top + 0.155, pz]);
  }
  return { boxes, bars, top };
};
