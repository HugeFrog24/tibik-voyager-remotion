import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { ZERBSTER_SCREEN as C, zerbsterContextWallPositions, zerbsterLayout, zerbsterScreenGeometry, zerbsterScreenHoles, zerbsterSurroundGeometry } from "../src/neighborhood/zerbsterLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data=JSON.parse(readFileSync('public/neighborhood/halle-oebisfelder/scene.json','utf8')) as NeighborhoodData;
const m=zerbsterLayout(data)!;
test('only the registered south gable is replaced, and the ten by five grid fits its source outline',()=>{
  assert.equal(m.panel.source.sourceWallIndex,4);assert.ok(m.panel.normal.z>.99);
  assert.equal(m.cells.length,50);
  assert.equal(new Set(m.cells.map(c=>c.level)).size,10);assert.equal(new Set(m.cells.map(c=>c.column)).size,5);
  for(const cell of m.cells){
    assert.ok(cell.x-m.width/2>m.panel.bounds.left&&cell.x+m.width/2<m.panel.bounds.right);
    assert.ok(cell.y-m.height/2>m.panel.bounds.bottom&&cell.y+m.height/2<m.panel.bounds.top);
  }
  for(const b of data.buildings){
    const retained=zerbsterContextWallPositions(b,data);
    if(b.id===C.buildingId){
      assert.equal(b.walls.length-retained.length,18);
      const offsets=new Set(m.panel.source.sourceTriangleOffsets);
      assert.deepEqual(retained,b.walls.filter((_,i)=>!offsets.has(Math.floor(i/9)*9)));
    }else assert.strictEqual(retained,b.walls);
  }
});

test('all eleven cutouts remain actual clear apertures through panel depth and source-wall surround',()=>{
  const screen=zerbsterScreenGeometry(m.width,m.height),wall=zerbsterSurroundGeometry(m),material=new MeshBasicMaterial({side:DoubleSide});
  const mesh=new Mesh(screen,material),surround=new Mesh(wall,material);mesh.updateMatrixWorld();surround.updateMatrixWorld();
  const ray=new Raycaster(),holes=zerbsterScreenHoles(m.width,m.height);
  assert.equal(holes.length,11);
  for(const hole of holes){
    const x=hole.reduce((s,p)=>s+p[0],0)/hole.length,y=hole.reduce((s,p)=>s+p[1],0)/hole.length;
    ray.set(new Vector3(x,y,1),new Vector3(0,0,-1));assert.equal(ray.intersectObject(mesh).length,0);
    for(const cell of m.cells){
      ray.set(new Vector3(x+cell.x,y+cell.y,1),new Vector3(0,0,-1));assert.equal(ray.intersectObject(surround).length,0);
    }
  }
  ray.set(new Vector3(-m.width*.48,0,1),new Vector3(0,0,-1));assert.ok(ray.intersectObject(mesh).length>0);
  screen.dispose();wall.dispose();material.dispose();
});
