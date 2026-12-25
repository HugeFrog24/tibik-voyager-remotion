import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from "three";
import {katharinenLayout,katharinenContextWalls,KATHARINEN_BUILDING_ID} from "../src/neighborhood/katharinenLayout.ts";
import {terrainSurfaceHeight,type NeighborhoodData} from "../src/neighborhood/neighborhoodData.ts";
import {pointInGroundPolygon} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {groundSurfaceGeometry} from "../src/neighborhood/groundSurfaceGeometry.ts";

const data:NeighborhoodData=JSON.parse(readFileSync("public/neighborhood/halle-oebisfelder/scene.json","utf8"));
const model=katharinenLayout(data);

test("Katharinen first section has sixteen pairs, ten rows, alternating cages and exactly three southern service doors",()=>{
  assert.equal(model.centers.length,16);
  assert.equal(model.apertures.filter(o=>o.kind==="window").length,314);
  assert.equal(model.apertures.filter(o=>o.kind==="door").length,3);
  assert.equal(model.apertures.filter(o=>o.kind==="vent").length,29);
  assert.equal(model.guards.length,157);
  for(const g of model.guards)assert.ok(Math.abs(g.x-model.centers[g.bay]-(g.row%2===0?.65:-.65))<1e-8);
  for(const o of model.apertures){
    assert.ok(o.x-o.width/2>model.panel.bounds.left&&o.x+o.width/2<model.panel.bounds.right);
    assert.ok((o.kind==="door"||o.y-o.height/2>=model.panel.bounds.bottom)&&o.y+o.height/2<model.panel.bounds.top);
  }
  for(let i=0;i<model.apertures.length;i++)for(const b of model.apertures.slice(i+1)){
    const a=model.apertures[i];
    assert.ok(Math.abs(a.x-b.x)>=(a.width+b.width)/2||Math.abs(a.y-b.y)>=(a.height+b.height)/2,"apertures overlap");
  }
});

test("every east facade opening is a real hole through the full wall thickness",()=>{
  const geometry=model.wall(),plinth=model.plinth(),material=new MeshBasicMaterial({side:DoubleSide});
  try{
    const wall=new Mesh(geometry,material),base=new Mesh(plinth,material);
    wall.updateMatrixWorld();base.updateMatrixWorld();
    for(const o of model.apertures){
      const ray=new Raycaster(new Vector3(o.x,o.y,1),new Vector3(0,0,-1),0,1.5);
      assert.equal(ray.intersectObject(wall).length,0,"source/replacement infill blocks an opening");
      assert.equal(ray.intersectObject(base).length,0,"plinth bridges a door or vent");
    }
  }finally{geometry.dispose();plinth.dispose();material.dispose();}
});

test("combined Katharinen/south-screen masks use original offsets and preserve deferred houses, roof and source arrays",()=>{
  const before=JSON.stringify(data),removed=new Set([0,9,72,81]);
  for(const building of data.buildings){
    const actual=katharinenContextWalls(building,data);
    if(building.id!==KATHARINEN_BUILDING_ID){assert.equal(actual,building.walls);continue;}
    assert.deepEqual(actual,building.walls.filter((_,i)=>!removed.has(Math.floor(i/9)*9)));
    assert.equal(building.walls.length-actual.length,36);
  }
  assert.equal(JSON.stringify(data),before);
});

test("apron and covers meet the original terrain and remain outside the registered facade",()=>{
  for(const cover of model.covers){
    assert.ok(pointInGroundPolygon(cover.position[0],cover.position[2],model.apron));
    assert.ok(Math.abs(cover.position[1]-terrainSurfaceHeight(data,cover.position[0],cover.position[2])-.006)<1e-9);
    assert.ok(cover.normal.every(Number.isFinite));
  }
  assert.ok(model.skip.u-1.7>model.centers[2]+1.5,"skip blocks a service door");
  assert.ok(model.skip.out-model.skip.width/2>1,"skip intersects the source building");
  const geometry=groundSurfaceGeometry(data,[{polygon:model.apron,color:"#a1a39a",pitch:[.2,.1],gap:.005}],.003);
  try{
    const a=geometry.getAttribute("position");assert.ok(a.count>1000);
    for(let i=0;i<a.count;i++)assert.ok(Math.abs(a.getY(i)-terrainSurfaceHeight(data,a.getX(i),a.getZ(i))-.003)<3e-6);
  }finally{geometry.dispose();}
});
