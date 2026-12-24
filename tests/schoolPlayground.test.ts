import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { neighborhoodCamera, terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon, WEST_SAND_AREAS, westPavingZones } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { CLIMBING_FRAME, climbingFrameLayout, TABLE_TENNIS, TABLE_TENNIS_PAD, tableTennisLayout, type PlayPoint } from "../src/neighborhood/schoolPlaygroundLayout.ts";
import {BALANCE_PLAYGROUND,balancePlaygroundLayout,balancePlaygroundPoint} from "../src/neighborhood/balancePlaygroundLayout.ts";
import { PLAY_HILLS, playHillRise, playHillsGeometry } from "../src/neighborhood/playHillsLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const frame = climbingFrameLayout(data), table = tableTennisLayout(data);
test("three connected hill crests keep the red tube's crawl passage open north to south",()=>{
  const c=PLAY_HILLS,m=playHillsGeometry(data),material=new MeshBasicMaterial({side:DoubleSide}),mesh=new Mesh(m.geometry,material);
  assert.ok(Math.abs(c.center[0]+c.size[0]/2-(1526-1250)*.2)<.3,"eastern hill edge must stop at the registered pavement");
  mesh.updateMatrixWorld();
  for(const x of c.peaks)assert.ok(playHillRise(x,0)>1.3&&playHillRise(x,0)>playHillRise(x+1.7,0),"missing distinct grassy crest");
  for(const x of [-c.size[0]/2,c.size[0]/2])assert.equal(playHillRise(x,0),0);
  for(const direction of [-1,1])for(const x of [-.35,0,.35])for(const dy of [-.25,0,.25]){
    const start=new Vector3(c.center[0]+x,m.pipeY+dy,c.center[1]+direction*4);
    assert.equal(new Raycaster(start,new Vector3(0,0,-direction),0,8).intersectObject(mesh).length,0,"grass blocks the crawl tunnel");
  }
  for(const z of [-3.3,3.3])assert.ok(Math.abs(m.pipeBase-terrainSurfaceHeight(data,c.center[0],c.center[1]+z))<.08,"pipe mouth floats above surrounding ground");
  for(const geometry of [m.pipeOuter,m.pipeInner,m.pipeMouths]){
    const pipe=new Mesh(geometry,material);pipe.updateMatrixWorld();
    assert.equal(new Raycaster(new Vector3(c.center[0],m.pipeY,c.center[1]+4),new Vector3(0,0,-1),0,8).intersectObject(pipe).length,0,"pipe was capped");
    geometry.dispose();
  }
  m.geometry.dispose();material.dispose();
});
test("the additional balance walkway fits its road-side surface and inspection camera",()=>{
  const c=BALANCE_PLAYGROUND,m=balancePlaygroundLayout(data),[x,z]=c.center;
  assert.ok(Math.hypot(x-(1391-1250)*.2,z-(1409-1250)*.2)<.3,"central deck leaves its registered DOP20 footprint");
  const northArm=balancePlaygroundPoint(-5.3,-1.85),southArm=balancePlaygroundPoint(4.4,1.85);
  assert.ok(northArm[0]<x&&northArm[1]<z&&southArm[0]>x&&southArm[1]>z,"offset arms must follow the aerial's west/north and east/south branches");
  const view=neighborhoodCamera(0,-55,15,16,false,[x,9.3,z]);
  const camera=new PerspectiveCamera(40,1920/1080,1,3000);camera.position.set(...view.position);camera.lookAt(...view.target);camera.updateMatrixWorld();
  for(const p of [...m.boards.map(b=>b.position),...m.beams.flatMap(b=>[b.a,b.b])]){
    assert.ok(Math.abs(p[0]-x)<c.surface[0]/2&&Math.abs(p[2]-z)<c.surface[1]/2);
    assert.equal(data.buildings.some(b=>p[0]>b.bounds[0]&&p[0]<b.bounds[2]&&p[2]>b.bounds[1]&&p[2]<b.bounds[3]),false,"walkway overlaps school");
    const ndc=new Vector3(...p).project(camera);assert.ok(Math.abs(ndc.x)<.92&&Math.abs(ndc.y)<.92&&ndc.z<1,"walkway cropped");
  }
  for(const [dx,dz] of [[-5.3,-1.85],[4.4,1.85]]){
    const [px,pz]=balancePlaygroundPoint(dx,dz);
    const end=m.boards.filter(b=>Math.abs(b.position[2]-pz)<.1).sort((a,b)=>Math.abs(a.position[0]-px)-Math.abs(b.position[0]-px))[0];
    assert.ok(end.position[1]+.03-terrainSurfaceHeight(data,end.position[0],end.position[2])<.13,"ramp end floats above ground");
  }
  assert.ok(m.beams.every(b=>new Vector3(...b.a).distanceTo(new Vector3(...b.b))>0));
});
const framePoints: PlayPoint[] = [
  ...frame.boxes.flatMap(box => [-1, 1].flatMap(sx => [-1, 1].flatMap(sy => [-1, 1].map(sz =>
    [box.position[0] + sx * box.scale[0] / 2, box.position[1] + sy * box.scale[1] / 2, box.position[2] + sz * box.scale[2] / 2] as PlayPoint)))),
  ...frame.bars.flatMap(bar => [bar.a, bar.b]),
  ...Array.from({ length: frame.roof.length / 3 }, (_, i) => frame.roof.slice(i * 3, i * 3 + 3) as PlayPoint),
  ...Array.from({ length: frame.slidePositions.length / 3 }, (_, i) => frame.slidePositions.slice(i * 3, i * 3 + 3) as PlayPoint),
];

test("the sketch-guided climbing frame fits the marked sandbox and retains its cardinal directions", () => {
  const sand = WEST_SAND_AREAS.find(area => !area.shade)!;
  for (const [x, , z] of framePoints) {
    assert.ok(pointInGroundPolygon(x, z, sand.polygon), `play apparatus leaves marked sandbox: ${x},${z}`);
    assert.equal(westPavingZones().some(zone => pointInGroundPolygon(x, z, zone.polygon)), false, "apparatus obstructs path");
    assert.equal(data.buildings.some(b => x > b.bounds[0] && x < b.bounds[2] && z > b.bounds[1] && z < b.bounds[3]), false, "apparatus intersects a building");
  }
  assert.ok(CLIMBING_FRAME.netWestX < CLIMBING_FRAME.ladderWestX && CLIMBING_FRAME.ladderWestX < CLIMBING_FRAME.towerX);
  const start = frame.slide[0], end = frame.slide.at(-1)!;
  assert.ok(end[2] < start[2] - 3 && end[0] >= start[0], "slide must leave north, slightly east");
  assert.ok(Math.abs(end[1] - terrainSurfaceHeight(data, end[0], end[2]) - 0.11) < 1e-8, "slide exit must meet the sand");
  assert.ok(frame.topY > frame.deckY + 1.8);
  const ropes = frame.bars.filter(bar => bar.material === "rope");
  assert.ok(ropes.length > 50 && frame.knots.length > 30);
  assert.ok(ropes.every(bar => bar.a[0] < CLIMBING_FRAME.ladderWestX && bar.b[0] < CLIMBING_FRAME.ladderWestX));
});

test("playground geometry remains in frame and the table is level inside its ground-level paved platform", () => {
  for (const view of [neighborhoodCamera(0, -100, 43, 74, false, [-29, 8.5, 6.5]), neighborhoodCamera(0, -155, 13.4, 14, false, [-44, 10.1, 16.9])]) {
    const camera = new PerspectiveCamera(40, 1920 / 1080, 1, 3000); camera.position.set(...view.position); camera.lookAt(...view.target); camera.updateMatrixWorld();
    for (const point of framePoints) {
      const ndc = new Vector3(...point).project(camera);
      assert.ok(Math.abs(ndc.x) < 0.94 && Math.abs(ndc.y) < 0.94 && ndc.z < 1, `climbing frame cropped: ${ndc.toArray()}`);
    }
  }
  for (const box of [...frame.boxes, ...table.boxes]) {
    assert.ok(box.position.every(Number.isFinite) && box.scale.every(s => s > 0));
  }
  for (const bar of [...frame.bars, ...table.bars]) assert.ok(Math.hypot(...bar.a.map((v, i) => v - bar.b[i])) > 0 && bar.radius > 0);
  for (const box of table.boxes) for (const sx of [-1, 1]) for (const sz of [-1, 1]) assert.ok(pointInGroundPolygon(
    box.position[0] + sx * box.scale[0] / 2, box.position[2] + sz * box.scale[2] / 2, TABLE_TENNIS_PAD));
  const slab = westPavingZones().find(zone => zone.polygon === TABLE_TENNIS_PAD);
  assert.equal(slab?.material, "slab");
  assert.ok(table.top > terrainSurfaceHeight(data, TABLE_TENNIS.centerX, TABLE_TENNIS.centerZ) + 0.7);
});
