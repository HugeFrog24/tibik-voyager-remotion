import { Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import { westPanels, westEntrance } from "./schoolWestLayout.ts";
import { courtyardPanels, courtyardEntrance } from "./schoolCourtyardLayout.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import { southPanels, southEntrances } from "./schoolSouthLayout.ts";
import { aulaRegistration } from "./aulaLayout.ts";
import { guidanceStripLayout } from "./guidanceStripLayout.ts";

export const WEST_GROUND_HALL = {
  height: 2.67,
  tile: 0.34,
  finish: 0.0035,
  teacherDoorWidth: 1.04,
  doorHeight: 2.1,
  branchWidth: 2.7,
  hortDoorWidth: 1.36,
  hortOpeningHeight: 2.5,
  benchLength: 1.8,
  benchDepth: 0.45,
  sideBenches: [
    { id: "B1", side: "east", z: 17.05, length: 2.1 },
    { id: "B2", side: "west", z: 17.9, length: 2.1 },
  ],
  guestbookStation: {
    tableZ: 15.45,
    tableLength: 0.92,
    tableDepth: 0.56,
    tableTop: 0.715,
    chairX: 0.35,
    chairZ: 16.3,
    chairYaw: Math.PI,
  },
  walkDuration: 38,
} as const;
export type GroundHallView = "hall" | "entrances" | "south" | "walk" | "return";
export const westGroundHallRegistration = (data: NeighborhoodData) => {
  const outer = westPanels(data).find((p) => p.source.sourceWallIndex === 2)!;
  const court = courtyardPanels(data.schoolCourtyardFacades, data),
    inner = court.find((p) => p.source.sourceWallIndex === 3)!;
  const southPanel = southPanels(data).find(
    (p) => p.source.sourceWallIndex === 72,
  )!;
  const east = outer.normal.clone().negate(),
    south = outer.tangent.clone();
  const point = (p: FacadePanel, e: { center: number; floor: number }) =>
    p.origin.clone().addScaledVector(p.tangent, e.center).setY(e.floor);
  const westDoor = westEntrance(outer, data),
    eastDoor = courtyardEntrance(inner, data)!;
  const westPoint = point(outer, westDoor),
    eastPoint = point(inner, eastDoor);
  const southDoor = southEntrances(southPanel, data)
    .map((entry) => ({
      entry,
      point: point(southPanel, entry),
    }))
    .sort((a, b) => a.point.x - b.point.x)[0];
  const normal = eastPoint
    .clone()
    .sub(westPoint)
    .cross(southDoor.point.clone().sub(westPoint));
  const planeAt = (x: number, z: number) =>
    westPoint.y -
    (normal.x * (x - westPoint.x) + normal.z * (z - westPoint.z)) / normal.y;
  const aula = aulaRegistration(data),
    stair = court.find((p) => p.source.sourceWallIndex === 97)!;
  const back =
    Math.max(
      ...stair.source.points.map((p) =>
        new Vector3(...p).sub(aula.origin).dot(aula.south),
      ),
    ) - 0.1;
  const base = outer.origin.clone().addScaledVector(east, 0.12);
  const advance =
    aula.origin
      .clone()
      .addScaledVector(aula.south, back - 0.08)
      .sub(base)
      .dot(aula.south) / south.dot(aula.south);
  const origin = base.addScaledVector(south, advance);
  origin.y = planeAt(origin.x, origin.z);
  const local = (p: Vector3) => {
    const d = p.clone().sub(origin);
    return new Vector3(d.dot(east), d.y, d.dot(south));
  };
  const width =
    Math.min(...inner.source.points.map((p) => local(new Vector3(...p)).x)) -
    0.12;
  const exit = local(southDoor.point),
    length = exit.z - 0.06;
  const teacher = data.schoolWestFacades.find((p) => p.sourceWallIndex === 82)!;
  const teacherPoints = teacher.points.map((p) => local(new Vector3(...p)));
  const teacherWest = Math.min(...teacherPoints.map((p) => p.x)) + 0.14;
  const teacherNorth = Math.min(...teacherPoints.map((p) => p.z)) + 0.14,
    teacherSouth = Math.max(...teacherPoints.map((p) => p.z)) - 0.14;
  const teacherZ = (teacherNorth + teacherSouth) / 2,
    hortZ = length - 3.1;
  const world = (x: number, y: number, z: number) =>
    origin
      .clone()
      .addScaledVector(east, x)
      .addScaledVector(south, z)
      .add(new Vector3(0, y, 0));
  const floorAt = (x: number, z: number) => {
    const p = world(x, 0, z);
    return planeAt(p.x, p.z) - origin.y;
  };
  const holes = (panel: FacadePanel) =>
    panel.openings
      .filter(
        (o) => o.y - o.height / 2 < origin.y + WEST_GROUND_HALL.height - 0.05,
      )
      .map((o) => {
        const p = local(
          panel.origin.clone().addScaledVector(panel.tangent, o.x).setY(o.y),
        );
        return {
          u: p.z,
          width: o.width,
          bottom: p.y - o.height / 2 - floorAt(p.x, p.z),
          height: o.height,
        };
      });
  const surfaces = [
    { x0: 0, x1: width, z0: 0, z1: length, color: "#a5afa3" },
    {
      x0: teacherWest,
      x1: 0,
      z0: teacherNorth,
      z1: teacherSouth,
      color: "#bdb7a5",
    },
    {
      x0: width,
      x1: width + 3,
      z0: teacherZ - 1.35,
      z1: teacherZ + 1.35,
      color: "#a5afa3",
    },
    { x0: -3, x1: 0, z0: hortZ - 1.35, z1: hortZ + 1.35, color: "#a5afa3" },
    {
      x0: width,
      x1: width + 3,
      z0: hortZ - 1.35,
      z1: hortZ + 1.35,
      color: "#a5afa3",
    },
  ];
  return {
    origin,
    east,
    south,
    world,
    local,
    planeAt,
    floorAt,
    width,
    length,
    aula,
    stairBack: back,
    outer,
    inner,
    southPanel,
    westDoor,
    eastDoor,
    southDoor,
    westPoint,
    eastPoint,
    teacherWest,
    teacherNorth,
    teacherSouth,
    teacherZ,
    hortZ,
    surfaces,
    westHoles: [
      ...holes(outer),
      {
        u: teacherZ,
        width: WEST_GROUND_HALL.teacherDoorWidth,
        bottom: 0,
        height: WEST_GROUND_HALL.doorHeight,
      },
      {
        u: hortZ,
        width: WEST_GROUND_HALL.hortDoorWidth,
        bottom: -0.1,
        height: WEST_GROUND_HALL.hortOpeningHeight,
      },
    ],
    eastHoles: [
      ...court
        .filter((p) => [0, 3].includes(p.source.sourceWallIndex))
        .flatMap(holes),
      { u: teacherZ, width: 2.7, bottom: -0.1, height: 2.5 },
      {
        u: hortZ,
        width: WEST_GROUND_HALL.hortDoorWidth,
        bottom: -0.1,
        height: WEST_GROUND_HALL.hortOpeningHeight,
      },
    ],
    southHole: {
      u: exit.x,
      width: southDoor.entry.width,
      bottom: southDoor.entry.floor - origin.y - floorAt(exit.x, length),
      height: southDoor.entry.height,
    },
  };
};
export type GroundHallRegistration = ReturnType<
  typeof westGroundHallRegistration
>;
export const westGroundHallLayout = (
  data: NeighborhoodData,
  cutaway = false,
) => {
  const r = westGroundHallRegistration(data),
    height = cutaway ? 1.35 : WEST_GROUND_HALL.height,
    boxes: FacadeBox[] = [],
    trim: FacadeBox[] = [],
    furniture: FacadeBox[] = [],
    benchMetal: FacadeBox[] = [],
    guestbookDesk: FacadeBox[] = [],
    guestbookHardware: FacadeBox[] = [],
    hortDoors: FacadeBox[] = [],
    hortDoorHardware: FacadeBox[] = [];
  const add = (
    list: FacadeBox[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) => {
    if (w > 0 && h > 0 && d > 0)
      list.push({
        position: [x, y + r.floorAt(x, z), z],
        scale: [w, h, d],
        color,
      });
  };
  const wall = (
    axis: "x" | "z",
    fixed: number,
    start: number,
    end: number,
    holes: { u: number; width: number; bottom: number; height: number }[],
  ) => {
    const breaks = [
      ...new Set([
        start,
        end,
        ...holes
          .flatMap((h) => [
            Math.max(start, h.u - h.width / 2),
            Math.min(end, h.u + h.width / 2),
          ])
          .filter((u) => u > start && u < end),
      ]),
    ].sort((a, b) => a - b);
    for (let i = 1; i < breaks.length; i++) {
      const a = breaks[i - 1],
        b = breaks[i],
        u = (a + b) / 2,
        blocked = holes
          .filter((h) => Math.abs(u - h.u) < h.width / 2)
          .map((h) => [
            Math.max(0, h.bottom),
            Math.min(height, h.bottom + h.height),
          ])
          .filter(([a, b]) => b > a)
          .sort((a, b) => a[0] - b[0]);
      let y = 0;
      for (const [low, high] of [...blocked, [height, height]]) {
        if (low > y) {
          const x = axis === "x" ? fixed : u,
            z = axis === "x" ? u : fixed;
          add(
            boxes,
            x,
            (y + low) / 2,
            z,
            axis === "x" ? 0.12 : b - a,
            low - y,
            axis === "x" ? b - a : 0.12,
            "#e7e7d9",
          );
        }
        y = Math.max(y, high);
      }
    }
  };
  wall("x", -0.06, 0, r.length, r.westHoles);
  wall("x", r.width + 0.06, 0, r.length, r.eastHoles);
  wall("z", r.length + 0.02, 0, r.width, [r.southHole]);
  // Both Hort rooms share the existing opposite branch openings.
  // The door leaves lie in those wall planes, outside the central walking route.
  const doorHeight = Math.min(WEST_GROUND_HALL.doorHeight, height - 0.035),
    openingWidth = WEST_GROUND_HALL.hortDoorWidth;
  for (const x of [0, r.width]) {
    add(
      hortDoors,
      x,
      doorHeight / 2 + WEST_GROUND_HALL.finish,
      r.hortZ,
      0.045,
      doorHeight - 0.025,
      openingWidth - 0.12,
      "#842d37",
    );
    for (const side of [-1, 1]) {
      add(
        hortDoors,
        x,
        doorHeight / 2,
        r.hortZ + side * (openingWidth / 2 - 0.028),
        0.13,
        doorHeight,
        0.056,
        "#692631",
      );
    }
    for (const face of [-1, 1]) {
      const handleZ = r.hortZ + openingWidth / 2 - 0.16;
      add(
        hortDoorHardware,
        x + face * 0.032,
        1.0,
        handleZ,
        0.018,
        0.19,
        0.045,
        "#bdc9c7",
      );
      add(
        hortDoorHardware,
        x + face * 0.071,
        1.04,
        handleZ,
        0.065,
        0.025,
        0.025,
        "#bdc9c7",
      );
      add(
        hortDoorHardware,
        x + face * 0.106,
        1.04,
        handleZ - 0.052,
        0.025,
        0.025,
        0.13,
        "#bdc9c7",
      );
    }
    add(
      hortDoors,
      x,
      doorHeight + 0.0175,
      r.hortZ,
      0.13,
      0.035,
      openingWidth,
      "#692631",
    );
    const headerTop = Math.min(height, WEST_GROUND_HALL.hortOpeningHeight);
    add(
      boxes,
      x,
      (doorHeight + 0.035 + headerTop) / 2,
      r.hortZ,
      0.12,
      headerTop - doorHeight - 0.035,
      openingWidth,
      "#e7e7d9",
    );
  }
  // Teacher-room exterior walls/windows remain owned by the existing shell.
  for (const z of [r.teacherZ - 1.4, r.teacherZ + 1.4])
    wall("z", z, r.width, r.width + 3, []);
  for (const z of [r.hortZ - 1.4, r.hortZ + 1.4]) {
    wall("z", z, -3, 0, []);
    wall("z", z, r.width, r.width + 3, []);
  }
  // Open ends are intentional: the connected Mittelflur/Hort rooms are future work.
  for (const side of [0, r.width]) {
    const x = side === 0 ? 0.27 : r.width - 0.27,
      z = r.length - 1.45;
    add(furniture, x, 0.435, z, 0.45, 0.055, 1.8, "#b58c53");
    for (const dz of [-0.7, 0.7])
      for (const dx of [-0.15, 0.15])
        add(furniture, x + dx, 0.21, z + dz, 0.032, 0.42, 0.032, "#657575");
    add(
      furniture,
      side === 0 ? 0.04 : r.width - 0.04,
      1.58,
      z,
      0.065,
      0.22,
      1.8,
      "#b58c53",
    );
    add(
      furniture,
      side === 0 ? 0.16 : r.width - 0.16,
      1.82,
      z,
      0.32,
      0.045,
      1.9,
      "#c2a16e",
    );
  }
  // User's B1/B2 marks: low backless seats below the east/west window bays.
  // The south wardrobe benches and their existing hook panels stay separate.
  const sideBenches = WEST_GROUND_HALL.sideBenches.map((b) => ({
    ...b,
    x: b.side === "east" ? r.width - 0.28 : 0.28,
    depth: 0.45,
  }));
  for (const b of sideBenches) {
    for (const dx of [-0.154, 0, 0.154])
      add(furniture, b.x + dx, 0.455, b.z, 0.142, 0.045, b.length, "#b5844d");
    for (const dz of [-0.84, 0.84]) {
      for (const dx of [-0.16, 0.16])
        add(
          benchMetal,
          b.x + dx,
          0.22,
          b.z + dz,
          0.035,
          0.426,
          0.035,
          "#171a1c",
        );
      add(benchMetal, b.x, 0.413, b.z + dz, 0.355, 0.035, 0.035, "#171a1c");
    }
    add(benchMetal, b.x, 0.24, b.z, 0.028, 0.035, 1.71, "#171a1c");
  }
  const station = WEST_GROUND_HALL.guestbookStation,
    deskX = station.tableDepth / 2 + 0.015;
  // Cantilevered below the window sill, clear of the adjacent entrance.
  add(
    guestbookDesk,
    deskX,
    station.tableTop - 0.015,
    station.tableZ,
    station.tableDepth,
    0.03,
    station.tableLength,
    "#bc945f",
  );
  const guestbookBraces = [-0.31, 0.31].map((dz) => {
    const z = station.tableZ + dz,
      floor = r.floorAt(deskX, z);
    add(guestbookHardware, 0.025, 0.535, z, 0.035, 0.29, 0.065, "#252b2c");
    add(guestbookHardware, 0.255, 0.677, z, 0.49, 0.026, 0.035, "#252b2c");
    return {
      a: [0.045, floor + 0.405, z] as [number, number, number],
      b: [0.485, floor + 0.664, z] as [number, number, number],
    };
  });
  // An open, entirely blank paper guestbook; no names or handwriting.
  add(guestbookDesk, deskX, 0.72, station.tableZ, 0.3, 0.009, 0.43, "#31504c");
  for (const dz of [-0.103, 0.103])
    add(
      guestbookDesk,
      deskX,
      0.73,
      station.tableZ + dz,
      0.275,
      0.011,
      0.198,
      "#fbfaf1",
    );
  add(
    guestbookDesk,
    deskX,
    0.729,
    station.tableZ,
    0.275,
    0.006,
    0.006,
    "#d2ccbb",
  );
  return {
    r,
    boxes,
    trim,
    furniture,
    benchMetal,
    sideBenches,
    height,
    guestbookDesk,
    guestbookHardware,
    guestbookBraces,
    hortDoors,
    hortDoorHardware,
    guidance: guidanceStripLayout({
      centerX: r.width / 2,
      startZ: 0.12,
      endZ: r.length - 0.08,
      floorAt: (x, z) => r.floorAt(x, z) + WEST_GROUND_HALL.finish,
    }),
  };
};

// Exact duplicated internal LoD part boundaries crossed by this corridor.
export const WEST_GROUND_BOUNDARY_OFFSETS = [
  459, 468, 477, 486, 2493, 2502, 441, 450, 2367, 2376, 2385, 2394, 2403, 2412,
  18, 81, 90, 2097, 2106, 2169, 2178, 2421, 2430, 2439, 2448, 2457, 2466, 63,
  72, 1548, 1557, 1566, 1575, 1476, 1485, 1494, 1503, 1917, 1926, 1935, 1944,
] as const;
export const westGroundWallRemainder = (
  source: number[],
  offset: number,
  r: GroundHallRegistration,
) => {
  if (!(WEST_GROUND_BOUNDARY_OFFSETS as readonly number[]).includes(offset))
    return source.slice(offset, offset + 9);
  type Point = { world: Vector3; p: Vector3 };
  let polys: Point[][] = [
    [0, 3, 6].map((i) => {
      const world = new Vector3(...source.slice(offset + i, offset + i + 3));
      return { world, p: r.local(world) };
    }),
  ];
  const bottom = Math.min(r.floorAt(0, 0), r.floorAt(r.width, r.length)) - 0.08,
    top =
      Math.max(r.floorAt(0, 0), r.floorAt(r.width, r.length)) +
      WEST_GROUND_HALL.height +
      0.03;
  const planes = [
    (p: Point) => p.p.x + 0.035,
    (p: Point) => r.width + 0.035 - p.p.x,
    (p: Point) => p.p.z + 0.3,
    (p: Point) => r.length - 0.12 - p.p.z,
    (p: Point) => p.p.y - bottom,
    (p: Point) => top - p.p.y,
  ];
  const clip = (poly: Point[], distance: (p: Point) => number) => {
    const out: Point[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        da = distance(a),
        db = distance(b);
      if (da >= -1e-9) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push({
          world: a.world.clone().lerp(b.world, t),
          p: a.p.clone().lerp(b.p, t),
        });
      }
    }
    return out;
  };
  const retained: Point[][] = [];
  for (const distance of planes) {
    const next: Point[][] = [];
    for (const poly of polys) {
      const outside = clip(poly, (p) => -distance(p)),
        inside = clip(poly, distance);
      if (outside.length >= 3) retained.push(outside);
      if (inside.length >= 3) next.push(inside);
    }
    polys = next;
    if (!polys.length) break;
  }
  const out: number[] = [];
  for (const poly of retained)
    for (let i = 1; i < poly.length - 1; i++)
      out.push(
        ...poly[0].world.toArray(),
        ...poly[i].world.toArray(),
        ...poly[i + 1].world.toArray(),
      );
  return out;
};
export const applyWestGroundHallTerrainCut = (
  shader: {
    vertexShader: string;
    fragmentShader: string;
    uniforms: Record<string, { value: unknown }>;
  },
  data: NeighborhoodData,
) => {
  const r = westGroundHallRegistration(data);
  shader.uniforms.groundHallOrigin = { value: r.origin };
  shader.uniforms.groundHallEast = { value: r.east };
  shader.uniforms.groundHallSouth = { value: r.south };
  shader.vertexShader =
    "varying vec3 vGroundHallWorld;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvGroundHallWorld=(modelMatrix*vec4(transformed,1.)).xyz;",
    );
  const mask = r.surfaces
    .map(
      (a) =>
        `(gh.x>${a.x0.toFixed(5)}&&gh.x<${a.x1.toFixed(5)}&&gh.y>${a.z0.toFixed(5)}&&gh.y<${a.z1.toFixed(5)})`,
    )
    .join("||");
  shader.fragmentShader =
    "varying vec3 vGroundHallWorld;uniform vec3 groundHallOrigin;uniform vec3 groundHallEast;uniform vec3 groundHallSouth;\n" +
    shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>\nvec3 ghd=vGroundHallWorld-groundHallOrigin;vec2 gh=vec2(dot(ghd,groundHallEast),dot(ghd,groundHallSouth));if(${mask})discard;`,
    );
};
