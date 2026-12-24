import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { PERIMETER_FENCE, perimeterFenceLayout } from "../src/neighborhood/perimeterFenceLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const m = perimeterFenceLayout(data);
const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = (points: number[][]) => points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);

test("the two map-derived enclosures share one divider and leave the north forecourt open", () => {
  const divider = m.routes.find(r => r.id.startsWith("shared"))!;
  const expected = length(m.schoolRing) + length(m.grassRing) - length(divider.points) - length(m.northOpening);
  assert.ok(Math.abs(m.bays.reduce((sum, b) => sum + distance(b.a, b.b), 0) - expected) < 1e-8);
  const edges = m.bays.map(b => [b.a, b.b].map(p => p.map(n => n.toFixed(5)).join(":")).sort().join("|"));
  assert.equal(new Set(edges).size, edges.length, "no doubled fence bays on the common boundary");
  // North/south approaches through the actual entrance and lavender-field X positions.
  for (const x of [-18, -8, 3, 9.03, 18, 26, 34, 40]) {
    assert.ok(m.bays.every(b => {
      if (x < Math.min(b.a[0], b.b[0]) || x > Math.max(b.a[0], b.b[0])) return true;
      const z = b.a[1] + (b.b[1] - b.a[1]) * (x - b.a[0]) / (b.b[0] - b.a[0]);
      return z < -50 || z > -26;
    }), `north approach blocked at X ${x}`);
  }
});

test("every fitted fence bay has fifteen bars following the original terrain and an elevated spike comb", () => {
  assert.ok(m.bays.length > 300);
  for (const bay of m.bays) {
    assert.equal(bay.barCount, 15);
    assert.ok(Math.abs(distance(bay.a, bay.b) - PERIMETER_FENCE.targetPanelLength) < 0.1);
    const py = terrainSurfaceHeight(data, ...bay.a), qy = terrainSurfaceHeight(data, ...bay.b);
    m.bars.slice(bay.barStart, bay.barStart + bay.barCount).forEach((bar, i) => {
      const [x, y, z] = bar.position, h = bar.scale[1];
      assert.ok(h > 1.4 && h < 1.9);
      assert.ok(Math.abs(y - h / 2 - terrainSurfaceHeight(data, x, z) - 0.1) < 1e-8);
      assert.ok(Math.abs(y + h / 2 - py - (qy - py) * (i + 1) / 16 - PERIMETER_FENCE.topRail) < 1e-8);
    });
  }
  assert.ok(m.spikes.length > m.bars.length * 2);
  assert.ok([...m.posts, ...m.rails, ...m.bars, ...m.spikes].every(v => [...v.position, ...v.scale, ...v.quaternion].every(Number.isFinite) && v.scale.every(n => n > 0)));
});
