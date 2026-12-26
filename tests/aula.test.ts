import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import {
  AULA,
  AULA_SERVICE,
  aulaAudience,
  aulaCeilingAt,
  aulaDining,
  aulaDoors,
  aulaRegistration,
  aulaWorldPoint,
  aulaWallOpenings,
  aulaWardrobePavilion,
  aulaStageSteps,
  aulaStageLanding,
} from "../src/neighborhood/aulaLayout.ts";
import { SCHOOL_HALL_ROOFS } from "../src/neighborhood/schoolRoofLayout.ts";
import {
  AULA_KITCHEN,
  aulaKitchenFit,
} from "../src/neighborhood/aulaKitchenLayout.ts";
import {
  AULA_EAST_DOOR_OFFSETS,
  AULA_NORTH_DOOR_OFFSETS,
  AULA_KITCHEN_BOUNDARY_OFFSETS,
  WEST_HALL_JUNCTION_OFFSETS,
  WEST_STAIR_JUNCTION_OFFSETS,
  aulaShellWallRemainder,
} from "../src/neighborhood/aulaShellOpening.ts";

const data = JSON.parse(
  fs.readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as NeighborhoodData;
const r = aulaRegistration(data);
const source = data.buildings
  .filter((b) => b.id === "DEST_DESTLIKA0000SG35")
  .flatMap((b) => b.walls);

test("Aula floor and sloping timber ceiling fit the retained west hall; original west glazing is reused", () => {
  const [a, b, , d] = SCHOOL_HALL_ROOFS[0].corners;
  for (const x of [0, r.width])
    for (const z of [0, r.length]) {
      const p = aulaWorldPoint(r, [x, 0, z]),
        bx = b[0] - a[0],
        bz = b[2] - a[2],
        dx = d[0] - a[0],
        dz = d[2] - a[2];
      const det = bx * dz - bz * dx,
        px = p.x - a[0],
        pz = p.z - a[2],
        u = (px * dz - pz * dx) / det,
        v = (bx * pz - bz * px) / det;
      assert.ok(
        u > 0 && u < 1 && v > 0 && v < 1,
        "floor stays inside the measured roof footprint",
      );
      const roofY = a[1] + u * (b[1] - a[1]) + v * (d[1] - a[1]);
      assert.ok(
        roofY - r.floor - aulaCeilingAt(r, x) > 0.12,
        "ceiling stays below source roof",
      );
    }
  assert.equal(r.westGlazing.source.sourceWallIndex, 23);
  assert.equal(r.westGlazing.openings.length, 10);
  assert.ok(
    r.balcony - 0.18 > 2.15,
    "under-balcony service area has standing headroom",
  );
  const upper = aulaDoors(r).find((d) => d.id === "balcony-corridor")!;
  assert.equal(upper.bottom, r.balcony);
  assert.ok(
    upper.bottom + upper.height < r.ceilingEast - 0.25,
    "upper door fits below actual low east roof",
  );
});

test("Revised 160-seat audience, six dining tables and aisles fit without chair collisions", () => {
  const audience = aulaAudience(r),
    dining = aulaDining(r);
  assert.equal(audience.length, 160);
  assert.equal(
    crypto.createHash("sha256").update(JSON.stringify(audience)).digest("hex"),
    "340a7b31973085aba8a0fb0542011b5366e142e3989a9668fd508a45e867d4ce",
    "audience placements remain exactly fixed during the stage/stair correction",
  );
  assert.equal(dining.tables.length, 6);
  assert.equal(dining.chairs.length, 36);
  const rack = AULA.trayRack,
    halfWidth =
      (rack.width * Math.cos(rack.yaw) + rack.depth * Math.sin(rack.yaw)) / 2 +
      0.02,
    halfDepth =
      (rack.width * Math.sin(rack.yaw) + rack.depth * Math.cos(rack.yaw)) / 2 +
      0.02;
  const staffDoor = aulaDoors(r).find((d) => d.id === "north-service")!;
  assert.ok(
    rack.z - halfDepth > 0 && rack.height < r.balcony - 0.18,
    "tray rack clears north wall and balcony",
  );
  assert.ok(
    rack.x + halfWidth < staffDoor.u - staffDoor.width / 2 - 0.05 &&
      rack.x - halfWidth >
        AULA_SERVICE.pillar.x + AULA_SERVICE.pillar.width / 2 + 0.05,
    "tray rack clears staff door and wardrobe post",
  );
  const cart = {
    x: r.width - AULA.trolley.wallInset,
    z: AULA.trolley.z,
    w: 0.54,
    d: 1.06,
  };
  assert.ok(
    cart.x + cart.w / 2 < r.width &&
      cart.z - cart.d / 2 > 3.75 + 2.24 / 2 + 0.1,
    "parked trolley clears wall and left entrance",
  );
  for (const p of [...audience, ...dining.chairs])
    assert.ok(
      Math.abs(p.x - cart.x) > (cart.w + AULA.chair.depth) / 2 + 0.05 ||
        Math.abs(p.z - cart.z) > (cart.d + AULA.chair.depth) / 2 + 0.05,
      "trolley stays clear of fixed chairs",
    );
  const all = [...audience, ...dining.chairs];
  const bounds = (p: (typeof all)[number]) => {
    const w =
      Math.abs(Math.cos(p.yaw)) * AULA.chair.width +
      Math.abs(Math.sin(p.yaw)) * AULA.chair.depth;
    const d =
      Math.abs(Math.sin(p.yaw)) * AULA.chair.width +
      Math.abs(Math.cos(p.yaw)) * AULA.chair.depth;
    return { x: p.x, z: p.z, w, d };
  };
  for (const p of dining.chairs) {
    const b = bounds(p);
    if (Math.abs(b.z - cart.z) < (b.d + cart.d) / 2)
      assert.ok(
        cart.x - cart.w / 2 - (b.x + b.w / 2) > 1.0,
        "metre-wide passage beside catering trolley",
      );
  }
  const leftNS = dining.chairs
      .filter((p) => /^dining-[12]-/.test(p.id))
      .map(bounds),
    rightNS = dining.chairs
      .filter((p) => /^dining-[34]-/.test(p.id))
      .map(bounds);
  assert.ok(
    Math.min(...rightNS.map((p) => p.x - p.w / 2)) -
      Math.max(...leftNS.map((p) => p.x + p.w / 2)) >
      1.0,
    "shifted dining cluster retains central passage",
  );
  for (const p of all) {
    const b = bounds(p);
    assert.ok(
      b.x - b.w / 2 > 0 &&
        b.x + b.w / 2 < r.width &&
        b.z - b.d / 2 > 0 &&
        b.z + b.d / 2 < AULA.stageFront,
    );
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = bounds(all[i]),
        b = bounds(all[j]);
      assert.ok(
        Math.abs(a.x - b.x) > (a.w + b.w) / 2 - 0.001 ||
          Math.abs(a.z - b.z) > (a.d + b.d) / 2 - 0.001,
        `${all[i].id} intersects ${all[j].id}`,
      );
    }
  const bankEdge =
    Math.max(...audience.slice(0, 80).map((p) => p.x)) + AULA.chair.width / 2;
  const otherEdge =
    Math.min(...audience.slice(80).map((p) => p.x)) - AULA.chair.width / 2;
  assert.ok(otherEdge - bankEdge > 1.1, "continuous central aisle");
  assert.ok(
    AULA.audience.rowPitch - AULA.chair.depth >= 0.3,
    "space between chair footprints",
  );
  const back = Math.min(...audience.map((p) => p.z)) - AULA.chair.depth / 2;
  const diningEnd = Math.max(
    ...dining.chairs.map((p) => bounds(p).z + bounds(p).d / 2),
  );
  assert.ok(
    back - diningEnd > 1.0,
    "metre-wide cross aisle between dining and audience",
  );
  const steps = aulaStageSteps(r);
  assert.equal(steps.length, 5);
  assert.ok(
    Math.abs(steps.length * AULA.stageStairs.tread - 0.96) < 1e-10,
    "more treads retain the original total stair run",
  );
  for (const s of steps) {
    assert.ok(
      s.z - s.depth / 2 >
        Math.max(...audience.map((p) => p.z)) + AULA.chair.depth / 2 + 0.65,
      "stairs clear the fixed audience with a cross-path gap",
    );
    assert.ok(
      s.x - s.width / 2 >= r.width * 0.57 - AULA.stageWidth / 2 - 1e-8 &&
        s.x + s.width / 2 <= r.width * 0.57 + AULA.stageWidth / 2 + 1e-8,
      "stairs land inside stage opening",
    );
  }
  assert.ok(
    Math.abs(
      steps.at(-1)!.z + steps.at(-1)!.depth / 2 - aulaStageLanding(r).front,
    ) < 1e-10,
    "top tread joins the full-width landing",
  );
  assert.equal(
    steps[0].width,
    AULA.stageWidth,
    "stairs span the entire stage front",
  );
  assert.ok(
    aulaStageLanding(r).depth > 2.5,
    "roomy top platform behind full-width stairs",
  );
  assert.ok(
    Math.min(...dining.chairs.map((p) => p.z - AULA.chair.depth / 2)) > 2.6,
    "dining furniture leaves the deeper wardrobe/north approach clear",
  );
  // Rotated piano + stool use their actual horizontal extrema, outside the front row.
  for (const [x0, x1, z0, z1] of [
    [-0.73, 0.73, -0.82, 0.98],
    [-0.37, 0.37, -1.18, -0.82],
  ]) {
    const corners = [x0, x1].flatMap((x) =>
      [z0, z1].map((z) => ({
        x:
          AULA.piano.x +
          x * Math.cos(AULA.piano.yaw) +
          z * Math.sin(AULA.piano.yaw),
        z:
          AULA.piano.z -
          x * Math.sin(AULA.piano.yaw) +
          z * Math.cos(AULA.piano.yaw),
      })),
    );
    assert.ok(
      corners.every((p) => p.x > 0 && p.x < r.width && p.z < AULA.stageFront),
    );
    assert.ok(
      Math.min(...corners.map((p) => p.z)) >
        Math.max(...audience.map((p) => p.z)) + AULA.chair.depth / 2,
    );
  }
  for (const door of aulaDoors(r).filter(
    (d) => d.wall === "east" && d.bottom === 0,
  )) {
    const closest = all.filter(
      (p) => Math.abs(p.z - door.u) < door.width / 2 + 0.2,
    );
    assert.ok(
      closest.every((p) => p.x + AULA.chair.depth / 2 < r.width - 0.7),
      "east entrance walking strip",
    );
  }
});

test("Only registered part-boundary triangles change; doors, hatch and kitchen are clear, redundant passage stays closed", () => {
  const offsets = [
    ...AULA_EAST_DOOR_OFFSETS,
    ...AULA_NORTH_DOOR_OFFSETS,
    ...AULA_KITCHEN_BOUNDARY_OFFSETS,
    ...WEST_HALL_JUNCTION_OFFSETS,
    ...WEST_STAIR_JUNCTION_OFFSETS,
  ] as number[];
  const before = JSON.stringify(source);
  const mesh = (positions: number[]) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    const m = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
    m.updateMatrixWorld();
    return m;
  };
  const original = mesh(offsets.flatMap((i) => source.slice(i, i + 9)));
  const opened = mesh(
    offsets.flatMap((i) => aulaShellWallRemainder(source, i, r)),
  );
  for (const door of aulaWallOpenings(r))
    for (const du of [-door.width * 0.4, 0, door.width * 0.4]) {
      const east = door.wall === "east",
        point = aulaWorldPoint(
          r,
          east
            ? [r.width - 0.5, door.bottom + door.height * 0.5, door.u + du]
            : [door.u + du, door.bottom + door.height * 0.5, 0.5],
        );
      const direction = east ? r.east : r.south.clone().negate();
      const ray = new Raycaster(point, direction, 0, 1.5);
      assert.ok(
        ray.intersectObject(original).length > 0,
        `${door.id}: original infill covers this ray`,
      );
      assert.equal(
        ray.intersectObject(opened).length,
        0,
        `${door.id}: actual unobstructed aperture through duplicate faces`,
      );
    }
  // Remaining wall below/alongside the upper entrance must not disappear.
  const ray = new Raycaster(
    aulaWorldPoint(r, [r.width - 0.5, 1.0, 0.81]),
    r.east,
    0,
    1.5,
  );
  assert.ok(ray.intersectObject(opened).length > 0);
  const formerPassage = new Raycaster(
    aulaWorldPoint(r, [5.23, 1.1, 0.5]),
    r.south.clone().negate(),
    0,
    1.0,
  );
  assert.ok(
    formerPassage.intersectObject(opened).length > 0,
    "redundant wardrobe-side opening is closed again in source infill",
  );
  for (const height of [0.5, 2.15]) {
    const belowOrAbove = new Raycaster(
      aulaWorldPoint(r, [AULA_SERVICE.hatch.u, height, 0.5]),
      r.south.clone().negate(),
      0,
      1.5,
    );
    assert.ok(
      belowOrAbove.intersectObject(opened).length > 0,
      "wall below/above serving opening stays intact",
    );
  }
  for (let i = 0; i < source.length; i += 9)
    if (!offsets.includes(i))
      assert.deepEqual(
        aulaShellWallRemainder(source, i, r),
        source.slice(i, i + 9),
      );
  assert.equal(
    JSON.stringify(source),
    before,
    "original source arrays are never mutated",
  );
  for (const m of [original, opened]) {
    m.geometry.dispose();
    (m.material as MeshBasicMaterial).dispose();
  }
});

test("North staff room stays under the retained school roof; serving opening clears balcony and silver countertop", () => {
  const staff = AULA_SERVICE.room,
    h = AULA_SERVICE.hatch;
  assert.ok(
    h.bottom + h.height + 0.075 < r.balcony - 0.18,
    "hatch frame below balcony slab",
  );
  assert.ok(
    Math.abs(
      AULA_SERVICE.countertop.height +
        AULA_SERVICE.countertop.thickness / 2 -
        h.bottom,
    ) < 1e-10,
    "silver top joins open aperture exactly",
  );
  const door = aulaDoors(r).find((d) => d.id === "north-service")!;
  assert.ok(
    door.u + door.width / 2 + 0.07 < h.u - h.width / 2 - 0.07,
    "distinct staff door and hatch",
  );
  assert.ok(
    AULA_SERVICE.doorPane.bottom + AULA_SERVICE.doorPane.height <
      door.height - 0.1,
    "matte door pane fits within timber leaf",
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings
        .filter((b) => b.id === "DEST_DESTLIKA0000SG35")
        .flatMap((b) => b.roofs),
      3,
    ),
  );
  const roof = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
  roof.updateMatrixWorld();
  for (const x of [staff.west, r.width - staff.eastInset])
    for (const z of [staff.back, -0.25]) {
      const ray = new Raycaster(
          aulaWorldPoint(r, [x, 50, z]),
          new Vector3(0, -1, 0),
          0,
          100,
        ),
        hit = ray.intersectObject(roof)[0];
      assert.ok(
        hit,
        "staff room corner remains under original school footprint",
      );
      assert.ok(
        hit.point.y > r.floor + staff.height + 0.15,
        "room ceiling stays below surveyed roof",
      );
    }
  geometry.dispose();
  (roof.material as MeshBasicMaterial).dispose();
  const sourceGeometry = new BufferGeometry();
  sourceGeometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      source.flatMap((_, i) =>
        i % 9 === 0 ? aulaShellWallRemainder(source, i, r) : [],
      ),
      3,
    ),
  );
  const sourceWalls = new Mesh(
    sourceGeometry,
    new MeshBasicMaterial({ side: DoubleSide }),
  );
  sourceWalls.updateMatrixWorld();
  for (const opening of aulaWallOpenings(r).filter((o) => o.wall === "north")) {
    const ray = new Raycaster(
      aulaWorldPoint(r, [opening.u, opening.bottom + opening.height / 2, 0.5]),
      r.south.clone().negate(),
      0,
      0.5 - staff.back - 0.02,
    );
    assert.equal(
      ray.intersectObject(sourceWalls).length,
      0,
      "no retained source infill inside the staff room, including deeper part boundaries",
    );
  }
  sourceGeometry.dispose();
  (sourceWalls.material as MeshBasicMaterial).dispose();
});

test("Industrial kitchen work runs fit the north block and leave the door routes and serving aisle clear", () => {
  const fit = aulaKitchenFit(r),
    staff = AULA_SERVICE.room,
    door = AULA_SERVICE.corridorDoor;
  assert.ok(fit.centralAisle > 2.0);
  assert.ok(fit.hatchApproach > 1.0);
  assert.ok(fit.corridorApproach > 1.5);
  for (const c of [AULA_KITCHEN.wash, AULA_KITCHEN.trays]) {
    assert.ok(
      c.x - c.width / 2 > staff.west &&
        c.x + c.width / 2 < r.width - staff.eastInset,
    );
    assert.ok(
      c.z - c.length / 2 > staff.back && c.z + c.length / 2 < staff.front - 1.0,
    );
    assert.ok(c.height < staff.height - 1.0);
    assert.ok(
      c.x + c.width / 2 < r.width - staff.eastInset - 1.0,
      "east corridor door has an unobstructed approach",
    );
  }
  assert.ok(
    door.z - door.width / 2 > staff.back &&
      door.z + door.width / 2 < staff.front,
  );
});

test("Deep wardrobe pavilion clears all dining chairs and the staff door, and meets the balcony underside", () => {
  const pavilion = aulaWardrobePavilion(r),
    chairs = aulaDining(r).chairs,
    door = aulaDoors(r).find((d) => d.id === "north-service")!;
  for (const post of pavilion.posts) {
    const [x, y, z] = post.position,
      [w, h, d] = post.scale;
    assert.ok(
      x - w / 2 > 0 && x + w / 2 < door.u - door.width / 2,
      "posts stay west of the staff door",
    );
    assert.ok(
      Math.abs(y + h / 2 - (r.balcony - 0.18)) < 1e-10,
      "posts reach the balcony underside",
    );
    for (const c of chairs)
      assert.ok(
        Math.abs(c.x - x) > (w + AULA.chair.depth) / 2 + 0.05 ||
          Math.abs(c.z - z) > (d + AULA.chair.depth) / 2 + 0.05,
        "pavilion posts clear dining-chair envelopes",
      );
  }
  assert.ok(
    Math.max(...pavilion.posts.map((p) => p.position[2] + p.scale[2] / 2)) >
      1.3,
    "wardrobe surround projects over a metre into the Aula",
  );
  assert.ok(
    pavilion.beams.every((b) => b.position[1] - b.scale[1] / 2 >= 2.0),
    "open pavilion preserves headroom below its beams",
  );
  for (const roof of [pavilion.canopy, ...pavilion.beams])
    assert.ok(
      Math.abs(roof.position[1] + roof.scale[1] / 2 - (r.balcony - 0.18)) <
        1e-10,
      "roof must meet the balcony without a vertical gap or slab penetration",
    );
});
