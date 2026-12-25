import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  classroomDesks,
  classroomRegistration,
  CLASSROOM_TOOL_BOARD,
  classroomSink,
  classroomDoorHardware,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomStationery } from "../src/neighborhood/classroomStationeryLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import {
  braillePaperGeometry,
  braillePaperPoint,
} from "../src/neighborhood/braillePaper.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const room = classroomRegistration(data),
  desks = classroomDesks(room);
const corners = (d: (typeof desks)[number]) =>
  [-1, 1].flatMap((a) =>
    [-1, 1].map((b) => {
      const x = (a * d.depth) / 2,
        z = (b * d.width) / 2;
      return [
        d.x + x * Math.cos(d.yaw) + z * Math.sin(d.yaw),
        d.z - x * Math.sin(d.yaw) + z * Math.cos(d.yaw),
      ];
    }),
  );
const separate = (a: (typeof desks)[number], b: (typeof desks)[number]) =>
  [a.yaw, b.yaw].some((yaw) =>
    [
      [Math.cos(yaw), -Math.sin(yaw)],
      [Math.sin(yaw), Math.cos(yaw)],
    ].some(([x, z]) => {
      const pa = corners(a).map((p) => p[0] * x + p[1] * z),
        pb = corners(b).map((p) => p[0] * x + p[1] * z);
      return (
        Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)
      );
    }),
  );

test("slightly skewed desk tops do not intersect; computers retain their original placements", () => {
  for (let i = 0; i < desks.length; i++)
    for (let j = i + 1; j < desks.length; j++)
      assert.ok(
        separate(desks[i], desks[j]),
        `${desks[i].id}/${desks[j].id} overlap`,
      );
  for (const d of desks) {
    const base =
      d.kind === "equipment"
        ? -Math.PI / 2
        : d.kind === "teacher"
          ? Math.PI
          : d.kind === "braille"
            ? Math.PI / 2
            : 0;
    assert.ok(Math.abs(d.yaw - base) <= (5 * Math.PI) / 180);
    if (d.kind !== "equipment") assert.ok(Math.abs(d.yaw - base) > 0);
  }
  assert.deepEqual(
    desks
      .filter((d) => d.kind === "equipment")
      .map(({ id, x, z, yaw, width, depth }) => ({
        id,
        x,
        z,
        yaw,
        width,
        depth,
      })),
    [
      {
        id: "W1",
        x: 2.05,
        z: room.depth - 0.48,
        yaw: -Math.PI / 2,
        width: 1.22,
        depth: 0.67,
      },
      {
        id: "W2",
        x: 5.68,
        z: room.depth - 0.48,
        yaw: -Math.PI / 2,
        width: 1.22,
        depth: 0.67,
      },
    ],
  );
  assert.equal(desks.find((d) => d.id === "T1")!.width, 2);
});

test("middle and southern student rows nearly meet; the north/braille side retains a larger aisle", () => {
  for (const [middle, left] of [
    ["P2", "P7"],
    ["P3", "P4"],
    ["P5", "P6"],
  ]) {
    const m = desks.find((d) => d.id === middle)!,
      l = desks.find((d) => d.id === left)!;
    const gap =
      Math.min(...corners(l).map((p) => p[1])) -
      Math.max(...corners(m).map((p) => p[1]));
    assert.ok(gap > 0 && gap < 0.09, `${middle}/${left}: ${gap}`);
  }
  const north = desks.find((d) => d.id === "P1")!,
    middle = desks.find((d) => d.id === "P2")!;
  assert.ok(
    Math.min(...corners(middle).map((p) => p[1])) -
      Math.max(...corners(north).map((p) => p[1])) >
      0.55,
  );
  const basin = classroomSink();
  assert.ok(
    CLASSROOM_TOOL_BOARD.z + CLASSROOM_TOOL_BOARD.width / 2 <
      basin.z - basin.mirrorWidth / 2,
  );
});

test("seeded stationery fits desktop edges, is seek/order independent and gives each pupil one pencil case", () => {
  const serialized = new Map(
    desks.map((d) => [d.id, JSON.stringify(classroomStationery(d))]),
  );
  const colors = new Set();
  for (const d of [...desks].reverse()) {
    const items = classroomStationery(d);
    assert.equal(JSON.stringify(items), serialized.get(d.id));
    assert.equal(
      items.filter((p) => p.kind === "case").length,
      d.kind === "pupil" || d.kind === "braille" ? 1 : 0,
    );
    for (const p of items) {
      const rx =
        (Math.abs(Math.cos(p.yaw)) * p.length) / 2 +
        (Math.abs(Math.sin(p.yaw)) * p.width) / 2;
      const rz =
        (Math.abs(Math.sin(p.yaw)) * p.length) / 2 +
        (Math.abs(Math.cos(p.yaw)) * p.width) / 2;
      assert.ok(
        Math.abs(p.x) + rx < d.depth / 2 - 0.005,
        `${d.id}/${p.kind}: x edge`,
      );
      assert.ok(
        Math.abs(p.z) + rz < d.width / 2 - 0.005,
        `${d.id}/${p.kind}: z edge`,
      );
      if (p.kind === "folder") colors.add(p.color);
      if (d.kind === "braille")
        assert.ok(
          Math.abs(p.z) - rz > 0.3,
          "brailler working area remains clear",
        );
    }
    if (d.kind === "teacher") {
      const book = items.find((p) => p.kind === "register")!;
      assert.equal(book.length, 0.304);
      assert.equal(book.width, 0.215);
    }
  }
  assert.ok(colors.size >= 3);
});

test("west door handing is left-hinged from inside and the braille sheet curls away from the typist", () => {
  const hardware = classroomDoorHardware(room, "west");
  // Looking west, screen-right is room -Z.
  assert.ok(-hardware.hingeZ < -hardware.handleZ);
  const bottom = braillePaperPoint(0, 0),
    middle = braillePaperPoint(0.5, 0),
    top = braillePaperPoint(1, 0);
  assert.ok(
    top.x < bottom.x - 0.07 &&
      top.y > bottom.y + 0.02 &&
      top.y < bottom.y + 0.07,
  );
  assert.ok(
    middle.x > (bottom.x + top.x) / 2 + 0.01,
    "a smooth bend rather than a tilted rigid slab",
  );
  const g = braillePaperGeometry();
  assert.ok(g.getAttribute("position").count > 100);
  for (const n of g.getAttribute("normal").array) assert.ok(Number.isFinite(n));
  g.dispose();
});
