import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import {
  ZEBRA_CROSSING as C,
  zebraCrossingLayout,
  zebraPoint,
} from "../src/neighborhood/zebraCrossingLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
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
test("the registered crossing retains 50 cm stripes/gaps and the paint follows the rendered road triangles", () => {
  const m = zebraCrossingLayout(data),
    g = groundSurfaceGeometry(
      data,
      m.stripes.map((polygon) => ({
        polygon,
        color: "white",
        pitch: [20, 20],
        gap: 0,
      })),
      0.006,
    );
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++)
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.006,
      ) < 2e-6,
    );
  for (const stripe of m.stripes) {
    assert.ok(
      Math.abs(
        Math.hypot(stripe[1][0] - stripe[0][0], stripe[1][1] - stripe[0][1]) -
          3,
      ) < 1e-6,
    );
    assert.ok(
      Math.abs(
        Math.hypot(stripe[2][0] - stripe[1][0], stripe[2][1] - stripe[1][1]) -
          0.5,
      ) < 1e-6,
    );
  }
  for (let i = 1; i < m.stripes.length; i++)
    assert.ok(
      Math.abs(
        Math.hypot(
          m.stripes[i][0][0] - m.stripes[i - 1][3][0],
          m.stripes[i][0][1] - m.stripes[i - 1][3][1],
        ) - 0.5,
      ) < 1e-6,
    );
  assert.ok(Math.abs((C.aerialPixel[0] - 1250) * 0.2 - C.center[0]) < 1e-8);
  assert.ok(Math.abs((C.aerialPixel[1] - 1250) * 0.2 - C.center[1]) < 1e-8);
  g.dispose();
});
test("750 mm signs flank the carriageway and the overhead board preserves five metres of clearance", () => {
  const m = zebraCrossingLayout(data),
    normal = new Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw));
  assert.equal(C.signSide, 0.75);
  assert.ok(m.signs[0].v < -C.carriagewayWidth / 2 - 0.5);
  assert.ok(m.signs[1].v > C.carriagewayWidth / 2 + 0.5);
  const overhead = m.signs.find((s) => s.overhead)!;
  for (const u of [-1.5, 0, 1.5])
    for (const v of [-3.75, 0, 3.75]) {
      const [x, z] = zebraPoint(u, v);
      assert.ok(
        overhead.centerY - C.signSide / 2 - terrainSurfaceHeight(data, x, z) >=
          5 - 1e-8,
      );
    }
  assert.ok(
    normal.dot(new Vector3(-C.roadTangent[0], 0, -C.roadTangent[1])) > 0.9999,
    "front sign faces must be readable from the street-view approach",
  );
});
