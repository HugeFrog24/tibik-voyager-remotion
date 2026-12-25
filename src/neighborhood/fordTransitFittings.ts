import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import {
  TRANSIT_BODY_SCALE as S,
  TRANSIT_DIMENSIONS as D,
} from "./fordTransitLayout.ts";
import {
  TRANSIT_WINDSHIELD,
  transitRearWindow,
} from "./fordTransitGeometry.ts";
type Point = [number, number, number];
type Block = {
  name: string;
  position: Point;
  size: Point;
  color: string;
  mirror?: boolean;
};

/** Local, physical low-roof coordinates. Headlamp/grille skins are sampled from
 * the actual rounded metal so fittings cannot be buried behind an assumed box. */
export const transitFittingsLayout = (body: BufferGeometry) => {
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    mesh = new Mesh(body, material);
  mesh.updateMatrixWorld();
  const frontZ = (x: number, y: number) => {
    const hit = new Raycaster(
      new Vector3(x, y, -3.4),
      new Vector3(0, 0, 1),
      0,
      6.8,
    ).intersectObject(mesh)[0];
    if (!hit) throw Error(`Transit fitting has no body backing at ${x}, ${y}`);
    return hit.point.z;
  };
  const patch = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    out: number,
  ) => {
    const positions: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = y0 + ((y1 - y0) * i) / 8,
        b = y0 + ((y1 - y0) * (i + 1)) / 8;
      const q: Point[] = [
        [x0, a, frontZ(x0, a) - out],
        [x1, a, frontZ(x1, a) - out],
        [x1, b, frontZ(x1, b) - out],
        [x0, b, frontZ(x0, b) - out],
      ];
      positions.push(...[0, 2, 1, 0, 3, 2].flatMap((j) => q[j]));
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.computeVertexNormals();
    return g;
  };
  const front: {
    name: string;
    kind: "dark" | "silver" | "lens" | "amber";
    geometry: BufferGeometry;
  }[] = [];
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -0.92 : 0.7,
      x1 = side < 0 ? -0.7 : 0.92;
    front.push(
      {
        name: `${side < 0 ? "left" : "right"} headlamp housing`,
        kind: "dark",
        geometry: patch(x0, x1, 0.78, 1.055, 0.006),
      },
      {
        name: `${side < 0 ? "left" : "right"} reflector`,
        kind: "silver",
        geometry: patch(x0 + 0.012, x1 - 0.012, 0.797, 1.039, 0.009),
      },
      {
        name: `${side < 0 ? "left" : "right"} clear front lens`,
        kind: "lens",
        geometry: patch(x0 + 0.006, x1 - 0.006, 0.79, 1.047, 0.015),
      },
      {
        name: `${side < 0 ? "left" : "right"} front indicator`,
        kind: "amber",
        geometry: patch(x0 + 0.012, x1 - 0.012, 0.785, 0.824, 0.019),
      },
    );
  }
  front.push({
    name: "front grille inset",
    kind: "dark",
    geometry: patch(-0.63, 0.63, 0.79 * S, 1.03 * S, 0.008),
  });
  for (const y of [0.84, 0.91, 0.98])
    front.push({
      name: "front grille slat",
      kind: "silver",
      geometry: patch(-0.59, 0.59, (y - 0.009) * S, (y + 0.009) * S, 0.016),
    });
  const blocks: Block[] = [];
  for (const side of [-1, 1]) {
    const label = side < 0 ? "left" : "right";
    blocks.push(
      {
        name: `${label} rear lamp housing`,
        position: [side * 0.865, 1.04 * S, 2.577],
        size: [0.17, 0.54 * S, 0.026],
        color: "#242b2d",
      },
      {
        name: `${label} red stop/tail lens`,
        position: [side * 0.865, 1.21 * S, 2.599],
        size: [0.135, 0.16 * S, 0.012],
        color: "#b21828",
      },
      {
        name: `${label} rear amber indicator`,
        position: [side * 0.865, 1.075 * S, 2.599],
        size: [0.135, 0.075 * S, 0.012],
        color: "#c96b1b",
      },
      {
        name: `${label} white reversing lens`,
        position: [side * 0.865, 0.985 * S, 2.599],
        size: [0.135, 0.075 * S, 0.012],
        color: "#dce4db",
      },
      {
        name: `${label} lower rear red lens`,
        position: [side * 0.865, 0.855 * S, 2.599],
        size: [0.135, 0.15 * S, 0.012],
        color: "#95121f",
      },
      {
        name: `${label} rear bumper reflector`,
        position: [side * 0.73, 0.54 * S, 2.623],
        size: [0.11, 0.025, 0.009],
        color: "#a31621",
      },
      {
        name: `${label} side repeater`,
        position: [side * 1.004, 1.08 * S, -1.25],
        size: [0.012, 0.025, 0.07],
        color: "#c96b1b",
      },
      {
        name: `${label} exterior mirror stem`,
        position: [side * 1.031, 1.39 * S, -1.26],
        size: [0.11, 0.035, 0.075],
        color: "#30383a",
      },
      {
        name: `${label} exterior mirror housing`,
        position: [side * 1.09, 1.48 * S, -1.24],
        size: [0.18, 0.27, 0.15],
        color: "#30383a",
      },
      {
        name: `${label} rear-facing mirror glass`,
        position: [side * 1.09, 1.48 * S, -1.161],
        size: [0.146, 0.222, 0.004],
        color: "#c5d0d1",
        mirror: true,
      },
    );
  }
  blocks.push(
    {
      name: "high mounted centre stop lamp",
      position: [0, 2.24 * S, 2.592],
      size: [0.28, 0.035, 0.018],
      color: "#a51623",
    },
    {
      name: "rear plate light",
      position: [-0.3, 0.96 * S, 2.601],
      size: [0.12, 0.018, 0.024],
      color: "#dde1d6",
    },
    {
      name: "interior mirror stem",
      position: [0, 1.82, -0.86],
      size: [0.012, 0.12, 0.018],
      color: "#252d30",
    },
    {
      name: "interior mirror housing",
      position: [0, 1.755, -0.86],
      size: [0.23, 0.079, 0.024],
      color: "#252d30",
    },
    {
      name: "interior rear-view glass",
      position: [0, 1.755, -0.845],
      size: [0.211, 0.062, 0.003],
      color: "#ccd3d3",
      mirror: true,
    },
    {
      name: "antenna foot",
      position: [0, D.height + 0.006, -0.55],
      size: [0.05, 0.014, 0.09],
      color: "#252d30",
    },
  );
  const strokes: { name: string; points: Point[]; radius: number }[] = [];
  const low = TRANSIT_WINDSHIELD[0],
    high = TRANSIT_WINDSHIELD[3];
  const onScreen = (x: number, t: number, lift = 0.008): Point => [
    x,
    low[1] + (high[1] - low[1]) * t + lift,
    low[2] + (high[2] - low[2]) * t - lift,
  ];
  for (const side of [-1, 1]) {
    strokes.push(
      {
        name: "front wiper arm",
        radius: 0.007,
        points: [
          onScreen(side * 0.38, 0.025),
          onScreen(side * 0.47, 0.18),
          onScreen(side * 0.57, 0.34),
        ],
      },
      {
        name: "front wiper blade",
        radius: 0.004,
        points: [
          onScreen(side * 0.36, 0.12, 0.003),
          onScreen(side * 0.65, 0.46, 0.003),
        ],
      },
    );
    const glass = transitRearWindow(side),
      y = glass[0][1];
    strokes.push(
      {
        name: "rear wash/wipe arm",
        radius: 0.007,
        points: [
          [side * 0.47, y + 0.06, 2.596],
          [side * 0.47 - 0.12, y + 0.17, 2.596],
        ],
      },
      {
        name: "rear wiper blade",
        radius: 0.004,
        points: [
          [side * 0.47 + 0.02, y + 0.12, 2.584],
          [side * 0.47 - 0.23, y + 0.23, 2.584],
        ],
      },
    );
  }
  strokes.push({
    name: "roof aerial",
    radius: 0.004,
    points: [
      [0, D.height + 0.015, -0.55],
      [0, D.height + 0.265, -0.45],
    ],
  });
  const fuel: Point[] = Array.from({ length: 25 }, (_, i) => [
    -1.004,
    1.04 * S + Math.sin((i * Math.PI) / 12) * 0.064,
    -0.36 + Math.cos((i * Math.PI) / 12) * 0.064,
  ]);
  strokes.push({ name: "fuel flap seam", radius: 0.003, points: fuel });
  const plates = [
    {
      name: "front fictional plate",
      position: [0, 0.65 * S, -2.631] as Point,
      rotation: Math.PI,
    },
    {
      name: "rear fictional plate",
      position: [-0.3, 0.87 * S, 2.596] as Point,
      rotation: 0,
    },
  ];
  const frontBadge: Point = [0, 1.12 * S, frontZ(0, 1.12 * S) - 0.008];
  material.dispose();
  return {
    front,
    blocks,
    strokes,
    plates,
    frontBadge,
    exhaust: {
      position: [-0.73, 0.32, 2.58] as Point,
      radius: 0.026,
      length: 0.14,
    },
  };
};
