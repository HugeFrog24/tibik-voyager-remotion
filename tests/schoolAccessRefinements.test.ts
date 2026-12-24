import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {Vector3} from "three";
import type {NeighborhoodData} from "../src/neighborhood/neighborhoodData.ts";
import {terrainSurfaceHeight} from "../src/neighborhood/neighborhoodData.ts";
import {northAlternativeEntranceLayout} from "../src/neighborhood/northAlternativeEntranceLayout.ts";
import {northSideAccessLayout,sideRampClippingPlanes,SIDE_RAMPS} from "../src/neighborhood/northSideAccessLayout.ts";
import {eastConnectorEntrance,eastPanels} from "../src/neighborhood/schoolEastLayout.ts";
import {courtyardEntrance,courtyardPanels,facadeBaseSegments,insideCourtyardPolygon} from "../src/neighborhood/schoolCourtyardLayout.ts";
import {isDetailedNorthTriangle} from "../src/neighborhood/schoolNorthLayout.ts";

const data:NeighborhoodData=JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json",import.meta.url),"utf8"));

test("alternative north doors replace the vestibule front and retain its side returns",()=>{
  const m=northAlternativeEntranceLayout(data),p=m.panel;
  assert.equal(p.source.sourceWallIndex,33);
  assert.ok(p.normal.z<-.99);
  assert.ok(Math.abs(p.bounds.right-p.bounds.left-3.813)<.005);
  assert.deepEqual(p.openings.map(o=>o.panes),[4,2]);
  for(const o of p.openings)for(const sx of [-1,1])for(const sy of [-1,1])
    assert.ok(insideCourtyardPolygon(o.x+sx*o.width/2,o.y+sy*o.height/2,p.polygon));
  const school=data.buildings.find(b=>b.id==="DEST_DESTLIKA0000SG35")!;
  for(const offset of p.source.sourceTriangleOffsets)assert.ok(isDetailedNorthTriangle(school.walls,offset));
  // The east return, accidentally selected during early source association, must stay solid.
  for(const offset of [792,801])assert.equal(isDetailedNorthTriangle(school.walls,offset),false);
  assert.ok(m.rise>.10&&m.rise<.20);
  assert.ok(Math.abs(m.base+3*m.rise-m.floor)<1e-8);
});

test("only the descending ramp is excavated and both lanes join their approach",()=>{
  const m=northSideAccessLayout(data),planes=sideRampClippingPlanes(data);
  const clipped=(u:number,out:number)=>planes.every(p=>p.distanceToPoint(m.world(u,out))<0);
  assert.equal(m.panel.source.sourceWallIndex,22);
  assert.ok(m.panel.normal.z<-.99,"ramps must run north-south into the north end of the Aula");
  assert.equal(clipped(-2.95,4),true);
  assert.equal(clipped(-.9,4),false);
  assert.equal(clipped(-6.2,4),false);
  assert.equal(clipped(-2.95,14),false);
  assert.ok(Math.abs(m.start-m.lowFloor-SIDE_RAMPS.drop)<1e-8);
  assert.ok(Math.abs(m.start-m.highFloor)<.25);
  assert.ok(Math.abs(m.height(true,SIDE_RAMPS.length)-m.height(false,SIDE_RAMPS.length))<1e-8);
  assert.equal(m.height(true,0),m.height(true,SIDE_RAMPS.landing));
  let previous=m.height(true,0);
  for(let out=0;out<=SIDE_RAMPS.length;out+=.1){const y=m.height(true,out);assert.ok(y>=previous-1e-8);previous=y;}
  assert.equal(m.basement.openings.length,0,"no door at the end of the ramp");
  assert.ok(m.sideBasement.normal.x<-.99,"lower doorway is in the left school wall, facing west");
  assert.ok(m.sideBasement.openings[0].y+m.sideBasement.openings[0].height/2<m.panel.bounds.bottom);
  assert.ok(m.boxes.every(b=>b.scale.every(s=>Number.isFinite(s)&&s>0)));
  assert.ok(m.rails.every(r=>new Vector3(...r.a).distanceTo(new Vector3(...r.b))>0));
});

test("the marked eastern connector bay is a flush two-leaf door with clear joinery",()=>{
  const p=eastPanels(data).find(p=>p.source.sourceWallIndex===106)!,e=eastConnectorEntrance(p,data);
  const doors=p.openings.filter(o=>Math.abs(o.x-e.center)<.01&&o.y<p.bounds.bottom+3);
  assert.equal(doors.length,1);assert.equal(doors[0].panes,2);
  assert.equal(doors[0].layout,undefined);assert.equal(doors[0].sill,false);
  assert.equal(doors[0].omitBottomFrame,true);
  const threshold=p.origin.clone().addScaledVector(p.tangent,e.center).addScaledVector(p.normal,-e.recess);
  assert.ok(Math.abs(e.floor-terrainSurfaceHeight(data,threshold.x,threshold.z)-.003)<1e-8);
  assert.ok(p.openings.filter(o=>o.layout==="four-over-two").length===5);
});

test("opposing courtyard corridor faces have flush double leaves and fixed sidelights",()=>{
  const panels=courtyardPanels(data.schoolCourtyardFacades,data),entries=panels.filter(p=>courtyardEntrance(p,data));
  assert.equal(entries.length,8);
  for(const p of entries){
    const e=courtyardEntrance(p,data)!,o=p.openings.find(o=>Math.abs(o.x-e.center)<.01&&o.omitBottomFrame)!;
    assert.ok(o&&o.sill===false);assert.equal(o.panes,4);assert.deepEqual(o.paneFractions,[.28,.22,.22,.28]);
    assert.equal(o.layout,"entrance-three-over-four");
    const pt=p.origin.clone().addScaledVector(p.tangent,e.center).addScaledVector(p.normal,-e.recess);
    assert.ok(Math.abs(e.floor-terrainSurfaceHeight(data,pt.x,pt.z)-.003)<1e-8);
    for(const [a,b] of facadeBaseSegments(p))assert.ok(b<=e.center-e.width/2+1e-8||a>=e.center+e.width/2-1e-8,"foundation crosses doorway");
  }
  for(const court of ["north-west","north-east","south-west","south-east"]){
    const faces=entries.filter(p=>p.source.courtyard===court);assert.equal(faces.length,2);
    assert.ok(faces[0].normal.dot(faces[1].normal)<-.99);
  }
});

test("courtyard stair ends have eight large lights and their top row follows the source rake",()=>{
  const stairs=courtyardPanels(data.schoolCourtyardFacades,data).filter(p=>p.source.profile==="stair-end");
  assert.equal(stairs.length,4);
  for(const p of stairs){
    assert.equal(p.openings.length,4);assert.equal(p.openings.reduce((n,o)=>n+o.panes,0),8);
    assert.ok(p.openings.every(o=>o.width>2.65));
    const top=p.openings[3];assert.ok(top.outline);assert.ok(Math.abs(top.outline[2][1]-top.outline[3][1])>1.3);
    for(const [x,y] of top.outline)assert.ok(insideCourtyardPolygon(x,y,p.polygon));
  }
});
