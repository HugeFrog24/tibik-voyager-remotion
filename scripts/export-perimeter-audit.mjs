// Read-only snapshot of the same filtered layouts used by the scene.
import fs from 'node:fs';
import {northParkingGroundLayout} from '../src/neighborhood/northParkingLayout.ts';
import {northLandscapeLayout} from '../src/neighborhood/northLandscapeLayout.ts';
import {hundewieseLayout} from '../src/neighborhood/hundewieseLayout.ts';
import {campusCoverLayout} from '../src/neighborhood/campusCoverLayout.ts';
import {approvedTreeAdditionsLayout} from '../src/neighborhood/approvedTreeAdditionsLayout.ts';
import {sportsTreesLayout} from '../src/neighborhood/sportsTreesLayout.ts';
import {trampolineTreesLayout} from '../src/neighborhood/trampolineTreesLayout.ts';
import {katharinenLayout} from '../src/neighborhood/katharinenLayout.ts';
import {westLandscapeLayout} from '../src/neighborhood/westLandscapeLayout.ts';
import {perimeterPlantingLayout} from '../src/neighborhood/perimeterPlantingLayout.ts';
import {perimeterFenceRoutes} from '../src/neighborhood/perimeterFenceLayout.ts';
import {blocksSouthGate} from '../src/neighborhood/schoolGateLayout.ts';
import {NEST_SWING,NEST_SANDBOXES} from '../src/neighborhood/nestSwingLayout.ts';
import {westPavingZones,WEST_SAND_AREAS} from '../src/neighborhood/schoolWestGroundsLayout.ts';
import {schoolCirculationLayout} from '../src/neighborhood/schoolCirculationLayout.ts';
import {benchGroveLayout,benchGroveGroundPolygons} from '../src/neighborhood/benchGroveLayout.ts';
import {APRON_SHRUB_POLYGON,APRON_SHRUB_BED} from '../src/neighborhood/apronGardenLayout.ts';
import {runningTrackLayout} from '../src/neighborhood/runningTrackLayout.ts';
import {sportsFieldDetailsLayout} from '../src/neighborhood/sportsFieldDetailsLayout.ts';
import {RED_GRAVEL_COURT,SPORTS_TABLE_PAD,sportsLayout} from '../src/neighborhood/schoolSportsLayout.ts';
import {SCHOOL_NORTH,ENTRANCE_PAVING,NORTH_SIDE_ACCESS,NORTH_BIKE_PARKING,schoolNorthLayout} from '../src/neighborhood/schoolNorthLayout.ts';
import {westPanels,aulaTerraceLayout} from '../src/neighborhood/schoolWestLayout.ts';
import {eastPanels,gymEntranceStairsLayout} from '../src/neighborhood/schoolEastLayout.ts';
import {northAlternativeEntranceLayout} from '../src/neighborhood/northAlternativeEntranceLayout.ts';
import {northSideAccessLayout} from '../src/neighborhood/northSideAccessLayout.ts';
import {balancePlaygroundLayout,BALANCE_PLAYGROUND,balancePlaygroundPoint,balanceSurfacePolygon} from '../src/neighborhood/balancePlaygroundLayout.ts';
import {sportsCornerGardenLayout} from '../src/neighborhood/sportsCornerGardenLayout.ts';
import {reservedFanBedPolygon} from '../src/neighborhood/fanBenchLayout.ts';
import {residentialPanels,residentialTowers} from '../src/neighborhood/residentialLayout.ts';
import {awoPanels,awoEntrance,AWO_BUILDING_IDS,UTILITY_SHED_ID} from '../src/neighborhood/awoLayout.ts';
import {courtyardPanels,courtyardEntrance} from '../src/neighborhood/schoolCourtyardLayout.ts';
import {northwestTennisBenchesLayout,TABLE_TENNIS} from '../src/neighborhood/schoolPlaygroundLayout.ts';
import {playHillsGeometry,PLAY_HILLS} from '../src/neighborhood/playHillsLayout.ts';
import {WEST_PLANTERS,planterPoint,markedFlowerBedLayout} from '../src/neighborhood/schoolWestGardenLayout.ts';
const root='public/neighborhood/halle-oebisfelder/';
const data=JSON.parse(fs.readFileSync(root+'scene.json','utf8'));
const west=westLandscapeLayout(data),perim=perimeterPlantingLayout(data),surfaces=[];
const add=(id,polygon,kind='surface',precision='layout')=>surfaces.push({id,polygon,kind,precision});
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const boxPolygon=(b,transform=p=>p)=>rect(b.position[0]-b.scale[0]/2,b.position[2]-b.scale[2]/2,b.position[0]+b.scale[0]/2,b.position[2]+b.scale[2]/2).map(transform);
const localToNorth=([x,z])=>[SCHOOL_NORTH.origin[0]+Math.cos(SCHOOL_NORTH.yaw)*x+Math.sin(SCHOOL_NORTH.yaw)*z,SCHOOL_NORTH.origin[2]-Math.sin(SCHOOL_NORTH.yaw)*x+Math.cos(SCHOOL_NORTH.yaw)*z];
const toPanel=p=>([u,out])=>[p.origin.x+p.tangent.x*u+p.normal.x*out,p.origin.z+p.tangent.z*u+p.normal.z*out];
const katharinen=katharinenLayout(data);
add('Katharinen service apron and east walk',katharinen.apron);
add('Katharinen construction skip',rect(katharinen.skip.u-1.7,katharinen.skip.out-.95,katharinen.skip.u+1.7,katharinen.skip.out+.95).map(([u,out])=>katharinen.world(u,out)),'structure');
westPavingZones().forEach((p,i)=>add('west paving '+i,p.polygon));
west.grass.forEach((p,i)=>add('west lawn '+i,p,'lawn'));
schoolCirculationLayout(data).patches.forEach((p,i)=>add('circulation '+i,p.polygon));
schoolCirculationLayout(data).junctions.forEach((p,i)=>add('play path junction '+i,p.polygon));
schoolCirculationLayout(data).junctionPads.forEach((p,i)=>add('play path junction pad '+i,p.polygon));
WEST_SAND_AREAS.forEach(p=>add(p.id,p.polygon,'sand'));
NEST_SANDBOXES.forEach((p,i)=>add('swing sand '+i,p,'sand'));
WEST_PLANTERS.forEach((b,i)=>add('west planter '+i,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>planterPoint(b,x*b.length/2,z*b.width/2)),'soil'));
add('marked raised brick flower bed',markedFlowerBedLayout(data).polygon,'soil');
add('apron bed',APRON_SHRUB_POLYGON,'soil');
benchGroveGroundPolygons().forEach((p,i)=>add(i?'grove entry '+i:'bench grove',p,'soil'));
runningTrackLayout().surfaces.forEach((p,i)=>add('running loop '+i,p.polygon,'sports'));
const details=sportsFieldDetailsLayout();add('jump runway',details.runway,'sports');add('jump pit',details.pit,'sand');
details.pitBorder.forEach((p,i)=>add('pit edge '+i,p));add('trampoline',details.trampoline.footprint,'sports');
add('red gravel',RED_GRAVEL_COURT.field,'sports');add('basketball',sportsLayout(data).court,'sports');add('sports table pad',SPORTS_TABLE_PAD);
add('table-tennis to runway paving',sportsLayout(data).runwayPath);
// Paint is a separate overlay, not a replacement of the underlying ground material.
for(const [a,b] of [[-33.5,-28.3],[-26.8,-21.3]])for(const [n,s] of [[14,19],[20.5,26]])add('yard paint',rect(a,n,b,s),'paint','panel bounds');
for(const [a,n,b,s] of [[-10.4,30.2,-7.2,33.4],[-9.45,27.7,-8.15,30.2],[-7.5,30.7,-2.7,31.25],[-7.5,35.05,-2.7,35.6],[-7.5,31.25,-6.95,35.05],[-3.25,31.25,-2.7,35.05]])add('ground bells paving',rect(a,n,b,s));
for(const [a,b] of [[-14.35,-10.65],[-6.95,-3.25]])add('bell hedge bed',rect(a,31.25,b,35.05),'lawn');
const e=ENTRANCE_PAVING;
const n=NORTH_SIDE_ACCESS;
const b=NORTH_BIKE_PARKING;
const nr=(x0,z0,x1,z1,id)=>add(id,rect(x0,z0,x1,z1).map(localToNorth));
nr(-26,e.sidewalkFront-.15,30,e.sidewalkBack,'north sidewalk');
nr(n.leftX,n.frontZ,n.rightX,n.backZ,'north service paving');
nr(-4.25,e.sidewalkBack,4.25,-3.4,'north entrance path');
for(const x of b.centersX)nr(x-b.padHalfWidth,b.padFrontZ,x+b.padHalfWidth,b.padBackZ,'bike pad');
for(const x of [-16.6,-10,10.3,14.5,30.5])add('north lavender',rect(x-.39,-8.7,x+.39,2.05).map(localToNorth),'soil');
schoolNorthLayout(()=>0).walls.forEach(b=>add('north stair/slab',boxPolygon(b,localToNorth),'structure'));
const boxed=(id,m,transform)=>m.boxes.forEach(b=>add(id,boxPolygon(b,transform),'structure'));
for(const p of westPanels(data).filter(p=>p.source.profile==='aula'))boxed('aula terrace/stair',aulaTerraceLayout(p,data),toPanel(p));
for(const p of eastPanels(data).filter(p=>p.source.profile==='gym-hall'))boxed('gym entrance stair',gymEntranceStairsLayout(p,data),toPanel(p));
const alt=northAlternativeEntranceLayout(data);boxed('alternate north stairs',alt,toPanel(alt.panel));
const ramp=northSideAccessLayout(data);boxed('north ramp',ramp,toPanel(ramp.panel));
const geomPolys=(id,g)=>{const a=g.getAttribute('position'),idx=g.getIndex();for(let i=0;i<(idx?idx.count:a.count);i+=3){const p=[0,1,2].map(j=>{const k=idx?idx.getX(i+j):i+j;return[a.getX(k),a.getZ(k)];});add(id,p,'structure');}g.dispose();};
const hills=playHillsGeometry(data);for(const g of Object.values(hills))if(g?.getAttribute)geomPolys('play hill',g);
const bal=balancePlaygroundLayout(data);for(const b of [...bal.boards,...(bal.base?.length?bal.base:[])])if(b.position)add('balance board',boxPolygon(b),'structure');
// Expanded audit: ground patches previously absent from the campus-only snapshot.
// These component-local polygons mirror the named component, rather than inventing
// new scene geometry. Layout-derived polygons above remain the preferred source.
add('sports corner bed',sportsCornerGardenLayout(data).soil,'soil');
add('fan bench dirt',rect(-16.2,.45,-8.45,5.99),'soil','SchoolFanBench');
add('reserved fan bed',reservedFanBedPolygon(),'soil');
add('balance woodchips',balanceSurfacePolygon(),'soil','SchoolBalancePlayground');
for(const p of [[-2.7,1.6],[2.55,-1.6]]){const [x,z]=balancePlaygroundPoint(...p);add('balance rubber',rect(x-1.4,z-1.4,x+1.4,z+1.4),'sports','SchoolBalancePlayground');}
add('west manhole paving collar',rect(-12.3,12.6,-11.3,13.6),'surface','WestYardFixtures');
add('waste enclosure paving',rect(-22.7,-37.8,-17.5,-33.35),'surface','SchoolWasteEnclosure');
for(const panel of courtyardPanels(data.schoolCourtyardFacades,data)){
  const entry=courtyardEntrance(panel,data);if(!entry)continue;
  const half=entry.width/2+.12;
  add('courtyard entry '+panel.source.sourceWallIndex,rect(entry.center-half,-entry.recess,entry.center+half,1.8).map(toPanel(panel)));
}
add('alternate north approach',rect(alt.panel.bounds.left+.1,1.48,alt.panel.bounds.right-.1,9.3).map(toPanel(alt.panel)));
add('north ramp connection',rect(-4.05,12,.05,13.4).map(p=>{const q=ramp.world(...p);return[q.x,q.z];}));
add('residential north paving',rect(50.9,65.8,172.7,67.4),'surface','ResidentialGrounds');
add('residential south paving',rect(50.9,70.7,172.7,73.12),'surface','ResidentialGrounds');
for(const tower of residentialTowers(residentialPanels(data)))add('residential entrance paving',rect(tower.apex[0]-2.2,67.4,tower.apex[0]+2.2,70.7),'surface','ResidentialGrounds');
for(const panel of awoPanels(data).filter(p=>p.source.profile==='pavilion'&&p.source.sourceWallIndex===116)){
  const c=awoEntrance(panel,data).center;
  add('AWO entrance apron',rect(c-4.8,2.4,c+18.1,7.5).map(toPanel(panel)),'surface','AwoBuilding');
}
// Every tree source uses the exact current scene filters; shrubs are separate.
const osm=data.trees.filter(t=>!blocksSouthGate(t.position[0],t.position[2],t.crownRadius)&&!NEST_SWING.removedOsmTreeIds.includes(t.id)&&!data.westGroundTrees.some(w=>Math.hypot(w.position[0]-t.position[0],w.position[2]-t.position[2])<3));
const trees=[...osm.map(t=>({...t,id:'osm-'+t.id,group:'OSM'})),...west.trees.map(t=>({...t,id:'west-'+t.id,group:'west image registration'})),...perim.trees.map(t=>({...t,id:'perimeter-'+t.id,group:'interpreted perimeter belt'})),
...benchGroveLayout(data).trees.map((t,i)=>({...t,id:'grove-tree-'+i,crownRadius:2.8,group:'user sketch grove'})),{id:'apron-tree',position:[APRON_SHRUB_BED.tree[0],0,APRON_SHRUB_BED.tree[1]],height:APRON_SHRUB_BED.treeHeight,crownRadius:2.1,group:'user apron annotation'}];
trees.push(...approvedTreeAdditionsLayout(data).map(t=>({...t,group:'approved courtyard/north additions'})));
trees.push(...sportsTreesLayout(data).map(t=>({...t,group:'approved sports-field crown additions'})));
trees.push(...trampolineTreesLayout(data).map(t=>({...t,group:'marked trampoline planting '+t.group})));
const northLandscape=northLandscapeLayout(data),hundewiese=hundewieseLayout(data);
northParkingGroundLayout().forEach(p=>add('north parking '+p.id,p.polygon,'surface','DOP20/Street View interpreted parking'));
northLandscape.lawns.forEach(p=>add('north landscape '+p.id,p.polygon,'lawn'));
add('Hundewiese meadow floor',hundewiese.boundary,'lawn');
trees.push(...northLandscape.trees.map(t=>({...t,group:'Zerbster DOP20/DOM canopy registrations'})),...hundewiese.trees.map(t=>({...t,group:'synthesized Hundewiese planting'})));
const report={northLandscape,campusCovers:campusCoverLayout(data),createdAt:new Date().toISOString(),ring:perimeterFenceRoutes(data).schoolRing,surfaces,trees,
 customRoofBuildingIds:['DEST_DESTLIKA0000SG35',...AWO_BUILDING_IDS,UTILITY_SHED_ID],
 playRegistration:{woodchipBounds:BALANCE_PLAYGROUND.surfaceBounds,hillBounds:[PLAY_HILLS.boundsX[0],PLAY_HILLS.center[1]-PLAY_HILLS.size[1]/2,PLAY_HILLS.boundsX[1],PLAY_HILLS.center[1]+PLAY_HILLS.size[1]/2],walkwayCenter:BALANCE_PLAYGROUND.center},
 tennisBenches:northwestTennisBenchesLayout(data).map(b=>b.center),
 tennisTable:TABLE_TENNIS,
 southGardenLink:schoolCirculationLayout(data).southGardenLink,
 eastYard:schoolCirculationLayout(data).eastYard.polygon,
 trackAccess:schoolCirculationLayout(data).trackAccess.polygon,
 markedFlowerBed:markedFlowerBedLayout(data).polygon,
 markedPlayPaths:schoolCirculationLayout(data).markedPlayPaths,
 sourceTreeCounts:{osm:data.trees.length,west:data.westGroundTrees.length,perimeter:data.perimeterTrees.length},
 removed:{west:NEST_SWING.removedTreeIds,osm:NEST_SWING.removedOsmTreeIds},
 limitations:'Ground polygons are layout footprints, ignoring small tile joints, not a visibility/ray-traced render mask. Stairs/terrace are conservative box projections. Small fixtures/hedges may overlie an aerial-only ground pixel. Tree source filters exactly mirror current component logic; continuous belts cannot yield a verified trunk census from overhead imagery.'};
fs.writeFileSync('renders/perimeter-project-snapshot.json',JSON.stringify(report));
console.log(JSON.stringify({surfaces:surfaces.length,trees:trees.length,groups:Object.fromEntries([...new Set(trees.map(t=>t.group))].map(g=>[g,trees.filter(t=>t.group===g).length]))}));
