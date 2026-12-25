// Recreate the numerical inputs for audit-north-parking.py from render layouts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {northParkingLayout,northParkingGroundLayout} from '../src/neighborhood/northParkingLayout.ts';
import {northLandscapeLayout} from '../src/neighborhood/northLandscapeLayout.ts';
import {terrainSurfaceHeight} from '../src/neighborhood/neighborhoodData.ts';
import {parkingVehicleGeometry} from '../src/neighborhood/parkingVehicleGeometry.ts';
import {PARKING_VEHICLE_SPECS} from '../src/neighborhood/parkingVehicleSpecs.ts';
const data=JSON.parse(readFileSync('public/neighborhood/halle-oebisfelder/scene.json','utf8'));
const cars=northParkingLayout(data),ground=northParkingGroundLayout(),land=northLandscapeLayout(data);
const contacts=cars.flatMap(c=>c.contacts.map(p=>({id:c.id,world:p.world,error:Math.abs(p.world[1]-terrainSurfaceHeight(data,p.world[0],p.world[2])-.004),suspension:p.suspension})));
const prototypes=PARKING_VEHICLE_SPECS.map(s=>{
 const g=parkingVehicleGeometry(s);
 const meshes=[...Object.values(g.body),...Object.values(g.wheel)];
 const triangles=meshes.reduce((n,g)=>n+(g.index?.count??g.getAttribute('position').count)/3,0);
 meshes.forEach(g=>g.dispose());
 return{...s,triangles,windowApertures:g.windows.length};
});
mkdirSync('outputs/north-parking-review',{recursive:true});
writeFileSync('outputs/north-parking-review/layout.json',JSON.stringify({cars,ground,trees:land.trees,prototypes,contacts}));
console.log(JSON.stringify({vehicles:cars.length,prototypes:prototypes.length,contacts:contacts.length,maxContactError:Math.max(...contacts.map(c=>c.error)),maxSuspension:Math.max(...contacts.map(c=>Math.abs(c.suspension)))}));
