import type { NeighborhoodBuilding, NeighborhoodData } from "./neighborhoodData.ts";
import { terrainSurfaceHeight } from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import { facadeWallGeometry } from "./facadeGeometry.ts";
import type { GroundPoint } from "./sceneTypes.ts";

export const KATHARINEN_BUILDING_ID = "DEST_DESTLIKA0000SG2W";
type Opening = { x:number; y:number; width:number; height:number; kind:"window"|"door"|"vent"; bay:number; row:number; side:number };
// Visible lower flowers transcribed from July 2022 frontage views. Blurred,
// tree-hidden and distant upper pots use conservative sparse estimates.
const flowersByRow = [
  [5,6,8,9,11,14,15], [0,1,2,5,7,9,12,15], [0,2,3,6,7,9,10,11,12,14],
  [0,1,2,3,4,5,9,12,13,15], [0,2,3,5,6,8,10,12,14],
  [0,1,3,4,7,9,12,15], [1,3,7,9,12], [2,5,9,14], [3,7,12], [1,6,10,14],
];

export const katharinenLayout = (data: NeighborhoodData) => {
  const building = data.buildings.find(b => b.id === KATHARINEN_BUILDING_ID)!;
  // Only the original east wall's first two triangles. Northward SG2R and the
  // existing perforated south gable have independent registrations.
  const w = building.walls;
  const panel = facadePanel({ sourceWallIndex:0, sourceTriangleOffsets:[0,9],
    points: [w.slice(0,3),w.slice(3,6),w.slice(6,9),w.slice(12,15)] as [number,number,number][],
  });
  const {left,right,bottom,top} = panel.bounds;
  const pitch = (right-left-1.8)/16;
  const levelPitch = (top-bottom-3.3)/9;
  const world = (u:number,out:number):GroundPoint => [
    panel.origin.x+panel.tangent.x*u+panel.normal.x*out,
    panel.origin.z+panel.tangent.z*u+panel.normal.z*out,
  ];
  const apertures:Opening[] = [], guards:{x:number;sill:number;bay:number;row:number;flowers:boolean}[]=[];
  const add = (kind:Opening['kind'],x:number,y:number,width:number,height:number,bay:number,row=0,side=0) => apertures.push({kind,x,y,width,height,bay,row,side});
  const centers = Array.from({length:16},(_,bay)=>left+.9+(bay+.5)*pitch);
  for (const [bay,center] of centers.entries()) {
    if (bay<3) {
      const floor=terrainSurfaceHeight(data,...world(center,.05))+.003;
      add("door",center,floor+1.17,1.08,2.34,bay);
      add("vent",center,floor+2.78,1.75,.38,bay);
    } else for (const side of [-1,1]) add("vent",center+side*.5,bottom+.37,.34,.2,bay,0,side);
    for (let row=0;row<10;row++) {
      if (!row && bay<3) continue;
      const y=bottom+2.15+row*levelPitch;
      for (const side of [-1,1]) add("window",center+side*.65,y,1.08,1.48,bay,row,side);
      guards.push({ x:center+(row%2===0?.65:-.65),sill:y-.74,bay,row,flowers:flowersByRow[row].includes(bay) });
    }
  }
  const wall = () => {
    // The first flush door reaches 25 mm below the source wall datum. It must
    // notch the exterior contour; an out-of-outline Shape hole is invalid.
    const notches=apertures.filter(o=>o.kind==="door"&&o.y-o.height/2<=bottom);
    const outline:[number,number][]=[[left,bottom]];
    for(const o of notches)outline.push([o.x-o.width/2,bottom],[o.x-o.width/2,o.y+o.height/2],
      [o.x+o.width/2,o.y+o.height/2],[o.x+o.width/2,bottom]);
    outline.push([right,bottom],[right,top],[left,top]);
    return facadeWallGeometry(outline,apertures.filter(o=>!notches.includes(o)),.24);
  };
  const plinthStart=centers[2]+.54;
  const plinth = () => facadeWallGeometry([[plinthStart,bottom],[right,bottom],[right,bottom+.76],[plinthStart,bottom+.76]],
    apertures.filter(o=>o.kind==="vent"&&o.height<.3),.025);
  const apronLocal:GroundPoint[] = [[left+.002,0],[left+14,0],[left+14,4.2],[left+16,5.3],
    [right-.002,5.3],[right-.002,7.8],[left+.002,7.8]];
  const apron=apronLocal.map(([u,out])=>world(u,out));
  const covers=[[left+9.6,5.7],[left+10.4,7.0]].map(([u,out])=>{
    const [x,z]=world(u,out),e=.1;
    return { position:[x,terrainSurfaceHeight(data,x,z)+.006,z] as [number,number,number],radius:.32,collarRadius:.46,
      normal:[terrainSurfaceHeight(data,x-e,z)-terrainSurfaceHeight(data,x+e,z),2*e,
        terrainSurfaceHeight(data,x,z-e)-terrainSurfaceHeight(data,x,z+e)] as [number,number,number] };
  });
  const skip={u:left+15.2,out:2.6,length:3.4,width:1.9,height:1.5};
  const skipBase=Math.max(...[-1,1].flatMap(a=>[-1,1].map(b=>terrainSurfaceHeight(data,...world(skip.u+a*1.25,skip.out+b*.65)))))+.025;
  return {panel,pitch,levelPitch,centers,apertures,guards,world,wall,plinth,apron,covers,skip:{...skip,base:skipBase}};
};

/** Combined masks evaluated against ORIGINAL offsets, never sequentially shifted. */
export const katharinenContextWalls = (building:NeighborhoodBuilding,data:NeighborhoodData) => {
  if (building.id!==KATHARINEN_BUILDING_ID) return building.walls;
  const screen=data.zerbsterSouthFacade;
  const offsets=new Set([0,9,...(screen?.buildingId===building.id?screen.sourceTriangleOffsets:[])]);
  return building.walls.filter((_,i)=>!offsets.has(Math.floor(i/9)*9));
};
