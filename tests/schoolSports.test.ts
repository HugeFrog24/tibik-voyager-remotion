import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Euler, Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  sportsLayout,
  SPORTS_TABLE_PAD,
  SPORTS_TABLE,
  SPORTS_BENCHES,
  BASKET_COURT,
} from "../src/neighborhood/schoolSportsLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
test("the sports table and two west-facing benches fit their terrain-level paving island", () => {
  const m = sportsLayout(data);
  assert.ok(
    Math.hypot(
      SPORTS_TABLE.centerX - (1599 - 1250) * 0.2,
      SPORTS_TABLE.centerZ - (1265 - 1250) * 0.2,
    ) < 0.3,
  );
  for (const b of [...m.table.boxes, ...m.benches])
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const p = new Vector3((x * b.scale[0]) / 2, 0, (z * b.scale[2]) / 2)
          .applyEuler(new Euler(0, b.rotationY ?? 0, 0))
          .add(new Vector3(...b.position));
        assert.ok(
          pointInGroundPolygon(p.x, p.z, SPORTS_TABLE_PAD),
          "table or bench leaves its island",
        );
      }
  for (const [x, z] of SPORTS_BENCHES) {
    assert.ok(x > SPORTS_TABLE.centerX + 2);
    const backs = m.benches.filter(
      (b) =>
        Math.abs(b.position[2] - z) < 0.05 &&
        b.position[1] > terrainSurfaceHeight(data, x, z) + 0.6,
    );
    assert.equal(backs.length, 3);
    assert.ok(
      backs.every((b) => b.position[0] > x),
      "backrest must be east of the seat",
    );
  }
  const g = groundSurfaceGeometry(
      data,
      [
        {
          polygon: SPORTS_TABLE_PAD,
          color: "#999999",
          pitch: [0.45, 0.45],
          gap: 0.007,
        },
      ],
      0.003,
    ),
    p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 19)
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.003,
      ) < 1e-5,
      "paving island is raised",
    );
  g.dispose();
});
test("basketball markers follow the northern court and baskets face inward from opposite ends", () => {
  const m = sportsLayout(data),
    c = BASKET_COURT;
  assert.equal(m.baskets.length, 2);
  assert.ok(m.markings.length > 80);
  assert.ok(
    m.baskets[0].rim[0] > m.baskets[0].backboard[0] &&
      m.baskets[1].rim[0] < m.baskets[1].backboard[0],
  );
  assert.equal(m.baskets[0].rim[2], m.baskets[1].rim[2]);
  for (const polygon of m.markings)
    for (const [x, z] of polygon)
      assert.ok(
        x >= c.west - 0.04 &&
          x <= c.east + 0.04 &&
          z >= c.north - 0.04 &&
          z <= c.south + 0.04,
        "marker leaves court",
      );
});
