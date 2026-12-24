export type PathPoint = [number, number];
export const SCHOOL_PATH_THEME = {
  center: "#b8b2a7", edge: "#8f766c", junction: "#dedbd0", field: "#8a867e",
  columns: 4, tileLength: .45, border: .20,
} as const;
export type ThemedPathPatch = {
  polygon: PathPoint[]; material: "slab" | "brick"; color: string;
  pitch: readonly [number, number]; gap: number; gridYaw: number; gridOrigin: PathPoint;
};
const mix = (a: PathPoint, b: PathPoint, t: number): PathPoint => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

/** Preserve each quadrilateral's footprint, with exactly four aligned center columns. */
export const themePathStrip = (polygon: PathPoint[], acrossEdge?: number): ThemedPathPatch[] => {
  const lengths=polygon.map((p,i)=>Math.hypot(p[0]-polygon[(i+1)%4][0],p[1]-polygon[(i+1)%4][1]));
  const edge=acrossEdge ?? lengths.indexOf(Math.min(...lengths));
  const q=Array.from({length:4},(_,i)=>polygon[(i+edge)%4]);
  const width=lengths[edge], border=Math.min(SCHOOL_PATH_THEME.border,width*.12), b=border/width;
  const yaw=Math.atan2(-(q[1][1]-q[0][1]),q[1][0]-q[0][0]);
  const piece=(a:number,z:number,center:boolean):ThemedPathPatch=>({
    polygon:[mix(q[0],q[1],a),mix(q[0],q[1],z),mix(q[3],q[2],z),mix(q[3],q[2],a)],
    material:center?"slab":"brick", color:center?SCHOOL_PATH_THEME.center:SCHOOL_PATH_THEME.edge,
    pitch:center?[(width-2*border)/4,SCHOOL_PATH_THEME.tileLength]:[border,.20],
    gap:center?.006:.004,gridYaw:yaw,gridOrigin:mix(q[0],q[1],a),
  });
  return [piece(0,b,false),piece(b,1-b,true),piece(1-b,1,false)];
};

export const pathRectangle = (a:PathPoint,b:PathPoint,width:number):PathPoint[]=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length*width/2,nz=dx/length*width/2;
  return [[a[0]+nx,a[1]+nz],[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz]];
};

/** White plus/T shape; arms end inside the existing adjoining paths. */
export const pathJunctionPolygon=(x0:number,x1:number,z0:number,z1:number,north:boolean,south:boolean,west:boolean,east:boolean):PathPoint[]=>{
  const n=north?.45:0,s=south?.45:0,w=west?.45:0,e=east?.45:0;
  return [[x0-w,z0],[x0,z0],[x0,z0-n],[x1,z0-n],[x1,z0],[x1+e,z0],[x1+e,z1],[x1,z1],[x1,z1+s],[x0,z1+s],[x0,z1],[x0-w,z1]]
    .filter((p,i,a)=>i===0||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]) as PathPoint[];
};
