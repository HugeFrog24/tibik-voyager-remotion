import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glazingPanelGeometry } from "./glazingGeometry.ts";
import { vehicleWindowGasket } from "./vehicleWindowGasket.ts";
import type { ParkingVehicleSpec } from "./parkingVehicleSpecs.ts";

type Point = [number, number, number];
type Finish =
  | "paint"
  | "rubber"
  | "trim"
  | "chrome"
  | "glass"
  | "lens"
  | "mirror"
  | "red"
  | "amber"
  | "white"
  | "lamp"
  | "seat"
  | "dash"
  | "brake";
type Parts = Partial<Record<Finish, BufferGeometry[]>>;
const add = (parts: Parts, finish: Finish, g: BufferGeometry) => {
  (parts[finish] ??= []).push(g);
};
const box = (p: Parts, f: Finish, size: Point, pos: Point, ry = 0) =>
  add(p, f, new BoxGeometry(...size).rotateY(ry).translate(...pos));
const oval = (p: Parts, f: Finish, size: Point, pos: Point) =>
  add(p, f, new SphereGeometry(1, 16, 10).scale(...size).translate(...pos));
const line = (p: Parts, f: Finish, points: Point[], r = 0.006) =>
  add(
    p,
    f,
    new TubeGeometry(
      new CatmullRomCurve3(points.map((q) => new Vector3(...q))),
      Math.max(3, points.length * 3),
      r,
      5,
      false,
    ),
  );
// Loft cells can be non-planar; triangulate their actual vertices directly.
// Projecting a curved cell onto one plane produces overlapping seams/Moire.
const quad = (p: Parts, f: Finish, points: Point[]) => {
  const a = new Vector3(...points[0]),
    b = new Vector3(...points[1]),
    c = new Vector3(...points[2]);
  const normal = b.sub(a).cross(c.sub(a));
  const center = points
    .reduce((s, p) => s.add(new Vector3(...p)), new Vector3())
    .multiplyScalar(0.25);
  const order =
    normal.dot(center) < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute(
      order.flatMap((i) => points[i]),
      3,
    ),
  );
  g.setAttribute(
    "uv",
    new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2),
  );
  g.computeVertexNormals();
  add(p, f, g);
};
const join = (parts: Parts) =>
  Object.fromEntries(
    Object.entries(parts).map(([key, list]) => {
      const geometries = list!.map((g) => {
        const n = g.index ? g.toNonIndexed() : g.clone();
        for (const a of Object.keys(n.attributes))
          if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
        if (!n.getAttribute("uv"))
          n.setAttribute(
            "uv",
            new Float32BufferAttribute(
              new Float32Array(n.getAttribute("position").count * 2),
              2,
            ),
          );
        return n;
      });
      let merged = mergeGeometries(geometries)!;
      geometries.forEach((g) => g.dispose());
      list!.forEach((g) => g.dispose());
      if (key === "paint") {
        // Share normals across the original loft cells instead of a checkerboard
        // of flat facets. Paint has no UV image; fittings keep their own normals.
        merged.deleteAttribute("normal");
        merged.deleteAttribute("uv");
        const smooth = mergeVertices(merged, 1e-6);
        merged.dispose();
        merged = smooth;
        merged.computeVertexNormals();
        merged.setAttribute(
          "uv",
          new Float32BufferAttribute(
            new Float32Array(merged.getAttribute("position").count * 2),
            2,
          ),
        );
      }
      merged.computeBoundingBox();
      return [key, merged];
    }),
  ) as Partial<Record<Finish, BufferGeometry>>;

/** Original, reusable body meshes. Front is -Z; dimensions are body envelopes,
 * with mirrors/handles/lamps modeled as separate fittings. No downloaded CAD. */
export const parkingVehicleGeometry = (s: ParkingVehicleSpec) => {
  const p: Parts = {},
    wheel: Parts = {};
  const L = s.length,
    W = s.width,
    H = s.height,
    R = s.wheelRadius;
  const van = s.style === "van",
    saloon = s.style === "saloon",
    city = s.style === "city";
  const belt = H * (van ? 0.5 : 0.6),
    front = -L / 2 + s.frontOverhang,
    rear = front + s.wheelbase;
  const cowl = -L * (van ? 0.33 : city ? 0.25 : 0.22),
    rf = -L * (van ? 0.23 : 0.085),
    rr = L * (saloon ? 0.19 : van ? 0.43 : 0.29),
    tail = L * (saloon ? 0.33 : 0.455);
  const roofY = H - 0.045,
    roofW = W * (van ? 0.455 : 0.405);
  const widthAt = (z: number) =>
    (W / 2) * (1 - 0.12 * Math.pow(Math.abs(z) / (L / 2), 5));
  const beltAt = (z: number) => belt - 0.1 * Math.pow(Math.abs(z) / (L / 2), 8);
  // Each open wheel arch is part of the actual side outline, not painted circles.
  const outline = new Shape();
  outline.moveTo(-L / 2, 0.17);
  for (let i = 0; i <= 30; i++) {
    const z = -L / 2 + (i * L) / 30;
    outline.lineTo(z, beltAt(z));
  }
  outline.lineTo(L / 2, 0.17);
  for (const axle of [rear, front]) {
    const a = R + 0.045;
    outline.lineTo(axle + a, 0.17);
    outline.lineTo(axle + a, R);
    for (let i = 0; i <= 18; i++) {
      const t = (i * Math.PI) / 18;
      outline.lineTo(axle + a * Math.cos(t), R + a * Math.sin(t));
    }
    outline.lineTo(axle - a, 0.17);
  }
  outline.lineTo(-L / 2, 0.17);
  for (const side of [-1, 1]) {
    const g = new ShapeGeometry(outline),
      a = g.getAttribute("position");
    for (let i = 0; i < a.count; i++) {
      const z = a.getX(i),
        y = a.getY(i);
      a.setXYZ(
        i,
        side * (widthAt(z) - 0.025 * Math.pow((y - 0.17) / belt, 2)),
        y,
        z,
      );
    }
    g.computeVertexNormals();
    if (g.getAttribute("normal").getX(0) * side < 0 && g.index) {
      for (let i = 0; i < g.index.count; i += 3) {
        const b = g.index.getX(i + 1);
        g.index.setX(i + 1, g.index.getX(i + 2));
        g.index.setX(i + 2, b);
      }
      g.computeVertexNormals();
    }
    add(p, "paint", g);
    // Narrow arch lips, sill seam and lower rub strip.
    for (const axle of [front, rear]) {
      const points: Point[] = Array.from({ length: 19 }, (_, i) => {
        const t = (i * Math.PI) / 18,
          z = axle + (R + 0.049) * Math.cos(t);
        return [side * (widthAt(z) + 0.003), R + (R + 0.049) * Math.sin(t), z];
      });
      line(
        p,
        s.style === "suv" ? "trim" : "paint",
        points,
        s.style === "suv" ? 0.024 : 0.013,
      );
    }
    line(
      p,
      "trim",
      [
        [side * W * 0.48, 0.18, -L * 0.38],
        [side * W * 0.5, 0.18, 0],
        [side * W * 0.48, 0.18, L * 0.39],
      ],
      0.018,
    );
  }
  // Crowned hood and rear deck; no opaque lid underneath the cabin glazing.
  for (const [start, end] of [
    [-L / 2, cowl],
    [tail, L / 2],
  ])
    for (let i = 0; i < 10; i++) {
      const z0 = start + ((end - start) * i) / 10,
        z1 = start + ((end - start) * (i + 1)) / 10;
      for (let j = 0; j < 8; j++) {
        const point = (z: number, k: number): Point => {
          const t = -1 + (2 * k) / 8;
          return [t * (widthAt(z) - 0.025), beltAt(z) + 0.055 * (1 - t * t), z];
        };
        quad(p, "paint", [
          point(z0, j),
          point(z0, j + 1),
          point(z1, j + 1),
          point(z1, j),
        ]);
      }
    }
  for (const end of [-1, 1]) {
    const z = (end * L) / 2,
      w = widthAt(z);
    quad(p, "paint", [
      [-w, 0.18, z],
      [w, 0.18, z],
      [w, beltAt(z), z],
      [-w, beltAt(z), z],
    ]);
    line(
      p,
      "trim",
      [
        [-w * 0.92, 0.25, z + end * 0.005],
        [0, 0.23, z + end * 0.018],
        [w * 0.92, 0.25, z + end * 0.005],
      ],
      0.024,
    );
  }
  box(p, "dash", [W * 0.85, 0.045, L * 0.73], [0, 0.2, 0]);
  // Cabin sides are planar perforated skins. Independent real glass apertures.
  const sideX = (y: number) =>
    W / 2 - 0.025 - ((W / 2 - 0.025 - roofW) * (y - belt)) / (roofY - belt);
  const panes: Point[][] = [];
  for (const side of [-1, 1]) {
    const q = (z: number, y: number, offset = 0): Point => [
      side * (sideX(y) + offset),
      y,
      z,
    ];
    const sideOutline = [
      q(cowl, belt),
      q(rf, roofY),
      q(rr, roofY),
      q(tail, belt),
    ];
    const pillar = (rf + rr) / 2 - (van ? 0.1 : 0.06);
    const windows = [
      [
        q(cowl + 0.1, belt + 0.055),
        q(rf + 0.07, roofY - 0.055),
        q(pillar - 0.045, roofY - 0.055),
        q(pillar - 0.045, belt + 0.055),
      ],
      [
        q(pillar + 0.045, belt + 0.055),
        q(pillar + 0.045, roofY - 0.055),
        q(rr - 0.07, roofY - 0.055),
        q(tail - 0.12, belt + 0.055),
      ],
    ];
    add(p, "paint", glazingPanelGeometry(sideOutline, windows));
    for (const win of windows) {
      quad(p, "glass", win);
      panes.push(win);
      add(p, "rubber", vehicleWindowGasket(win, 0.008));
    }
    // Belt ledge and B pillar read through transparent glass.
    line(
      p,
      "chrome",
      [
        q(cowl, belt + 0.025, 0.003),
        q(pillar, belt + 0.025, 0.003),
        q(tail, belt + 0.025, 0.003),
      ],
      0.007,
    );
    quad(p, "trim", [
      q(pillar - 0.035, belt + 0.045, 0.0015),
      q(pillar - 0.035, roofY - 0.04, 0.0015),
      q(pillar + 0.035, roofY - 0.04, 0.0015),
      q(pillar + 0.035, belt + 0.045, 0.0015),
    ]);
    // Two door outlines and recessed, body-colour pull handles on each side.
    for (const [a, b] of [
      [cowl + 0.03, pillar],
      [pillar, tail - 0.09],
    ]) {
      const z = b - 0.16,
        y = belt - 0.055,
        x = side * (widthAt(z) + 0.008);
      line(
        p,
        "trim",
        [
          [side * widthAt(a), belt - 0.03, a],
          [side * widthAt(a), 0.3, a],
          [side * widthAt(b), 0.3, b],
          [side * widthAt(b), belt - 0.025, b],
        ],
        0.004,
      );
      oval(p, "trim", [0.008, 0.032, 0.105], [x, y, z]);
      box(p, "paint", [0.028, 0.027, 0.15], [x + side * 0.014, y + 0.003, z]);
      oval(p, "chrome", [0.008, 0.011, 0.014], [x + side * 0.03, y, z - 0.055]);
    }
    const capZ = L * 0.29;
    if (side === 1) {
      const points: Point[] = Array.from({ length: 25 }, (_, i) => [
        side * (widthAt(capZ) + 0.005),
        belt - 0.16 + 0.075 * Math.sin((i * Math.PI) / 12),
        capZ + 0.075 * Math.cos((i * Math.PI) / 12),
      ]);
      line(p, "trim", points, 0.003);
    }
    // Mirror stems, painted housings and rear-facing reflective surfaces.
    const mz = cowl + 0.1,
      mx = s.mirrorWidth / 2 - 0.1,
      my = belt + 0.1;
    line(
      p,
      "trim",
      [
        [side * sideX(my), my, mz],
        [side * (mx - 0.04), my + 0.01, mz + 0.03],
      ],
      0.026,
    );
    oval(p, "paint", [0.1, 0.066, 0.12], [side * mx, my + 0.025, mz]);
    oval(
      p,
      "mirror",
      [0.078, 0.047, 0.006],
      [side * mx, my + 0.025, mz + 0.111],
    );
    box(
      p,
      "amber",
      [0.06, 0.009, 0.012],
      [side * (mx + 0.065), my + 0.005, mz - 0.08],
    );
    if (s.style === "estate" || s.style === "suv")
      line(
        p,
        "chrome",
        [
          [side * roofW * 0.89, H + 0.025, rf + 0.1],
          [side * roofW * 0.89, H + 0.055, rf + 0.26],
          [side * roofW * 0.89, H + 0.055, rr - 0.12],
          [side * roofW * 0.89, H + 0.025, rr],
        ],
        0.022,
      );
  }
  const windshield: Point[] = [
    [-sideX(belt + 0.02), belt + 0.02, cowl],
    [-roofW + 0.05, roofY - 0.025, rf],
    [roofW - 0.05, roofY - 0.025, rf],
    [sideX(belt + 0.02), belt + 0.02, cowl],
  ];
  const rearGlass: Point[] = [
    [-sideX(belt + 0.02), belt + 0.02, tail],
    [sideX(belt + 0.02), belt + 0.02, tail],
    [roofW - 0.05, roofY - 0.025, rr],
    [-roofW + 0.05, roofY - 0.025, rr],
  ];
  for (const win of [windshield, rearGlass]) {
    quad(p, "glass", win);
    panes.push(win);
    add(p, "rubber", vehicleWindowGasket(win, 0.01));
  }
  // Solid cowl/rear-deck bulkheads join the crowned lower body to the glazing.
  // The straight glass base and curved deck previously left exposed strips
  // beyond the slim seal. These vertical metal faces do not cover the cabin.
  for (const z of [cowl, tail]) {
    const points = [
      ...Array.from({ length: 9 }, (_, i) => {
        const t = -1 + i / 4;
        return [
          t * (widthAt(z) - 0.025),
          beltAt(z) + 0.055 * (1 - t * t) + 0.0003,
        ];
      }),
      ...[-1, 1].flatMap((side) => [
        [side * (W / 2 - 0.025), belt],
        [side * (widthAt(z) - 0.025), beltAt(z) - 0.003],
        [side * sideX(belt + 0.02), belt + 0.0203],
      ]),
    ].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (a: number[], b: number[], c: number[]) =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const chain = (list: number[][]) => {
      const hull: number[][] = [];
      for (const point of list) {
        while (hull.length > 1 && cross(hull.at(-2)!, hull.at(-1)!, point) <= 0)
          hull.pop();
        hull.push(point);
      }
      return hull.slice(0, -1);
    };
    const hull = [...chain(points), ...chain([...points].reverse())];
    if (z < 0) hull.reverse();
    add(p, "paint", glazingPanelGeometry(hull.map(([x, y]) => [x, y, z])));
  }
  for (let i = 0; i < 10; i++) {
    const z0 = rf + ((rr - rf) * i) / 10,
      z1 = rf + ((rr - rf) * (i + 1)) / 10;
    for (let j = 0; j < 8; j++) {
      const point = (z: number, k: number): Point => {
        const t = -1 + (2 * k) / 8;
        return [t * roofW, roofY + 0.045 * (1 - t * t), z];
      };
      quad(p, "paint", [
        point(z0, j),
        point(z0, j + 1),
        point(z1, j + 1),
        point(z1, j),
      ]);
    }
  }
  // Close the metal header between the curved roof and straight glass edge.
  // The former fat trim tubes concealed this otherwise open 25-70mm band.
  for (const z of [rf, rr])
    for (let i = 0; i < 8; i++) {
      const a = -1 + i / 4,
        b = -1 + (i + 1) / 4;
      quad(p, "paint", [
        [a * roofW, roofY - 0.025, z],
        [b * roofW, roofY - 0.025, z],
        [b * roofW, roofY + 0.045 * (1 - b * b), z],
        [a * roofW, roofY + 0.045 * (1 - a * a), z],
      ]);
    }
  // A/C pillars and bonnet seams follow the sloping glass edges.
  for (const side of [-1, 1]) {
    quad(p, "paint", [
      [side * (W / 2 - 0.025), belt, cowl],
      [side * roofW, roofY, rf],
      [side * (roofW - 0.05), roofY - 0.025, rf],
      [side * sideX(belt + 0.02), belt + 0.02, cowl],
    ]);
    quad(p, "paint", [
      [side * roofW, roofY, rr],
      [side * (W / 2 - 0.025), belt, tail],
      [side * sideX(belt + 0.02), belt + 0.02, tail],
      [side * (roofW - 0.05), roofY - 0.025, rr],
    ]);
    line(
      p,
      "trim",
      [
        [side * W * 0.35, beltAt(-L * 0.47) + 0.035, -L * 0.47],
        [side * W * 0.36, belt + 0.035, cowl - 0.025],
      ],
      0.003,
    );
  }
  // Wipers lie on the windshield plane. Rear wipers on two-box bodies.
  const screenPoint = (x: number, t: number): Point => [
    x,
    belt + 0.025 + (roofY - belt - 0.04) * t,
    cowl + (rf - cowl) * t - 0.012,
  ];
  for (const side of [-1, 1]) {
    line(
      p,
      "trim",
      [
        screenPoint(side * 0.3, 0.035),
        screenPoint(side * 0.44, 0.19),
        screenPoint(side * 0.54, 0.38),
      ],
      0.009,
    );
    line(
      p,
      "rubber",
      [screenPoint(side * 0.3, 0.15), screenPoint(side * 0.6, 0.46)],
      0.011,
    );
  }
  if (!saloon)
    line(
      p,
      "rubber",
      [
        [0.06, belt + 0.06, tail + 0.014],
        [0.31, belt + 0.15, tail + (rr - tail) * 0.19 + 0.014],
      ],
      0.012,
    );
  // Dashboard, separate seats/headrests, steering wheel, console and interior mirror.
  box(p, "dash", [W * 0.82, 0.13, 0.37], [0, belt - 0.08, cowl + 0.22]);
  for (const z of [cowl + 0.63, Math.min(tail - 0.37, cowl + 1.4)])
    for (const side of [-1, 1]) {
      oval(
        p,
        "seat",
        [W * 0.19, 0.095, 0.24],
        [side * W * 0.235, belt - 0.12, z],
      );
      box(
        p,
        "seat",
        [W * 0.32, 0.4, 0.12],
        [side * W * 0.235, belt + 0.08, z + 0.2],
      );
      oval(
        p,
        "seat",
        [0.12, 0.1, 0.065],
        [side * W * 0.235, belt + 0.34, z + 0.2],
      );
    }
  box(p, "dash", [0.21, 0.2, 0.63], [0, belt - 0.15, cowl + 0.67]);
  add(
    p,
    "trim",
    new TorusGeometry(0.165, 0.016, 8, 24)
      .rotateX(-0.37)
      .translate(-W * 0.24, belt + 0.105, cowl + 0.43),
  );
  line(
    p,
    "trim",
    [
      [0, roofY - 0.025, rf + 0.14],
      [0, roofY - 0.16, rf + 0.14],
    ],
    0.012,
  );
  box(p, "trim", [0.235, 0.085, 0.025], [0, roofY - 0.17, rf + 0.14]);
  box(p, "mirror", [0.21, 0.061, 0.003], [0, roofY - 0.17, rf + 0.155]);
  // Distinct grille proportions, projector housings, lenses and unlit lamps.
  const nose = -L / 2 - 0.008,
    back = L / 2 + 0.009;
  box(p, "trim", [W * 0.54, 0.23, 0.015], [0, belt * 0.63, nose]);
  if (s.id === "bmw3")
    for (const side of [-1, 1]) {
      box(
        p,
        "chrome",
        [0.26, 0.19, 0.018],
        [side * 0.155, belt * 0.7, nose - 0.012],
      );
      box(
        p,
        "trim",
        [0.23, 0.16, 0.022],
        [side * 0.155, belt * 0.7, nose - 0.023],
      );
      for (let i = 0; i < 6; i++)
        box(
          p,
          "chrome",
          [0.008, 0.135, 0.006],
          [side * 0.155 - 0.09 + i * 0.036, belt * 0.7, nose - 0.037],
        );
    }
  else {
    const gw = W * (s.id === "a3" ? 0.48 : s.id === "qashqai" ? 0.36 : 0.49);
    line(
      p,
      "chrome",
      [
        [-gw / 2, belt * 0.88, nose - 0.018],
        [gw / 2, belt * 0.88, nose - 0.018],
        [gw * 0.44, belt * 0.43, nose - 0.018],
        [-gw * 0.44, belt * 0.43, nose - 0.018],
        [-gw / 2, belt * 0.88, nose - 0.018],
      ],
      0.012,
    );
    for (let i = 0; i < (s.id === "octavia" ? 13 : 5); i++) {
      if (s.id === "octavia")
        box(
          p,
          "chrome",
          [0.009, 0.18, 0.01],
          [-gw * 0.43 + (i * gw * 0.86) / 12, belt * 0.66, nose - 0.024],
        );
      else
        box(
          p,
          "chrome",
          [gw * 0.83, 0.009, 0.01],
          [0, belt * 0.48 + i * 0.043, nose - 0.024],
        );
    }
    if (s.id === "qashqai")
      line(
        p,
        "chrome",
        [
          [-gw * 0.44, belt * 0.88, nose - 0.03],
          [0, belt * 0.48, nose - 0.03],
          [gw * 0.44, belt * 0.88, nose - 0.03],
        ],
        0.023,
      );
  }
  for (const side of [-1, 1]) {
    const x = side * W * 0.32,
      ly = beltAt(-L / 2) - 0.08;
    box(p, "lamp", [W * 0.23, 0.115, 0.018], [x, ly, nose - 0.006]);
    for (const dx of [-0.075, 0.075])
      oval(p, "chrome", [0.052, 0.042, 0.008], [x + dx, ly, nose - 0.024]);
    box(p, "lens", [W * 0.225, 0.106, 0.007], [x, ly, nose - 0.038]);
    line(
      p,
      "white",
      [
        [x - side * 0.17, ly - 0.042, nose - 0.043],
        [x + side * 0.15, ly - 0.042, nose - 0.043],
        [x + side * 0.15, ly + 0.012, nose - 0.043],
      ],
      0.008,
    );
    box(p, "amber", [0.026, 0.061, 0.008], [x + side * 0.18, ly, nose - 0.043]);
    oval(
      p,
      "lamp",
      [0.065, 0.047, 0.023],
      [side * W * 0.32, 0.28, nose - 0.011],
    );
    oval(
      p,
      "white",
      [0.042, 0.033, 0.007],
      [side * W * 0.32, 0.28, nose - 0.035],
    );
    // Rear lens groups: red stop, white reverse, amber signal and lower reflector.
    box(p, "lamp", [W * 0.22, 0.2, 0.025], [x, belt * 0.8, back - 0.006]);
    box(
      p,
      "red",
      [W * 0.215, 0.09, 0.024],
      [x, belt * 0.8 + 0.049, back + 0.015],
    );
    box(
      p,
      "white",
      [W * 0.1, 0.044, 0.026],
      [x - side * 0.07, belt * 0.8 - 0.026, back + 0.017],
    );
    box(
      p,
      "amber",
      [W * 0.095, 0.044, 0.026],
      [x + side * 0.09, belt * 0.8 - 0.026, back + 0.017],
    );
    box(p, "red", [0.17, 0.026, 0.014], [x, 0.25, back + 0.008]);
    for (const z of [nose, back])
      oval(
        p,
        "trim",
        [0.012, 0.012, 0.005],
        [side * W * 0.25, 0.3, z + (z < 0 ? -0.008 : 0.025)],
      );
  }
  box(p, "red", [0.33, 0.025, 0.02], [0, roofY - 0.05, rr + 0.018]);
  for (const z of [nose - 0.04, back + 0.04])
    box(p, "trim", [0.54, 0.13, 0.016], [0, belt * 0.42, z]);
  box(p, "white", [0.12, 0.018, 0.012], [0, belt * 0.42 + 0.078, back + 0.05]);
  add(
    p,
    "chrome",
    new CylinderGeometry(0.03, 0.03, 0.13, 12, 1, true)
      .rotateX(Math.PI / 2)
      .translate(-W * 0.29, 0.18, back - 0.02),
  );
  line(
    p,
    "trim",
    [
      [-W * 0.4, belt, tail],
      [-W * 0.4, 0.3, L * 0.47],
      [W * 0.4, 0.3, L * 0.47],
      [W * 0.4, belt, tail],
    ],
    0.004,
  );
  if (van) {
    line(
      p,
      "trim",
      [
        [0, belt, tail],
        [0, 0.31, back + 0.006],
      ],
      0.008,
    );
    for (const side of [-1, 1])
      box(
        p,
        "trim",
        [0.03, 0.15, 0.035],
        [side * 0.06, belt * 0.78, back + 0.035],
      );
    line(
      p,
      "trim",
      [
        [W / 2 + 0.005, belt * 0.73, cowl + 0.65],
        [W / 2 + 0.005, belt * 0.73, tail - 0.15],
      ],
      0.012,
    );
  }
  if (s.id === "bmw3" || s.id === "a3" || s.id === "octavia") {
    const fin = new Shape();
    fin.moveTo(-0.09, 0);
    fin.lineTo(0.06, 0.085);
    fin.lineTo(0.12, 0);
    const g = new ShapeGeometry(fin),
      a = g.getAttribute("position");
    for (let i = 0; i < a.count; i++)
      a.setXYZ(i, 0, H + a.getY(i), rr - 0.15 + a.getX(i));
    g.computeVertexNormals();
    add(p, "trim", g);
  } else
    line(
      p,
      "trim",
      [
        [0, H, rr - 0.16],
        [0, H + 0.23, rr - 0.05],
      ],
      0.006,
    );
  // Rounded tyre profile (axis X), alloy spokes, disc, calliper, lug bolts.
  const tw = van ? 0.21 : 0.19;
  const profile = [
    [-tw / 2, 0.67],
    [-tw / 2, 0.9],
    [-tw * 0.39, 0.99],
    [-tw * 0.2, 1],
    [tw * 0.2, 1],
    [tw * 0.39, 0.99],
    [tw / 2, 0.9],
    [tw / 2, 0.67],
  ].map(([x, r]) => new Vector2(r * R, x));
  add(wheel, "rubber", new LatheGeometry(profile, 40).rotateZ(-Math.PI / 2));
  for (const side of [-1, 1]) {
    const face = side * (tw / 2 + 0.002);
    add(
      wheel,
      "brake",
      new CylinderGeometry(R * 0.66, R * 0.66, 0.013, 32)
        .rotateZ(Math.PI / 2)
        .translate(side * 0.045, 0, 0),
    );
    box(wheel, "lamp", [0.04, R * 0.28, 0.08], [side * 0.055, R * 0.34, 0.02]);
    add(
      wheel,
      "chrome",
      new TorusGeometry(R * 0.69, 0.013, 6, 36)
        .rotateY(Math.PI / 2)
        .translate(face, 0, 0),
    );
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5;
      const g = new BoxGeometry(0.025, 0.025, R * 0.57)
        .translate(face, 0, R * 0.37)
        .rotateX(t);
      add(wheel, "chrome", g);
    }
    add(
      wheel,
      "chrome",
      new CylinderGeometry(0.048, 0.048, 0.03, 16)
        .rotateZ(Math.PI / 2)
        .translate(face, 0, 0),
    );
    for (let i = 0; i < 5; i++)
      add(
        wheel,
        "trim",
        new CylinderGeometry(0.007, 0.007, 0.008, 6)
          .rotateZ(Math.PI / 2)
          .translate(
            face + side * 0.019,
            Math.sin((i * Math.PI) / 2.5) * 0.032,
            Math.cos((i * Math.PI) / 2.5) * 0.032,
          ),
      );
    for (const a of [0.78, 0.87])
      add(
        wheel,
        "trim",
        new TorusGeometry(R * a, 0.003, 4, 36)
          .rotateY(Math.PI / 2)
          .translate(face, 0, 0),
      );
  }
  for (let i = 0; i < 36; i++) {
    const t = (i * Math.PI) / 18;
    const g = new BoxGeometry(tw * 0.87, 0.0018, 0.007)
      .translate(0, R + 0.0005, 0)
      .rotateX(t);
    add(wheel, "trim", g);
  }
  return {
    body: join(p),
    wheel: join(wheel),
    windows: panes,
    plates: [
      { position: [0, belt * 0.42, nose - 0.05] as Point, rotation: Math.PI },
      { position: [0, belt * 0.42, back + 0.05] as Point, rotation: 0 },
    ],
  };
};
