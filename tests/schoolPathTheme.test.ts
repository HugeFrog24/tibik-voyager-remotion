import assert from "node:assert/strict";
import test from "node:test";
import { pathRectangle, pathJunctionPolygon, SCHOOL_PATH_THEME, themePathStrip } from "../src/neighborhood/schoolPathTheme.ts";
import { westPavingZones, pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";

const area=(p:number[][])=>Math.abs(p.reduce((a,v,i)=>a+v[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*v[1],0))/2;
test("the theme preserves wide, narrow and rotated footprints with four full center columns",()=>{
  for(const width of [.55,.78,1.3,2.2,3.8]) for(const endpoint of [[5,0],[4,3]] as [number,number][]){
    const footprint=pathRectangle([0,0],endpoint,width),patches=themePathStrip(footprint,0),center=patches[1];
    assert.ok(Math.abs(patches.reduce((a,p)=>a+area(p.polygon),0)-area(footprint))<1e-8);
    const p=center.polygon;
    assert.ok(Math.abs(Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])/center.pitch[0]-4)<1e-8);
    assert.deepEqual(center.gridOrigin,p[0]);
    assert.equal(center.color,SCHOOL_PATH_THEME.center);
    assert.equal(patches[0].color,SCHOOL_PATH_THEME.edge);
  }
});
test("junctions are white plus shapes and stop at boundary ends",()=>{
  const plus=pathJunctionPolygon(-.7,.7,-.7,.7,true,true,true,true);
  assert.ok(pointInGroundPolygon(0,1.0,plus)); assert.ok(pointInGroundPolygon(1.0,0,plus));
  assert.equal(pointInGroundPolygon(1,1,plus),false);
  const corner=pathJunctionPolygon(-.7,.7,-.7,.7,false,true,false,true);
  assert.equal(pointInGroundPolygon(-1,0,corner),false);
  assert.equal(pointInGroundPolygon(0,-1,corner),false);
  const junctions=westPavingZones().filter(p=>p.role==="junction");
  assert.equal(junctions.length,15); assert.ok(junctions.every(p=>p.color===SCHOOL_PATH_THEME.junction));
});
