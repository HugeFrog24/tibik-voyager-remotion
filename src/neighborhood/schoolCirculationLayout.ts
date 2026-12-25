import type { NeighborhoodData } from "./neighborhoodData.ts";
import { southEntrances, southPanels } from "./schoolSouthLayout.ts";
import {
  pathRectangle,
  themePathStrip,
  type PathPoint,
  pathJunctionPolygon,
  SCHOOL_PATH_THEME,
} from "./schoolPathTheme.ts";
import { SOUTH_CAR_GATE } from "./schoolGateLayout.ts";
import { BENCH_GROVE } from "./benchGroveLayout.ts";
import { schoolEastYardLayout } from "./schoolEastYardLayout.ts";
import { westTrackEdgeAtZ } from "./runningTrackLayout.ts";

/** Image-interpreted frontage routes; do not alter the surveyed building or terrain. */
export const schoolCirculationLayout = (data: NeighborhoodData) => {
  const panel = southPanels(data).find(
    (p) => p.source.profile === "teaching-front",
  )!;
  const world = (u: number, out: number): PathPoint => {
    const p = panel.origin
      .clone()
      .addScaledVector(panel.tangent, u)
      .addScaledVector(panel.normal, out);
    return [p.x, p.z];
  };
  const a = world(panel.bounds.left, 1.8),
    b = world(panel.bounds.right, 1.8);
  const routes = [
    { id: "south frontage", a, b, width: 2.2 },
    {
      id: "southwest connection",
      a: [-20, 27.0] as PathPoint,
      b: a,
      width: 2.2,
    },
    { id: "southeast corner", a: b, b: [54.6, b[1]] as PathPoint, width: 2.2 },
    {
      id: "east frontage",
      a: [54.6, b[1]] as PathPoint,
      b: [54.6, -26.0] as PathPoint,
      width: 2.2,
    },
    {
      id: "south gate approach",
      a: [SOUTH_CAR_GATE.driveCenterX, SOUTH_CAR_GATE.flareNorthZ] as PathPoint,
      b: [
        SOUTH_CAR_GATE.driveCenterX,
        SOUTH_CAR_GATE.approachNorthZ,
      ] as PathPoint,
      width: SOUTH_CAR_GATE.driveWidth,
    },
  ];
  // Later user correction: move the complete vehicle route east, clear of the
  // crossing and fixed bench/sandboxes, and connect it to the yard cross-path.
  const c = SOUTH_CAR_GATE;
  const gateApron: PathPoint[] = [
    [c.driveCenterX - c.driveWidth / 2, c.flareNorthZ],
    [c.driveCenterX + c.driveWidth / 2, c.flareNorthZ],
    [c.centerX + c.width / 2, c.gateZ],
    [c.centerX - c.width / 2, c.gateZ],
  ];
  const approaches = southEntrances(panel, data).map((entry) => [
    world(entry.center - entry.width / 2 - 0.12, -entry.recess),
    world(entry.center + entry.width / 2 + 0.12, -entry.recess),
    world(entry.center + entry.width / 2 + 0.12, 2.1),
    world(entry.center - entry.width / 2 - 0.12, 2.1),
  ]);
  // Latest north-up user annotation: south return and three north-south links.
  // The center link intentionally paves the previously unpaved play-area separation.
  const playReturn: PathPoint[] = [[-15.5,38.0],[18.5,38.0],[24.6,37.5],[58,37.1]];
  const returnAt=(x:number)=>{
    const i=playReturn.findIndex((p,i)=>i<playReturn.length-1&&x>=p[0]&&x<=playReturn[i+1][0]);
    const a=playReturn[Math.max(0,i)],b=playReturn[Math.max(0,i)+1];
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
  };
  const playLinks = [
    {id:"west play link",a:[20.9,27.3] as PathPoint,b:[20.9,returnAt(20.9)] as PathPoint,width:1.4},
    {id:"walkway-hills link",a:[38.35,26.8] as PathPoint,b:[38.35,returnAt(38.35)] as PathPoint,width:1.4},
    {id:"east hills link",a:[55.95,26.0] as PathPoint,b:[55.95,returnAt(55.95)] as PathPoint,width:1.4},
  ];
  const markedPlayPaths = [
    ...playReturn.slice(0,-1).map((a,i)=>({id:"south play return "+i,a,b:playReturn[i+1],width:1.5})),
    ...playLinks,
  ].map(p=>({...p,polygon:pathRectangle(p.a,p.b,p.width)}));
  const playJunctions = playLinks.flatMap(p=>[p.a,p.b]);
  const junctions = playJunctions.map(([x,z])=>({
    polygon:pathJunctionPolygon(x-.3,x+.3,z-.3,z+.3,true,true,true,true),
    color:SCHOOL_PATH_THEME.junction,pitch:[.45,.45] as const,gap:.006,
  }));
  // Corrected yellow mark: short north-south link WEST of the south bench grove.
  // Fit its caps to the adjoining paving edges without coplanar overlap.
  const gardenX=BENCH_GROVE.westPath.centerX,gardenWidth=BENCH_GROVE.westPath.width;
  const gardenWest=gardenX-gardenWidth/2,gardenEast=gardenX+gardenWidth/2;
  const frontage=routes[0],dx=frontage.b[0]-frontage.a[0],dz=frontage.b[1]-frontage.a[1];
  const frontageSouthAt=(x:number)=>frontage.a[1]+(x-frontage.a[0])*dz/dx+frontage.width/2*Math.hypot(dx,dz)/dx;
  const gardenSouth=returnAt(gardenX)-1.5/2;
  const southGardenLink={centerX:gardenX,width:gardenWidth,polygon:[
    [gardenWest,frontageSouthAt(gardenWest)+.002],
    [gardenEast,frontageSouthAt(gardenEast)+.002],
    [gardenEast,gardenSouth-.002],[gardenWest,gardenSouth-.002],
  ] as PathPoint[]};
  const eastYard = schoolEastYardLayout(data);
  // User's Sports-view pin: cross the grass gap to the running loop, keeping
  // both caps flush with the existing routes rather than extending over them.
  const trackNorthZ = 11.2, trackSouthZ = 12.7;
  const frontageEastX = routes[3].a[0] + routes[3].width / 2;
  const trackEnd = (z: number): PathPoint => {
    const p = westTrackEdgeAtZ(z);
    return [p[0] - .002, p[1]];
  };
  const trackAccess = { northZ: trackNorthZ, southZ: trackSouthZ, polygon: [
    [frontageEastX + .002, trackNorthZ], trackEnd(trackNorthZ),
    trackEnd(trackSouthZ), [frontageEastX + .002, trackSouthZ],
  ] as PathPoint[] };
  const routePatches = routes.flatMap(r => {
    const strips = themePathStrip(pathRectangle(r.a, r.b, r.width), 0);
    if (r.id !== "east frontage") return strips;
    // Continue slabs through the yard mouth on the west and track access on the
    // east, without carrying the old brick edges across either connection.
    return strips.flatMap(p => {
      if (p.material !== "brick") return [p];
      const xs = p.polygon.map(v => v[0]), zs = p.polygon.map(v => v[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs);
      const { northZ, southZ } = x1 < r.a[0] ? eastYard.connection : trackAccess;
      const piece = (a: number, b: number): PathPoint[] => [[x0,a],[x1,a],[x1,b],[x0,b]];
      return [
        { ...p, polygon: piece(Math.min(...zs), northZ) },
        { ...strips[1], polygon: piece(northZ, southZ) },
        { ...p, polygon: piece(southZ, Math.max(...zs)) },
      ];
    });
  });
  return {
    eastYard,
    routes,
    gateApron,
    markedPlayPaths,
    playJunctions,
    junctions,
    southGardenLink,
    trackAccess,
    junctionPads:playJunctions.flatMap(([x,z])=>themePathStrip([[x-.9,z-.9],[x+.9,z-.9],[x+.9,z+.9],[x-.9,z+.9]],0)),
    patches: [
      ...routePatches,
      ...themePathStrip(gateApron, 0),
      ...approaches.flatMap((p) => themePathStrip(p, 0)),
      ...markedPlayPaths.flatMap(p=>themePathStrip(p.polygon)),
      ...themePathStrip(southGardenLink.polygon,0),
      ...eastYard.patches,
      ...themePathStrip(trackAccess.polygon, 3),
    ],
  };
};
