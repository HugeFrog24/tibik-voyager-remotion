import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";

/** DOP20/retained OSM + July 2022 live Street View in both directions. Widths,
 * kerbs, fixture offsets, hidden repeats and repair details are interpreted. */
const EAST_STREET = {
  startX: -76,
  endX: 214,
  halfRoad: 3.75,
  walkWidth: 2.4,
  kerbWidth: 0.16,
} as const;
type Surface = {
  id: string;
  polygon: GroundPoint[];
  color: string;
  pitch: readonly [number, number];
  gap: number;
  stagger?: boolean;
  gridYaw?: number;
};
type Edge = { id: string; points: GroundPoint[]; side: number };
type Mark = {
  id: string;
  kind: "center" | "edge" | "mouth";
  polygon: GroundPoint[];
};

const easternStreetAxis = (data: NeighborhoodData): GroundPoint[] =>
  [159845921, 1279374831, 1279374832].flatMap((id, i) =>
    data.paths
      .find((p) => p.id === id)!
      .points.slice(i ? 1 : 0)
      .map(([x, , z]): GroundPoint => [x, z]),
  );

const onAxis = (axis: GroundPoint[], x: number, across = 0): GroundPoint => {
  const i = axis.findIndex((b, i) => i > 0 && axis[i - 1][0] <= x && b[0] >= x);
  const a = axis[i - 1],
    b = axis[i],
    slope = (b[1] - a[1]) / (b[0] - a[0]),
    n = Math.hypot(1, slope);
  return [x - (across * slope) / n, a[1] + (x - a[0]) * slope + across / n];
};
const section = (
  axis: GroundPoint[],
  a: number,
  b: number,
  v: number,
): GroundPoint[] => [
  onAxis(axis, a, v),
  ...axis.filter(([x]) => x > a && x < b).map(([x]) => onAxis(axis, x, v)),
  onAxis(axis, b, v),
];
const band = (
  axis: GroundPoint[],
  a: number,
  b: number,
  near: number,
  far: number,
): GroundPoint[] => [
  ...section(axis, a, b, near),
  ...section(axis, a, b, far).reverse(),
];
const quad = (
  a: GroundPoint,
  b: GroundPoint,
  c: GroundPoint,
  steps = 8,
): GroundPoint[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return [
      (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0],
      (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1],
    ];
  });
const offset = (
  path: GroundPoint[],
  width: number,
  side: number,
): GroundPoint[] =>
  path.map((p, i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      n = Math.hypot(dx, dz);
    return [p[0] + (side * width * dz) / n, p[1] - (side * width * dx) / n];
  });
const ribbon = (
  path: GroundPoint[],
  width: number,
  side: number,
): GroundPoint[] => [...path, ...offset(path, width, side).reverse()];

/** Sidewalks lower gently at the crossing, the school car gate and driveways.
 * Heights are small additions to the retained DGM, not a resurveyed street grade. */
export const streetWalkOffset = (x: number) => {
  const ramps: [number, number][] = [
    [-22.1, 1.8],
    [-15.5, 2.1],
    [-3, 4.2],
    [20.2, 3.8],
    [34.2, 4.4],
  ];
  const clear = Math.min(
    ...ramps.map(([c, w]) => Math.max(0, Math.abs(x - c) - w)),
  );
  return 0.008 + 0.037 * Math.min(1, clear / 2.5);
};

export const easternStreetLamps = (data: NeighborhoodData) => {
  const axis = easternStreetAxis(data);
  const sites = [10.5, 47.5, 84, 122, 171, 213.4].map((x, i) => {
    const a = onAxis(axis, x),
      b = onAxis(axis, x, 1);
    return {
      id: `east-main-${i + 1}`,
      center: onAxis(axis, x, -5.05),
      toward: [b[0] - a[0], b[1] - a[1]] as GroundPoint,
      height: 8.7,
      arm: 1.85,
      kind: "street" as const,
    };
  });
  sites.push({
    id: "tangermuender-mouth",
    center: [206.2, 17.8],
    toward: [-1, 0],
    height: 8.7,
    arm: 1.85,
    kind: "street",
  });
  return sites.map((l) => ({
    ...l,
    position: [
      l.center[0],
      terrainSurfaceHeight(data, ...l.center) + streetWalkOffset(l.center[0]),
      l.center[1],
    ] as [number, number, number],
    yaw: Math.atan2(l.toward[0], l.toward[1]),
  }));
};

export const easternStreetPlan = (data: NeighborhoodData) => {
  const axis = easternStreetAxis(data),
    c = EAST_STREET,
    roads: Surface[] = [],
    walks: Surface[] = [],
    edges: Edge[] = [],
    marks: Mark[] = [];
  const surface = (
    id: string,
    polygon: GroundPoint[],
    color: string,
    tiled = false,
  ): Surface => ({
    id,
    polygon,
    color,
    pitch: tiled ? [0.4, 0.4] : [1000, 1000],
    gap: tiled ? 0.005 : 0,
    stagger: tiled,
  });
  roads.push(
    surface(
      "main-carriageway",
      band(axis, c.startX, c.endX, -c.halfRoad, c.halfRoad),
      "#76766f",
    ),
  );
  const mainWalk = (a: number, b: number, side: number) => {
    walks.push(
      surface(
        `main-walk-${side}-${a}`,
        band(axis, a, b, side * c.halfRoad, side * (c.halfRoad + c.walkWidth)),
        side < 0 ? "#929286" : "#99968a",
        true,
      ),
    );
    edges.push({
      id: `main-kerb-${side}-${a}`,
      points: section(axis, a, b, side * c.halfRoad),
      side: -side,
    });
  };
  for (const [a, b] of [
    [c.startX, -75],
    [-57, 190],
  ])
    mainWalk(a, b, -1);
  for (const [a, b] of [
    [c.startX, -55.4],
    [-35.9, -7.2],
    [1.2, 13.8],
    [43.5, c.endX],
  ])
    mainWalk(a, b, 1);

  const mouth = (
    id: string,
    left: GroundPoint[],
    right: GroundPoint[],
    side: number,
    walk = 2.4,
  ) => {
    roads.push(surface(id, [...left, ...[...right].reverse()], "#76766f"));
    for (const [tag, path, normal] of [
      ["west", left, -side],
      ["east", right, side],
    ] as const) {
      edges.push({ id: `${id}-${tag}`, points: path, side: normal });
      walks.push(
        surface(
          `${id}-${tag}-walk`,
          ribbon(path, walk, normal),
          side < 0 ? "#929286" : "#99968a",
          true,
        ),
      );
    }
  };
  mouth(
    "am-gastronom-mouth",
    [
      ...quad(onAxis(axis, -75, -c.halfRoad), [-69.5, 50.51], [-69.5, 44]),
      [-69.8, 36.5],
    ],
    [
      ...quad(onAxis(axis, -57, -c.halfRoad), [-62.6, 50.51], [-62.6, 44]),
      [-62.9, 36.5],
    ],
    -1,
  );
  mouth(
    "schoenebecker-mouth",
    [
      ...quad(onAxis(axis, -55.4, c.halfRoad), [-49.2, 58.05], [-49.2, 63.4]),
      [-49.3, 65.3],
    ],
    [
      ...quad(onAxis(axis, -35.9, c.halfRoad), [-42.0, 58.05], [-42.0, 63.4]),
      [-42.1, 65.3],
    ],
    1,
    1.7,
  );
  // Two actual southern access mouths share a paved fork. Keep the centre wedge
  // and the small construction-era crossing separate from the public roadway.
  mouth(
    "awo-access-mouth",
    [
      ...quad(onAxis(axis, 13.8, c.halfRoad), [17.0, 56.6], [17.0, 59.2]),
      [14.3, 69.3],
    ],
    [
      ...quad(onAxis(axis, 26.8, c.halfRoad), [22.5, 56.6], [22.5, 59.2]),
      [19.8, 69.3],
    ],
    1,
    1.4,
  );
  mouth(
    "residential-access-mouth",
    [
      ...quad(onAxis(axis, 26.8, c.halfRoad), [31.5, 55.8], [31.8, 59]),
      [34.1, 63.5],
      [39.8, 66.4],
      [48.8, 66.5],
      [62.2, 66.0],
    ],
    [
      ...quad(onAxis(axis, 43.5, c.halfRoad), [37.0, 55.0], [37.0, 58.6]),
      [39.1, 61.1],
      [43.0, 62.2],
      [49.8, 62.8],
      [62.2, 62.8],
    ],
    1,
    0.65,
  );
  roads.push(
    surface(
      "temporary-gate-apron",
      band(axis, -7.2, 1.2, c.halfRoad, c.halfRoad + c.walkWidth),
      "#858378",
    ),
  );
  // Retained source way 1300227339 reaches this frontage lane. Its eastward
  // continuation is re-aligned to DOP20 car footprints and the residential
  // approach paving. The old OSM-extrapolated lane crossed the planting beds.
  // Street View points at (100.26,65.29) and (163.52,65.25) corroborate this aisle.
  // Stop before the kiosk/utility footprints; do not invent an eastern road exit.
  const frontageSouth: GroundPoint[] = [
    [62.2, 66],
    [110, 66],
    [151, 66],
    [169.2, 66],
  ];
  const frontageNorth: GroundPoint[] = [
    [62.2, 62.8],
    [110, 62.8],
    [151, 62.8],
    [169.2, 62.8],
  ];
  roads.push(
    surface(
      "residential-frontage-lane",
      [...frontageSouth, ...[...frontageNorth].reverse()],
      "#929387",
    ),
  );
  roads.push(
    surface(
      "frontage-parking-apron",
      [
        [62.2, 57.6],
        [110, 57.6],
        [151, 57.6],
        [169.2, 57.6],
        ...[...frontageNorth].reverse(),
      ],
      "#97978a",
    ),
  );
  // These are jointed concrete panels, with no painted parking-bay divisions.
  for (const p of roads.filter(
    (p) =>
      p.id === "residential-frontage-lane" || p.id === "frontage-parking-apron",
  )) {
    p.pitch = p.id === "frontage-parking-apron" ? [2.65, 5.2] : [3, 3.2];
    p.gap = 0.014;
    p.gridYaw = 0;
  }
  // ResidentialGrounds owns the herringbone footways and entrance links.

  mouth(
    "tangermuender-junction",
    [
      ...quad(onAxis(axis, 190, -c.halfRoad), [197.45, 31.0], [197.45, 24.0]),
      [197.0, 14.2],
    ],
    [
      ...quad(
        onAxis(axis, c.endX, -c.halfRoad),
        [204.65, 28.7],
        [204.65, 23.5],
      ),
      [204.2, 14.2],
    ],
    -1,
    2.4,
  );

  const paint = (
    id: string,
    kind: Mark["kind"],
    x: number,
    v: number,
    length: number,
    width: number,
  ) =>
    marks.push({
      id,
      kind,
      polygon: band(
        axis,
        x - length / 2,
        x + length / 2,
        v - width / 2,
        v + width / 2,
      ),
    });
  // Preserve all seven existing zebra stripes. Only continue the approach paint;
  // no new stop bars, arrows, cycle lanes or second crossing are fabricated.
  paint("zebra-west-solid", "center", -27.9, 0, 8.2, 0.13);
  paint("zebra-east-solid", "center", -7.5, 0, 25.9, 0.13);
  for (let x = 10.5, i = 0; x < c.endX - 1.6; x += 9, i++)
    paint(`east-center-${i}`, "center", x, 0, 3, 0.13);
  for (const [a, b, side] of [
    [-75, -55.4, -1],
    [-35.9, -25, 1],
    [179, 191, -1],
  ]) {
    for (let x = a, i = 0; x < b; x += 3.8, i++)
      paint(
        `edge-${a}-${i}`,
        "edge",
        x,
        side * 3.35,
        Math.min(2.6, b - x),
        0.14,
      );
  }
  // The return survey resolves a long solid south-side edge, rather than the
  // previously interpreted short dashes. Keep it separate from centre paint.
  paint("south-frontage-solid-edge", "edge", 148.75, 3.35, 41.5, 0.14);
  // Broad broken priority line at the real eastern northbound street mouth.
  for (let x = 197.8, i = 0; x < 205.8; x += 2, i++)
    paint(`tangermuender-mouth-${i}`, "mouth", x, -3.45, 1.1, 0.25);

  // A small white X lies in the opposite lane, visible from Tangermuender.
  // Photo interpretation; this is not an extra crossing or a stop bar.
  const cross = onAxis(axis, 201.6, 1.65),
    before = onAxis(axis, 200.6),
    after = onAxis(axis, 202.6),
    roadYaw = Math.atan2(after[1] - before[1], after[0] - before[0]);
  for (const [i, angle] of [-0.55, 0.55].entries()) {
    const a = roadYaw + angle,
      c = Math.cos(a),
      s = Math.sin(a);
    marks.push({
      id: `tangermuender-opposite-cross-${i}`,
      kind: "mouth",
      polygon: [
        [-1.5, -0.065],
        [1.5, -0.065],
        [1.5, 0.065],
        [-1.5, 0.065],
      ].map(
        ([u, v]): GroundPoint => [
          cross[0] + u * c - v * s,
          cross[1] + u * s + v * c,
        ],
      ),
    });
  }

  const kerbs = edges.map((e) =>
    surface(e.id, ribbon(e.points, c.kerbWidth, e.side), "#b0afa2"),
  );
  const covers = [
    [-48, 1.1],
    [-36.8, -2.75],
    [-3.4, 0.8],
    [50.4, 0.7],
    [101.8, 0.7],
    [155.4, 0.5],
    [190.4, 0.5],
  ].map(([x, v]) => ({ center: onAxis(axis, x, v), radius: 0.31 }));
  const drains = [-51, -8, 39, 81, 123, 166, 193].flatMap((x, i) =>
    (i % 2 ? [-1, 1] : [1]).map((side) => ({
      center: onAxis(axis, x, side * 3.56),
      yaw: Math.atan2(onAxis(axis, x + 1)[1] - onAxis(axis, x - 1)[1], 2),
    })),
  );
  return { roads, walks, kerbs, marks, covers, drains, axis };
};
