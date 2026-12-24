import { Vector3 } from "three";
import { SCHOOL_NORTH } from "./schoolNorthLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import { NORTH_SERVICE_END_X, northReferenceX } from "./schoolInteriorDatum.ts";

export type HallwayBox = FacadeBox & { rotationY?: number };
export const NORTH_HALLWAY = {
  start: NORTH_SERVICE_END_X,
  end: 35.75,
  north: 7.72,
  south: 10.48,
  height: 2.67,
  floor: SCHOOL_NORTH.stairRise,
  eyeHeight: 1.6,
  guideZ: 9.1,
  guideWidth: 0.33,
  roomDoors: [6.1, 13.1, 20.1, 27.1].map(northReferenceX).sort((a, b) => a - b),
  fireDoorX: northReferenceX(9.0),
  innerPortalX: northReferenceX(22.0),
};
/** South-side T opening into the west hall beside the terminal service door. */
export const NORTH_SERVICE_PORTAL = {
  x: NORTH_SERVICE_END_X + 1.85,
  width: 3.03,
  height: 2.67,
};

export const hallwayWorld = (point: readonly number[]) =>
  new Vector3(point[0], point[1] + NORTH_HALLWAY.floor, point[2])
    .applyAxisAngle(new Vector3(0, 1, 0), SCHOOL_NORTH.yaw)
    .add(new Vector3(...SCHOOL_NORTH.origin));

export const northHallwayCamera = (seconds: number, moving = true) => {
  const progress = moving ? Math.max(0, Math.min(1, seconds / 24)) : 0;
  const x = northReferenceX(5.05 + progress * 18.0);
  return {
    position: hallwayWorld([
      x,
      NORTH_HALLWAY.eyeHeight,
      NORTH_HALLWAY.guideZ,
    ]).toArray() as [number, number, number],
    target: hallwayWorld([
      x - 8.0,
      1.52,
      NORTH_HALLWAY.guideZ + 0.06 * Math.sin(progress * Math.PI),
    ]).toArray() as [number, number, number],
  };
};

export const northHallwayLayout = () => {
  const h = NORTH_HALLWAY,
    solids: HallwayBox[] = [],
    glass: HallwayBox[] = [],
    accents: HallwayBox[] = [];
  const collisions: HallwayBox[] = [],
    lights: [number, number, number][] = [],
    posters: [number, number, number][] = [];
  const add = (
    list: HallwayBox[],
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    depth: number,
    color: string,
    rotationY = 0,
  ) => {
    const box: HallwayBox = {
      position: [x, y, z],
      scale: [w, height, depth],
      color,
      rotationY,
    };
    list.push(box);
    return box;
  };
  const wall = (
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    depth: number,
    color = "#deddd3",
  ) => collisions.push(add(solids, x, y, z, w, height, depth, color));
  const southSegments = (left: number, right: number) =>
    [
      [
        left,
        Math.min(
          right,
          NORTH_SERVICE_PORTAL.x - NORTH_SERVICE_PORTAL.width / 2,
        ),
      ],
      [
        Math.max(left, NORTH_SERVICE_PORTAL.x + NORTH_SERVICE_PORTAL.width / 2),
        right,
      ],
    ].filter(([a, b]) => b > a);
  const southWall = (left: number, right: number) => {
    for (const [a, b] of southSegments(left, right))
      wall((a + b) / 2, h.height / 2, h.south + 0.09, b - a, h.height, 0.18);
    if (left < NORTH_SERVICE_PORTAL.x && right > NORTH_SERVICE_PORTAL.x)
      wall(
        NORTH_SERVICE_PORTAL.x,
        (h.height + NORTH_SERVICE_PORTAL.height) / 2,
        h.south + 0.09,
        NORTH_SERVICE_PORTAL.width,
        h.height - NORTH_SERVICE_PORTAL.height,
        0.18,
      );
  };
  const northWall = (left: number, right: number) => {
    for (const [a, b] of [
      [left, Math.min(right, -1.2)],
      [Math.max(left, 1.2), right],
    ])
      if (b > a)
        wall((a + b) / 2, h.height / 2, h.north - 0.09, b - a, h.height, 0.18);
    if (left < 0 && right > 0)
      wall(
        0,
        (h.height + 2.38) / 2,
        h.north - 0.09,
        2.4,
        h.height - 2.38,
        0.18,
      );
  };
  const center = (h.start + h.end) / 2,
    length = h.end - h.start,
    width = h.south - h.north;
  wall(center, -0.085, (h.north + h.south) / 2, length, 0.17, width, "#777e72");
  wall(
    center,
    h.height + 0.06,
    (h.north + h.south) / 2,
    length,
    0.12,
    width,
    "#e9e7dc",
  );
  for (const [a, b] of [
    [h.north, h.guideZ - 0.52],
    [h.guideZ + 0.52, h.south],
  ])
    wall(h.start - 0.06, h.height / 2, (a + b) / 2, 0.12, h.height, b - a);
  wall(
    h.start - 0.06,
    (h.height + 2.08) / 2,
    h.guideZ,
    0.12,
    h.height - 2.08,
    1.04,
  );
  // A small lobby continuation physically meets the existing entrance landing.
  add(
    solids,
    1.1,
    -0.08,
    (3.0 + h.north) / 2,
    5.5,
    0.16,
    h.north - 3.0,
    "#92998a",
  );
  const cols = Math.ceil(length / 0.34),
    rows = 8,
    tw = length / cols,
    td = width / rows;
  for (let x = 0; x < cols; x++)
    for (let z = 0; z < rows; z++) {
      const tint = (x * 17 + z * 7) % 7;
      add(
        solids,
        h.start + (x + 0.5) * tw,
        0.003,
        h.north + (z + 0.5) * td,
        tw - 0.005,
        0.006,
        td - 0.005,
        tint < 2 ? "#9ba294" : tint < 5 ? "#a4aa9d" : "#afb3a5",
      );
    }
  for (let tile = 0; tile < Math.ceil(length / 0.6); tile++) {
    const a = h.start + tile * 0.6,
      len = Math.min(0.6, h.end - a);
    add(
      accents,
      a + len / 2,
      0.009,
      h.guideZ,
      len - 0.005,
      0.009,
      h.guideWidth,
      "#ddd7b9",
    );
    for (let rib = 0; rib < 12; rib++)
      add(
        accents,
        a + len / 2,
        0.016,
        h.guideZ + (rib - 5.5) * 0.025,
        len - 0.006,
        0.006,
        0.008,
        "#ebe4c9",
      );
  }
  // A tactile T branch toward one classroom; visual interpretation, not a normative accessibility plan.
  for (let tile = 0; tile < 4; tile++) {
    const z = h.guideZ - ((tile + 0.5) * (h.guideZ - h.north)) / 4;
    add(accents, 20.1, 0.01, z, 0.33, 0.01, 0.32, "#ddd7b9");
    for (let rib = 0; rib < 11; rib++)
      add(
        accents,
        20.1 + (rib - 5) * 0.026,
        0.017,
        z,
        0.008,
        0.006,
        0.318,
        "#ebe4c9",
      );
  }
  // Room openings are genuinely cut out of the corridor partition.
  let a = h.start;
  for (const x of h.roomDoors) {
    const left = x - 0.54,
      right = x + 0.54;
    northWall(a, left);
    wall(x, (2.18 + h.height) / 2, h.north - 0.09, 1.08, h.height - 2.18, 0.18);
    for (const side of [-1, 1])
      add(
        accents,
        x + side * 0.53,
        1.1,
        h.north + 0.008,
        0.085,
        2.2,
        0.12,
        "#802731",
      );
    add(accents, x, 2.18, h.north + 0.008, 1.16, 0.1, 0.12, "#802731");
    const angle = x === h.roomDoors[0] ? 0.22 : 0;
    const hinge = new Vector3(left + 0.04, 0, h.north - 0.01),
      leafWidth = 0.99;
    const place = (px: number, py: number, pz: number) =>
      new Vector3(px, py, pz)
        .applyAxisAngle(new Vector3(0, 1, 0), angle)
        .add(hinge);
    const p = place(leafWidth / 2, 1.05, 0);
    collisions.push(
      add(solids, p.x, p.y, p.z, leafWidth, 2.1, 0.055, "#842d37", angle),
    );
    const knob = place(leafWidth - 0.17, 1.02, 0.055);
    add(accents, knob.x, knob.y, knob.z, 0.18, 0.035, 0.055, "#d8d1b3", angle);
    const escutcheon = place(leafWidth - 0.17, 0.94, 0.034);
    add(
      accents,
      escutcheon.x,
      escutcheon.y,
      escutcheon.z,
      0.055,
      0.2,
      0.02,
      "#bcbcac",
      angle,
    );
    if (x === h.roomDoors[0] || x === h.roomDoors[2]) {
      const paper = place(leafWidth * 0.53, 1.55, 0.037);
      add(
        accents,
        paper.x,
        paper.y,
        paper.z,
        0.38,
        0.43,
        0.009,
        "#e4dfcf",
        angle,
      );
      add(
        accents,
        paper.x,
        paper.y + 0.06,
        paper.z + 0.008,
        0.24,
        0.22,
        0.008,
        "#667971",
        angle,
      );
    }
    a = right;
  }
  northWall(a, h.end);
  // Actual courtyard-facing source walls 118/121 own the window glass and frames.
  const ranges = [
    [-7.189008129999703, 7.160342835369397],
    [10.546619450117902, 25.03405642496137],
  ];
  let edge = h.start;
  for (const [left, right] of ranges) {
    southWall(edge, left);
    wall((left + right) / 2, 0.35, h.south + 0.055, right - left, 0.7, 0.11);
    wall(
      (left + right) / 2,
      (2.4 + h.height) / 2,
      h.south + 0.055,
      right - left,
      h.height - 2.4,
      0.11,
    );
    add(
      accents,
      (left + right) / 2,
      0.685,
      h.south - 0.015,
      right - left,
      0.04,
      0.22,
      "#713c3d",
    );
    edge = right;
  }
  southWall(edge, h.end);
  for (const x of [6.3, 11.6, 16.9, 22.8, 28.5].map(northReferenceX)) {
    const w = 2.72;
    collisions.push(
      add(solids, x, 0.23, h.south - 0.11, w, 0.36, 0.14, "#dfdfd1"),
    );
    for (let fin = 0; fin < 41; fin++)
      add(
        accents,
        x - w / 2 + ((fin + 0.5) * w) / 41,
        0.23,
        h.south - 0.19,
        0.018,
        0.33,
        0.018,
        "#c9cebf",
      );
  }
  add(accents, center, 0.065, h.north + 0.015, length, 0.13, 0.045, "#737c70");
  add(accents, center, 1.98, h.north + 0.045, length, 0.028, 0.055, "#a3aaa0");
  // Held-open glazed smoke/fire doors. Their leaves rotate away from the walking lane.
  for (const [z, leafWidth, angle] of [
    [h.north + 0.02, 1.15, -1.12],
    [h.south - 0.03, -1.47, 1.55],
  ]) {
    const origin = new Vector3(h.fireDoorX, 0, z),
      w = Math.abs(leafWidth);
    const place = (px: number, py: number, pz: number) =>
      new Vector3(px, py, pz)
        .applyAxisAngle(new Vector3(0, 1, 0), angle)
        .add(origin);
    for (const zz of [0, leafWidth]) {
      const p = place(0, 1.05, zz);
      collisions.push(
        add(solids, p.x, p.y, p.z, 0.075, 2.1, 0.085, "#7b2630", angle),
      );
    }
    for (const y of [0.07, 2.08]) {
      const p = place(0, y, leafWidth / 2);
      add(solids, p.x, p.y, p.z, 0.075, 0.1, w, "#7b2630", angle);
    }
    const g = place(0, 1.06, leafWidth / 2);
    const glazing = add(
      glass,
      g.x,
      g.y,
      g.z,
      0.028,
      1.91,
      w - 0.14,
      "#c2d0cb",
      angle,
    );
    collisions.push(glazing);
    const k = place(-0.06, 1.04, leafWidth * 0.86);
    add(accents, k.x, k.y, k.z, 0.1, 0.035, 0.16, "#deded0", angle);
    if (leafWidth > 0)
      for (const y of [0.65, 1.0, 1.35, 1.7]) {
        const s = place(-0.018, y, leafWidth * 0.79);
        add(accents, s.x, s.y, s.z, 0.012, 0.09, 0.07, "#ab3834", angle);
      }
  }
  for (const x of [h.fireDoorX, h.innerPortalX]) {
    wall(
      x,
      h.height - 0.16,
      (h.north + h.south) / 2,
      0.17,
      0.32,
      width,
      x === h.fireDoorX ? "#7c2932" : "#dfdfd5",
    );
    for (const z of [h.north + 0.015, h.south - 0.015])
      wall(
        x,
        1.13,
        z,
        0.17,
        2.26,
        0.075,
        x === h.fireDoorX ? "#7c2932" : "#dfdfd5",
      );
  }
  // End door closes the modeled section, well beyond the camera's route.
  wall(h.end, 1.335, (h.north + h.south) / 2, 0.16, h.height, width, "#deddd3");
  for (const x of [-8, -2, 6.0, 11.7, 17.4, 23.1, 28.8, 34.0].map(
    northReferenceX,
  ))
    lights.push([x, h.height - 0.15, h.guideZ]);
  for (const x of [10.8, 11.9, 15.0, 18.2, 24.7, 30.0].map(northReferenceX))
    posters.push([x, 1.12, h.north + 0.028]);
  return { solids, glass, accents, collisions, lights, posters };
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const hallwayCameraClearance = (
  point: readonly number[],
  boxes: HallwayBox[],
  radius = 0.15,
) =>
  boxes.every((box) => {
    const p = new Vector3(
      point[0] - box.position[0],
      point[1] - box.position[1],
      point[2] - box.position[2],
    ).applyAxisAngle(new Vector3(0, 1, 0), -(box.rotationY ?? 0));
    return [p.x, p.y, p.z].some(
      (v, i) => Math.abs(v) > box.scale[i] / 2 + radius,
    );
  });
