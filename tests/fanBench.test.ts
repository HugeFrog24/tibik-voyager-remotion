import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Euler, Vector3 } from "three";
import {
  FAN_BENCH,
  fanBenchLayout,
  reservedFanBedPolygon,
} from "../src/neighborhood/fanBenchLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  pointInGroundPolygon,
  westPavingZones,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
test("the fan bench has the four clock directions and descending heights from east to southwest", () => {
  const c = FAN_BENCH,
    m = fanBenchLayout(data),
    [x, z] = c.center;
  assert.ok(
    Math.hypot(
      x - (c.aerialPixel[0] - 1250) * 0.2,
      z - (c.aerialPixel[1] - 1250) * 0.2,
    ) < 1e-8,
  );
  assert.equal(m.arms.length, 4);
  for (let i = 0; i < 4; i++) {
    const arm = m.arms[i],
      angle = Math.atan2(arm.tip[1] - z, arm.tip[0] - x);
    assert.ok(Math.abs(angle - (i * Math.PI) / 4) < 1e-8);
    if (i > 0)
      assert.ok(
        arm.seatY < m.arms[i - 1].seatY - 0.1,
        "left arms must be lower",
      );
  }
  for (const s of m.supports) {
    assert.ok(s.height > 0);
    assert.ok(
      Math.abs(
        s.position[1] -
          s.height / 2 -
          terrainSurfaceHeight(data, s.position[0], s.position[2]) +
          0.055,
      ) < 1e-8,
    );
  }
});
test("the reserved bed and fan arms stay off the adjoining paving and out of one another", () => {
  const m = fanBenchLayout(data),
    p = reservedFanBedPolygon(),
    zones = westPavingZones();
  for (const b of m.boxes.slice(0, 8))
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const q = new Vector3((sx * b.scale[0]) / 2, 0, (sz * b.scale[2]) / 2)
          .applyEuler(new Euler(0, b.rotationY ?? 0, 0))
          .add(new Vector3(...b.position));
        assert.equal(
          pointInGroundPolygon(q.x, q.z, p),
          false,
          "arm overlaps reserved soil",
        );
        assert.equal(
          zones.some((zone) => pointInGroundPolygon(q.x, q.z, zone.polygon)),
          false,
          "fan arm obstructs pavement",
        );
      }
  for (let x = p[0][0] + 0.05; x < p[1][0]; x += 0.2)
    for (let z = p[0][1] + 0.05; z < p[2][1]; z += 0.2)
      assert.equal(
        zones.some((zone) => pointInGroundPolygon(x, z, zone.polygon)),
        false,
        "reserved bed is paved",
      );
});
