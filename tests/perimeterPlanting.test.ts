import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { perimeterPlantingLayout } from "../src/neighborhood/perimeterPlantingLayout.ts";
import { blocksSouthGate, SOUTH_CAR_GATE } from "../src/neighborhood/schoolGateLayout.ts";
import { perimeterFenceRoutes } from "../src/neighborhood/perimeterFenceLayout.ts";
import { westLandscapeLayout } from "../src/neighborhood/westLandscapeLayout.ts";

const data:NeighborhoodData=JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json",import.meta.url),"utf8"));
const layout=perimeterPlantingLayout(data);
test("three dense border belts use local canopy evidence without replacing registered trees",()=>{
  assert.ok(data.perimeterTrees.every(t=>t.height>4&&t.height<30&&t.heightSource.includes("DOM1")));
  for(const side of ["west","south","east"]) assert.ok(layout.trees.some(t=>t.side===side));
  assert.ok(layout.trees.length>40);assert.ok(layout.shrubs.length>250);
  for(const t of layout.trees)assert.ok(![...data.trees,...data.westGroundTrees].some(old=>Math.hypot(old.position[0]-t.position[0],old.position[2]-t.position[2])<3));
});
test("the south vehicle gate and approach stay clear of trunks, crowns and low foliage",()=>{
  const gate=perimeterFenceRoutes(data).routes.find(r=>r.id==="school south car gate")!.points;
  assert.ok(Math.abs(gate[0][0]-gate[1][0]-SOUTH_CAR_GATE.width)<1e-8);
  for(const tree of [...layout.trees,...westLandscapeLayout(data).trees])assert.equal(blocksSouthGate(tree.position[0],tree.position[2],tree.crownRadius),false);
  for(const shrub of layout.shrubs)assert.equal(blocksSouthGate(shrub.position[0],shrub.position[2],shrub.radius*1.15),false);
  for(let z=SOUTH_CAR_GATE.approachNorthZ;z<49;z+=.5)assert.ok(blocksSouthGate(SOUTH_CAR_GATE.driveCenterX,z));
  assert.ok(westLandscapeLayout(data).trees.every(t=>t.id!=="west-crown-16"));
});
