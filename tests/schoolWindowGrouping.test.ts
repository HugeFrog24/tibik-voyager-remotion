import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { courtyardPanels, fourOverTwoLights } from "../src/neighborhood/schoolCourtyardLayout.ts";
import { westPanels } from "../src/neighborhood/schoolWestLayout.ts";
import { southPanels } from "../src/neighborhood/schoolSouthLayout.ts";
import { eastPanels } from "../src/neighborhood/schoolEastLayout.ts";
import { transitPlacement } from "../src/neighborhood/fordTransitLayout.ts";
import { TRANSIT_DIMENSIONS } from "../src/neighborhood/fordTransitLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));

test("the van-side yard wall has only four low-profile lights above the van, below the second floor", () => {
  const panel = westPanels(data).find(p => p.source.sourceWallIndex === 51)!;
  assert.equal(panel.openings.length, 4);
  const roof = transitPlacement(data).base + TRANSIT_DIMENSIONS.height;
  for (const opening of panel.openings) {
    assert.equal(opening.panes, 1);
    assert.ok(opening.width > opening.height * 2);
    assert.ok(opening.y - opening.height / 2 > roof);
    assert.ok(opening.y + opening.height / 2 < panel.bounds.bottom + 3.3);
    assert.equal(opening.layout, undefined);
  }
});

test("only the southern inward-facing teaching walls lose their upper windows", () => {
  const panels = courtyardPanels(data.schoolCourtyardFacades, data);
  for (const id of [55, 58]) {
    const panel = panels.find(p => p.source.sourceWallIndex === id)!;
    assert.ok(panel.origin.z > 17 && panel.normal.z < -0.99, "correction must face north into the southern yards");
    assert.equal(panel.openings.length, 4, "lower window row retained");
    assert.ok(panel.openings.every(o => o.y + o.height / 2 < panel.bounds.bottom + 2.3), "upper wall must be uninterrupted");
  }
  for (const id of [14, 10, 77, 85]) {
    const panel = panels.find(p => p.source.sourceWallIndex === id)!;
    assert.equal(panel.openings.length, 12, "left/middle block windows retained");
    assert.ok(panel.openings.some(o => o.y > panel.bounds.bottom + 5.9));
  }
  assert.equal(panels.flatMap(p => p.openings).length, 144, "four user-sketched west main-hall windows added on wall 64");
});

test("west, south and east regular units fit four upper and two lower lights inside their unchanged openings", () => {
  for (const panels of [westPanels(data), southPanels(data), eastPanels(data)]) {
    const units = panels.flatMap(panel => panel.openings).filter(opening => opening.layout === "four-over-two");
    assert.ok(units.length > 0);
    for (const opening of units) {
      const { lights, split } = fourOverTwoLights(opening);
      const upper = lights.filter(light => light.row === "upper"), lower = lights.filter(light => light.row === "lower");
      assert.equal(upper.length, 4);
      assert.equal(lower.length, 2);
      assert.ok(Math.abs(lower[0].width - upper[0].width * 2) < 1e-8);
      assert.ok(lower[0].height < upper[0].height);
      for (const light of lights) {
        assert.ok(light.width > 0.085 && light.height > 0.075, "glass inset must remain positive");
        assert.ok(light.x - light.width / 2 >= opening.x - opening.width / 2 - 1e-8);
        assert.ok(light.x + light.width / 2 <= opening.x + opening.width / 2 + 1e-8);
        assert.ok(light.y - light.height / 2 >= opening.y - opening.height / 2 - 1e-8);
        assert.ok(light.y + light.height / 2 <= opening.y + opening.height / 2 + 1e-8);
        assert.ok(light.row === "upper" ? light.y > split : light.y < split);
      }
    }
  }
  const specials = [...westPanels(data), ...eastPanels(data)].filter(panel => ["aula", "gym-hall", "upper-glazed-gable"].includes(panel.source.profile));
  assert.ok(specials.length >= 3);
  assert.ok(specials.flatMap(panel => panel.openings).every(opening => opening.layout === undefined));
  assert.ok(courtyardPanels(data.schoolCourtyardFacades).flatMap(panel => panel.openings).every(opening => opening.layout === undefined), "the north/courtyard grouping must remain independent");
});
