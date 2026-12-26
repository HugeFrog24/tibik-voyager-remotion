import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { neighborhoodCamera, terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon, WEST_SAND_AREAS, westPavingZones } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { CLIMBING_FRAME, climbingFrameLayout, TABLE_TENNIS, TABLE_TENNIS_PAD, tableTennisLayout, northwestTennisBenchesLayout, type PlayPoint } from "../src/neighborhood/schoolPlaygroundLayout.ts";
import {BALANCE_PLAYGROUND,balancePlaygroundLayout,balancePlaygroundPoint,balanceSurfacePolygon} from "../src/neighborhood/balancePlaygroundLayout.ts";
import { PLAY_HILLS, playHillRise, playHillsGeometry } from "../src/neighborhood/playHillsLayout.ts";
import { markedFlowerBedLayout, markedFlowerBedPlanting } from "../src/neighborhood/schoolWestGardenLayout.ts";
import { schoolCirculationLayout } from "../src/neighborhood/schoolCirculationLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import { perimeterPlantingLayout } from "../src/neighborhood/perimeterPlantingLayout.ts";
import { benchGroveGroundPolygons } from "../src/neighborhood/benchGroveLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const frame = climbingFrameLayout(data), table = tableTennisLayout(data);

test("marked play paths join the frontage and south return without covering the woodchips or hill skirt",()=>{
  const paths=schoolCirculationLayout(data);
  assert.equal(paths.markedPlayPaths.length,6);
  assert.equal(paths.playJunctions.length,6);
  const retained=perimeterPlantingLayout(data).trees;
  assert.equal(retained.length,64,"paving must retain the existing perimeter trees");
  assert.equal(paths.patches.some(p=>pointInGroundPolygon(110.5,31,p.polygon)),false,"rejected trackside spur remains");
  const garden=paths.southGardenLink.polygon;
  assert.ok(Math.max(...garden.map(p=>p[0]))<3&&Math.min(...garden.map(p=>p[0]))>0,"garden link is not west of the bench grove");
  assert.ok(Math.min(...garden.map(p=>p[1]))>28&&Math.max(...garden.map(p=>p[1]))<38);
  assert.equal(benchGroveGroundPolygons().some(p=>pointInGroundPolygon(1.5,33.2,p)),false,"dirt hides the paved garden link");
  for(const id of ['perimeter-south-72','perimeter-south-73','perimeter-south-74'])assert.ok(retained.some(t=>t.id===id),"new path hides an established perimeter tree");
  const middle=paths.markedPlayPaths.find(p=>p.id==='walkway-hills link')!;
  assert.ok(Math.min(...middle.polygon.map(p=>p[0]))>BALANCE_PLAYGROUND.surfaceBounds[2]);
  assert.ok(Math.max(...middle.polygon.map(p=>p[0]))<PLAY_HILLS.boundsX[0]);
  for(const p of paths.markedPlayPaths)for(const v of p.polygon){
    assert.equal(pointInGroundPolygon(...v,balanceSurfacePolygon()),false);
    assert.ok(!(v[0]>PLAY_HILLS.boundsX[0]&&v[0]<PLAY_HILLS.boundsX[1]&&Math.abs(v[1]-PLAY_HILLS.center[1])<PLAY_HILLS.size[1]/2));
  }
  const g=groundSurfaceGeometry(data,paths.junctions,.0045),a=g.getAttribute('position');
  assert.ok(a.count>100);
  for(let i=0;i<a.count;i++)assert.ok(Math.abs(a.getY(i)-terrainSurfaceHeight(data,a.getX(i),a.getZ(i))-.0045)<2e-6,"junction cross leaves DGM terrain");
  g.dispose();
});

test("the marked raised flower bed stays north of the existing tree and outside the school",()=>{
  const bed=markedFlowerBedLayout(data);
  const planting=markedFlowerBedPlanting(bed);
  assert.deepEqual(markedFlowerBedPlanting(bed),planting,"flowers vary between frame/chunk renders");
  assert.ok(new Set(planting.flowers.map(p=>p.color)).size>=6,"flower palette repeats too narrowly");
  assert.ok(Math.max(...planting.flowers.map(p=>p.position[1]))-Math.min(...planting.flowers.map(p=>p.position[1]))>.25,"flower heights look uniform");
  for(const p of [...planting.leaves,...planting.flowers])assert.ok(pointInGroundPolygon(p.position[0],p.position[2],bed.soil),"plant leaves the inset soil");
  assert.ok(bed.top-terrainSurfaceHeight(data,...bed.center)>.59);
  assert.ok(bed.boxes.length>250&&bed.boxes.every(b=>b.position.every(Number.isFinite)&&b.scale.every(s=>s>0)));
  for(const p of bed.soil)assert.ok(pointInGroundPolygon(...p,bed.polygon));
  for(const p of bed.polygon)assert.equal(data.buildings.some(b=>p[0]>b.bounds[0]&&p[0]<b.bounds[2]&&p[1]>b.bounds[1]&&p[1]<b.bounds[3]),false);
  for(const p of [...bed.polygon,bed.center])assert.equal(westPavingZones().some(z=>pointInGroundPolygon(...p,z.polygon)),false,"bed occupies the garden path");
  assert.ok(Math.max(...bed.polygon.map(p=>p[0]))<-22.1,"bed occupies the terrace projection");
  assert.ok(Math.max(...bed.polygon.map(p=>p[1]))<6.0,"bed occupies the established tree root position");
});

test("the northwest tennis platform benches face the playing area and meet the terrain",()=>{
  const benches=northwestTennisBenchesLayout(data);
  assert.equal(benches.length,2);
  assert.equal(benches[0].boxes[0].rotationY,0,"west-edge bench must face east");
  assert.equal(benches[1].boxes[0].rotationY,-Math.PI/2,"north-edge bench must face south");
  assert.ok(benches[0].center[0]<benches[1].center[0]&&benches[0].center[2]>benches[1].center[2],"benches must occupy perpendicular west/north edges");
  for(const bench of benches){
    assert.ok(bench.center[0]<TABLE_TENNIS.centerX&&bench.center[2]<TABLE_TENNIS.centerZ);
    for(const box of bench.boxes){
      const yaw=box.rotationY??0,c=Math.cos(yaw),s=Math.sin(yaw);
      for(const sx of [-1,1])for(const sz of [-1,1]){
        const x=box.position[0]+sx*box.scale[0]/2*c+sz*box.scale[2]/2*s;
        const z=box.position[2]-sx*box.scale[0]/2*s+sz*box.scale[2]/2*c;
        assert.ok(pointInGroundPolygon(x,z,TABLE_TENNIS_PAD),"bench leaves tennis platform");
        assert.ok(!(Math.abs(x-TABLE_TENNIS.centerX)<TABLE_TENNIS.length/2+.8&&Math.abs(z-TABLE_TENNIS.centerZ)<TABLE_TENNIS.width/2+.8),"bench intrudes on enlarged table's play clearance");
      }
      if(box.scale[0]===.055&&box.scale[2]===.055){
        assert.ok(Math.abs(box.position[1]-box.scale[1]/2-terrainSurfaceHeight(data,box.position[0],box.position[2]))<1e-8);
      }
    }
  }
});
test("three connected hill crests keep the red tube's crawl passage open north to south",()=>{
  const c=PLAY_HILLS,m=playHillsGeometry(data),material=new MeshBasicMaterial({side:DoubleSide}),mesh=new Mesh(m.geometry,material);
  assert.ok(Math.abs(c.boundsX[1]-(1526-1250)*.2)<.3,"eastern hill edge must stop at the registered pavement");
  m.geometry.computeBoundingBox();
  assert.ok(Math.abs(m.geometry.boundingBox!.min.x-39.2)<1e-4,"western hill skirt was not trimmed");
  assert.ok(Math.abs(m.geometry.boundingBox!.max.x-55.2)<1e-4,"eastern hill edge moved");
  assert.ok(c.boundsX[0]-BALANCE_PLAYGROUND.surfaceBounds[2]>=1.6,"separation closes between woodchips and hills");
  mesh.updateMatrixWorld();
  for(const x of c.peaks)assert.ok(playHillRise(x,0)>1.3&&playHillRise(x,0)>playHillRise(x+1.7,0),"missing distinct grassy crest");
  for(const x of c.boundsX.map(x=>x-c.center[0]))assert.equal(playHillRise(x,0),0);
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
    assert.ok(pointInGroundPolygon(p[0],p[2],balanceSurfacePolygon()));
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
