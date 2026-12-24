import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import { terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon, westPavingZones } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { WEST_YARD_LANTERN, WEST_YARD_MANHOLE } from "../src/neighborhood/westYardFixtureLayout.ts";
import { TRANSIT_PARKING } from "../src/neighborhood/fordTransitLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));

test("herringbone rectangles tile a clipped, negative-coordinate patch without overlaps or holes", () => {
  const geometry = groundSurfaceGeometry(data, [{ polygon: [[-12.31,13.07],[-11.89,13.07],[-11.89,13.43],[-12.31,13.43]],
    pitch:[.2,.1], gap:0, color:"#888078", bond:"herringbone" }], .003);
  const p = geometry.getAttribute("position"); let area = 0;
  for (let i=0;i<p.count;i+=3) area += Math.abs((p.getX(i+1)-p.getX(i))*(p.getZ(i+2)-p.getZ(i))-(p.getZ(i+1)-p.getZ(i))*(p.getX(i+2)-p.getX(i)))/2;
  assert.ok(Math.abs(area-.42*.36)<1e-5);
  for(let i=0;i<p.count;i++) assert.ok(Math.abs(p.getY(i)-terrainSurfaceHeight(data,p.getX(i),p.getZ(i))-.003)<2e-6);
  geometry.dispose();
});

test("photo-guided cover and lantern remain on paving and clear the van and main walking strip", () => {
  const zones=westPavingZones(), [x,z]=WEST_YARD_MANHOLE.center;
  assert.ok(zones.some(zone=>zone.material==="slab" && pointInGroundPolygon(x,z,zone.polygon)));
  assert.ok(WEST_YARD_MANHOLE.square/2>WEST_YARD_MANHOLE.collarRadius);
  const [lx,lz]=WEST_YARD_LANTERN.center;
  assert.ok(zones.some(zone=>pointInGroundPolygon(lx,lz,zone.polygon)));
  assert.ok(Math.abs(lz-z)>1.5);
  assert.ok(Math.hypot(lx-TRANSIT_PARKING.center[0],lz-TRANSIT_PARKING.center[1])>3.5);
  assert.ok(zones.some(zone=>zone.material==="sett" && zone.bond==="herringbone"));
});
