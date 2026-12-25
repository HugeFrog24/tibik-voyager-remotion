import { populateInstances } from "./sceneGeometry";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, Shape, ShapeGeometry } from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { groundNoise } from "./groundSurfaceGeometry";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import {
  planterPoint,
  WEST_HEDGE,
  westGardenPlanters,
  markedFlowerBedLayout,
} from "./schoolWestGardenLayout";
import { pointInGroundPolygon } from "./schoolWestGroundsLayout";

type Leaf = {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
};
const Foliage = ({ leaves, name }: { leaves: Leaf[]; name: string }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstances(ref.current, leaves, (object, leaf, i) => {
      object.position.set(...leaf.position);
      object.scale.set(...leaf.scale);
      object.rotation.set(i * 0.43, i * 1.77, i * 0.21);
      return new Color(leaf.color);
    });
  }, [leaves]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, leaves.length]}
      name={name}
      castShadow
      receiveShadow
    >
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color="white" roughness={0.96} />
    </instancedMesh>
  );
};

export const SchoolWestGarden = ({ data }: { data: NeighborhoodData }) => {
  const planters = useMemo(() => westGardenPlanters(data), [data]);
  const marked = useMemo(() => markedFlowerBedLayout(data), [data]);
  const markedSoil = useMemo(() => {
    const shape = new Shape();
    marked.soil.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    shape.closePath();
    const geometry = new ShapeGeometry(shape);
    geometry.rotateX(-Math.PI/2);
    geometry.translate(0,marked.top-.055,0);
    return geometry;
  }, [marked]);
  useEffect(()=>()=>markedSoil.dispose(),[markedSoil]);
  const model = useMemo(() => {
    const leaves: Leaf[] = [],
      flowers: Leaf[] = [],
      hedge: Leaf[] = [],
      cores: {
        position: [number, number, number];
        scale: [number, number, number];
        rotationY: number;
        color: string;
      }[] = [];
    for (const [index, bed] of planters.entries()) {
      for (let i = 0; i < Math.round(bed.length * 10); i++) {
        const x = (groundNoise(i, index) - 0.5) * (bed.length - 0.6),
          z = (groundNoise(i, index + 7) - 0.5) * (bed.width - 0.48);
        const [px, pz] = planterPoint(bed, x, z),
          height = 0.11 + groundNoise(i, index + 10) * 0.1;
        leaves.push({
          position: [px, bed.top - 0.015 + height / 2, pz],
          scale: [0.15, height, 0.12],
          color: i % 3 === 0 ? "#687344" : "#4b6039",
        });
        if (i % 4 === 0)
          flowers.push({
            position: [px, bed.top + height * 0.8, pz],
            scale: [0.045, 0.026, 0.045],
            color: i % 3 === 0 ? "#b698ab" : "#d5c6a0",
          });
      }
    }
    const soilXs=marked.soil.map(p=>p[0]),soilZs=marked.soil.map(p=>p[1]);
    for(let x=Math.min(...soilXs)+.12;x<Math.max(...soilXs)-.12;x+=.48)for(let z=Math.min(...soilZs)+.12;z<Math.max(...soilZs)-.12;z+=.48){
      if(!pointInGroundPolygon(x,z,marked.soil))continue;
      const n=groundNoise(x,z),height=.12+n*.14;
      leaves.push({position:[x,marked.top+.025,z],scale:[.19,height,.17],color:n>.5?"#687344":"#4b6039"});
      if(n>.38)flowers.push({position:[x,marked.top+.14+height*.35,z],scale:[.055,.035,.055],color:n>.73?"#c89bad":"#decda4"});
    }
    const h = WEST_HEDGE,
      dx = h.end[0] - h.start[0],
      dz = h.end[1] - h.start[1],
      length = Math.hypot(dx, dz),
      nx = -dz / length,
      nz = dx / length,
      count = Math.ceil(length / 0.28);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count,
        x = h.start[0] + t * dx,
        z = h.start[1] + t * dz,
        base = terrainSurfaceHeight(data, x, z);
      cores.push({
        position: [x, base + 0.45, z],
        scale: [h.width - 0.08, 0.88, length / count + 0.03],
        rotationY: Math.atan2(dx, dz),
        color: "#3d542f",
      });
      for (const side of [-1, 1])
        for (let row = 0; row < 4; row++) {
          const out = side * (h.width / 2 - 0.02),
            y = 0.18 + row * 0.21 + groundNoise(i, row) * 0.025;
          hedge.push({
            position: [x + nx * out, base + y, z + nz * out],
            scale: [0.12, 0.13, 0.12],
            color: (i + row) % 4 === 0 ? "#687442" : "#4c6235",
          });
        }
      for (const out of [-0.23, 0, 0.23])
        hedge.push({
          position: [x + nx * out, base + 0.91, z + nz * out],
          scale: [0.12, 0.09, 0.12],
          color: i % 3 === 0 ? "#65733d" : "#526738",
        });
    }
    return { leaves, flowers, hedge, cores };
  }, [data, planters, marked]);
  return (
    <group name="Annotated west garden brick planters and one-metre hedge">
      <FacadeBatch boxes={planters.flatMap((p) => p.backing)} />
      <FacadeBatch boxes={planters.flatMap((p) => p.bricks)} />
      <FacadeBatch boxes={planters.flatMap((p) => p.caps)} />
      <FacadeBatch boxes={marked.boxes} />
      <mesh geometry={markedSoil} receiveShadow name="User-marked raised brick flower bed soil">
        <meshStandardMaterial color="#4c4533" roughness={1}/>
      </mesh>
      {planters.map((bed) => (
        <mesh
          key={bed.id}
          name={bed.id + " soil"}
          position={[bed.center[0], bed.top - 0.07, bed.center[1]]}
          rotation={[0, bed.yaw, 0]}
          receiveShadow
        >
          <boxGeometry args={[bed.length - 0.34, 0.06, bed.width - 0.34]} />
          <meshStandardMaterial color="#4c4533" roughness={1} />
        </mesh>
      ))}
      <Foliage leaves={model.leaves} name="Low planting in the raised beds" />
      <Foliage leaves={model.flowers} name="Sparse muted flowers" />
      <FacadeBatch boxes={model.cores} />
      <Foliage
        leaves={model.hedge}
        name="Dense clipped hedge foliage, approximately one metre high"
      />
    </group>
  );
};
