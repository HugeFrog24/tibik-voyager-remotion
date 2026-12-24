import type { NeighborhoodData } from "./neighborhoodData.ts";
import { terrainSurfaceHeight } from "./neighborhoodData.ts";
import { westPavingZones, pointInGroundPolygon, WEST_SAND_AREAS } from "./schoolWestGroundsLayout.ts";
import { schoolCirculationLayout } from "./schoolCirculationLayout.ts";
import { blocksSouthGate } from "./schoolGateLayout.ts";
import { perimeterFenceRoutes } from "./perimeterFenceLayout.ts";
import { NEST_SANDBOXES } from "./nestSwingLayout.ts";
import { blocksRunningTrack } from "./runningTrackLayout.ts";
import { blocksSportsFieldDetails } from "./sportsFieldDetailsLayout.ts";
import { blocksSportsGoal } from "./sportsGoalsLayout.ts";

export const perimeterPlantingLayout=(data:NeighborhoodData)=>{
  const surfaces=[...westPavingZones().map(p=>p.polygon),...schoolCirculationLayout(data).patches.map(p=>p.polygon),...WEST_SAND_AREAS.map(p=>p.polygon),...NEST_SANDBOXES];
  const clear=(x:number,z:number,r:number)=>{
    if(blocksSouthGate(x,z,r))return false;
    if(data.buildings.some(b=>x>b.bounds[0]-r&&x<b.bounds[2]+r&&z>b.bounds[1]-r&&z<b.bounds[3]+r))return false;
    return surfaces.every(p=>!pointInGroundPolygon(x,z,p) && p.every((a,i)=>{
      const b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
      const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;
      return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)>r;
    }));
  };
  const trees=data.perimeterTrees.filter(t=>clear(t.position[0],t.position[2],.55)&&!blocksSouthGate(t.position[0],t.position[2],t.crownRadius*1.1)
    && ![...data.trees,...data.westGroundTrees].some(old=>Math.hypot(old.position[0]-t.position[0],old.position[2]-t.position[2])<3.0));
  const shrubs:{position:[number,number,number];radius:number;height:number}[]=[];
  const routes=perimeterFenceRoutes(data).routes.filter(r=>r.id==="school southeast"||r.id==="school southwest"||r.id.startsWith("shared"));
  for(const route of routes)for(let edge=1;edge<route.points.length;edge++){
    const a=route.points[edge-1],b=route.points[edge],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),count=Math.ceil(length/1.45);
    for(let i=0;i<count;i++)for(const inset of [1.0,2.4]){
      const t=(i+.5)/count,x=a[0]+dx*t-dz/length*inset,z=a[1]+dz*t+dx/length*inset;
      const n=(Math.sin(x*17.3+z*9.7)+1)/2,r=.7+n*.3;
      if(clear(x,z,r*1.2+.1)&&!blocksRunningTrack(x,z,r*1.2+.1)&&!blocksSportsFieldDetails(x,z,r*1.2+.1)&&!blocksSportsGoal(x,z,r*1.2+.1))shrubs.push({position:[x,terrainSurfaceHeight(data,x,z),z],radius:r,height:1.9+n*1.6});
    }
  }
  return {trees,shrubs};
};
