import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import { groundNoise } from "./groundSurfaceGeometry.ts";

export const WEST_PLANTERS = [
  {
    id: "red brick Blumenkasten",
    center: [-31.31, -9.79] as GroundPoint,
    length: 3.4,
    width: 1.3,
    height: 0.6,
    yaw: -0.55,
  },
  {
    id: "raised planting platform",
    center: [-28.45, -5.55] as GroundPoint,
    length: 2.2,
    width: 1.1,
    height: 0.4,
    yaw: -0.55,
  },
];
export const WEST_HEDGE = {
  start: [-36.1, 3.6] as GroundPoint,
  end: [-58.0, 2.65] as GroundPoint,
  height: 1.0,
  width: 0.72,
};

/** User-marked four-sided pocket beside the existing north-west brick beds.
 * Registered from the north-up aerial annotation; edges and 0.6 m height are estimates.
 */
const MARKED_FLOWER_BED = {
  // User's larger departure-view mark: span the garden pocket east-west,
  // retaining the terrace-side edge and the north/south limits.
  polygon: [[-33.0, -2.95], [-22.35, -5.0], [-22.15, .7], [-33.0, .7]] as GroundPoint[],
  height: .6,
};

export const markedFlowerBedLayout = (data: NeighborhoodData) => {
  const polygon = MARKED_FLOWER_BED.polygon,
    center = polygon.reduce<GroundPoint>((a, p) => [a[0] + p[0] / polygon.length, a[1] + p[1] / polygon.length], [0, 0]),
    base = Math.min(...polygon.map(p => terrainSurfaceHeight(data, ...p))) - .02,
    top = terrainSurfaceHeight(data, ...center) + MARKED_FLOWER_BED.height,
    soil = polygon.map<GroundPoint>(p => [center[0] + (p[0] - center[0]) * .89, center[1] + (p[1] - center[1]) * .89]),
    boxes: (FacadeBox & {rotationY:number})[] = [];
  const courses = Math.max(1, Math.round((top - base) / .085));
  for (let edge = 0; edge < polygon.length; edge++) {
    const a=polygon[edge],b=polygon[(edge+1)%polygon.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length,yaw=Math.atan2(-dz,dx);
    const add=(start:number,end:number,y:number,h:number,depth:number,offset:number,color:string)=>{
      const t=(start+end)/2/length;
      boxes.push({position:[a[0]+dx*t+nx*offset,y,a[1]+dz*t+nz*offset],scale:[end-start,h,depth],rotationY:yaw,color});
    };
    add(0,length,(base+top)/2,top-base,.17,.085,"#aaa58e");
    add(0,length,top+.025,.05,.21,.085,"#b4ab96");
    for(let row=0;row<courses;row++)for(let start=-(row%2)*.125;start<length;start+=.25){
      const lo=Math.max(0,start),hi=Math.min(length,start+.25);
      if(hi-lo<.035)continue;
      for(const offset of [.025,.145])add(lo+.004,hi-.004,base+(row+.5)*(top-base)/courses,(top-base)/courses-.01,.06,offset,(row+edge+Math.round(start*8))%3===0?"#a5684d":"#93553d");
    }
  }
  return {polygon,soil,center,base,top,boxes};
};

/** Individually seeded plants, with staggered blooms and no repeating rows. */
export const markedFlowerBedPlanting = (bed: ReturnType<typeof markedFlowerBedLayout>) => {
  type Plant = {position:[number,number,number];scale:[number,number,number];color:string};
  const leaves:Plant[]=[],flowers:Plant[]=[];
  const greens=["#4b6039","#657747","#3f5b38","#78854f","#596d48"];
  const colors=["#d7b85b","#c47d9d","#9475b4","#e4d8bd","#ae636e","#a6c1d0","#c58b56"];
  const minX=Math.min(...bed.soil.map(p=>p[0])),maxX=Math.max(...bed.soil.map(p=>p[0]));
  const minZ=Math.min(...bed.soil.map(p=>p[1])),maxZ=Math.max(...bed.soil.map(p=>p[1]));
  const inside=(x:number,z:number,radius:number)=>bed.soil.every((a,i)=>{
    const b=bed.soil[(i+1)%bed.soil.length],dx=b[0]-a[0],dz=b[1]-a[1];
    return dx*(z-a[1])-dz*(x-a[0])>radius*Math.hypot(dx,dz);
  });
  for(let ix=0,x=minX+.22;x<maxX-.18;ix++,x+=.47)
    for(let iz=0,z=minZ+.22;z<maxZ-.18;iz++,z+=.47){
      const random=(salt:number)=>groundNoise(ix*4.79+salt*13.17,iz*9.53-salt*7.31);
      const px=x+(random(1)-.5)*.32,pz=z+(random(2)-.5)*.32;
      if(!inside(px,pz,.24))continue;
      const height=.10+random(3)*.28,spread=.14+random(4)*.11;
      leaves.push({position:[px,bed.top+.025+height*.4,pz],scale:[spread,height,spread*(.7+random(5)*.5)],color:greens[Math.floor(random(6)*greens.length)]});
      if(random(7)<.18)continue;
      const headY=bed.top+.11+height*(.8+random(8)*.5),size=.045+random(9)*.055;
      const color=colors[Math.floor(random(10)*colors.length)],petals=2+Math.floor(random(11)*3);
      leaves.push({position:[px,bed.top+.06+(headY-bed.top)*.45,pz],scale:[.014,(headY-bed.top)*.5,.014],color:"#4e683e"});
      for(let i=0;i<petals;i++){
        const angle=i*Math.PI*2/petals+random(12)*6.28,rad=size*.55;
        flowers.push({position:[px+Math.cos(angle)*rad,headY+(random(13+i)-.5)*.025,pz+Math.sin(angle)*rad],scale:[size,.024+random(17+i)*.035,size*(.75+random(23+i)*.5)],color});
      }
    }
  return {leaves,flowers};
};

export const planterPoint = (
  planter: (typeof WEST_PLANTERS)[number],
  x: number,
  z: number,
): GroundPoint => {
  const c = Math.cos(planter.yaw),
    s = Math.sin(planter.yaw);
  return [planter.center[0] + x * c + z * s, planter.center[1] - x * s + z * c];
};

export const westGardenPlanters = (data: NeighborhoodData) =>
  WEST_PLANTERS.map((planter, index) => {
    const corners = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([x, z]) =>
      planterPoint(planter, (x * planter.length) / 2, (z * planter.width) / 2),
    );
    const base =
      Math.min(...corners.map(([x, z]) => terrainSurfaceHeight(data, x, z))) -
      0.02;
    const top = terrainSurfaceHeight(data, ...planter.center) + planter.height;
    const bricks: (FacadeBox & { rotationY: number })[] = [],
      backing: (FacadeBox & { rotationY: number })[] = [],
      caps: (FacadeBox & { rotationY: number })[] = [];
    const add = (
      list: typeof bricks,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
    ) => {
      const [px, pz] = planterPoint(planter, x, z);
      list.push({
        position: [px, y, pz],
        scale: [w, h, d],
        rotationY: planter.yaw,
        color,
      });
    };
    const courses = Math.round(planter.height / 0.085),
      courseHeight = (top - base) / courses,
      thickness = 0.17;
    for (const sign of [-1, 1]) {
      add(
        backing,
        0,
        (base + top) / 2,
        sign * (planter.width / 2 - thickness / 2),
        planter.length,
        top - base,
        thickness,
        "#aaa58e",
      );
      add(
        backing,
        sign * (planter.length / 2 - thickness / 2),
        (base + top) / 2,
        0,
        thickness,
        top - base,
        planter.width - 2 * thickness,
        "#aaa58e",
      );
      add(
        caps,
        0,
        top + 0.025,
        sign * (planter.width / 2 - thickness / 2),
        planter.length + 0.04,
        0.05,
        thickness + 0.04,
        "#b4ab96",
      );
      add(
        caps,
        sign * (planter.length / 2 - thickness / 2),
        top + 0.025,
        0,
        thickness + 0.04,
        0.05,
        planter.width - 2 * thickness,
        "#b4ab96",
      );
    }
    for (let row = 0; row < courses; row++) {
      const y = base + (row + 0.5) * courseHeight,
        shift = row % 2 ? 0.125 : 0;
      for (
        let start = -planter.length / 2 - shift;
        start < planter.length / 2;
        start += 0.25
      ) {
        const a = Math.max(start, -planter.length / 2),
          b = Math.min(start + 0.25, planter.length / 2);
        if (b - a < 0.035) continue;
        for (const sign of [-1, 1])
          add(
            bricks,
            (a + b) / 2,
            y,
            sign * (planter.width / 2 - 0.025),
            b - a - 0.008,
            courseHeight - 0.01,
            0.06,
            (row + Math.round(start * 8) + index) % 3 === 0
              ? "#a5684d"
              : "#93553d",
          );
      }
      const endCount = Math.max(
        1,
        Math.round((planter.width - 2 * thickness) / 0.25),
      );
      for (let i = 0; i < endCount; i++) {
        const start =
          -planter.width / 2 +
          thickness +
          (i * (planter.width - 2 * thickness)) / endCount;
        const end =
          -planter.width / 2 +
          thickness +
          ((i + 1) * (planter.width - 2 * thickness)) / endCount;
        for (const sign of [-1, 1])
          add(
            bricks,
            sign * (planter.length / 2 - 0.025),
            y,
            (start + end) / 2,
            0.06,
            courseHeight - 0.01,
            end - start - 0.008,
            "#995d42",
          );
      }
    }
    return { ...planter, base, top, corners, bricks, backing, caps };
  });
