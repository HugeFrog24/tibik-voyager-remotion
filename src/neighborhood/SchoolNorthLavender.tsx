import { populateInstances } from "./sceneGeometry";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
} from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { groundNoise } from "./groundSurfaceGeometry";

/** Local north-facade coordinates. Spacing and sizes are scaled photo estimates. */
const NORTH_LAVENDER_BEDS = [-16.6, -10.0, 10.3, 14.5, 30.5].map((x) => ({
  x,
  front: -8.7,
  back: 2.05,
  width: 0.78,
}));
type PlantInstance = {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  rotationY?: number;
};
const Plants = ({
  items,
  flower = false,
}: {
  items: PlantInstance[];
  flower?: boolean;
}) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstances(ref.current, items, (object, v, i) => {
      object.position.set(...v.position);
      object.scale.set(...v.scale);
      object.rotation.set(0, v.rotationY ?? i * 2.39, 0);
      return new Color(v.color);
    });
  }, [items]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow
      receiveShadow
      name={
        flower
          ? "Muted purple lavender spikes"
          : "Low gray-green lavender foliage"
      }
    >
      {flower ? (
        <capsuleGeometry args={[1, 2, 2, 5]} />
      ) : (
        <icosahedronGeometry args={[1, 1]} />
      )}
      <meshStandardMaterial color="white" roughness={1} />
    </instancedMesh>
  );
};
export const SchoolNorthLavender = ({
  ground,
}: {
  ground: (x: number, z: number) => number;
}) => {
  const model = useMemo(() => {
    const foliage: PlantInstance[] = [],
      flowers: PlantInstance[] = [],
      stems: PlantInstance[] = [],
      edging: PlantInstance[] = [];
    const positions: number[] = [];
    NORTH_LAVENDER_BEDS.forEach((bed, b) => {
      for (let z = bed.front; z < bed.back; z += 0.25) {
        const x0 = bed.x - bed.width / 2,
          x1 = bed.x + bed.width / 2,
          z1 = Math.min(bed.back, z + 0.25);
        const quad = [
          [x0, ground(x0, z) + 0.014, z],
          [x0, ground(x0, z1) + 0.014, z1],
          [x1, ground(x1, z1) + 0.014, z1],
          [x1, ground(x1, z) + 0.014, z],
        ];
        for (const i of [0, 1, 2, 0, 2, 3]) positions.push(...quad[i]);
      }
      for (
        let i = 0, z = bed.front + 0.2;
        z < bed.back - 0.12;
        z += 0.32, i++
      ) {
        const x =
            bed.x + (i % 2 ? -0.15 : 0.15) + (groundNoise(i, b) - 0.5) * 0.11,
          pz = z + (groundNoise(i, b + 9) - 0.5) * 0.12,
          y = ground(x, pz);
        for (let l = 0; l < 3; l++) {
          const a = (l / 3) * Math.PI * 2 + i * 1.6;
          foliage.push({
            position: [
              x + Math.cos(a) * 0.1,
              y + 0.12,
              pz + Math.sin(a) * 0.12,
            ],
            scale: [0.19, 0.13, 0.21],
            color: l % 2 ? "#768270" : "#6c7d68",
          });
        }
        for (let j = 0; j < 18; j++) {
          const a = (j / 18) * Math.PI * 2 + i * 1.73,
            r = 0.08 + groundNoise(i, j + b) * 0.16;
          const px = x + Math.cos(a) * r,
            pz1 = pz + Math.sin(a) * r,
            h = 0.3 + groundNoise(i + j, b + 23) * 0.24;
          stems.push({
            position: [px, y + 0.11 + (h - 0.11) / 2, pz1],
            scale: [0.004, h - 0.11, 0.004],
            color: "#7e8976",
          });
          flowers.push({
            position: [px, y + h - 0.035, pz1],
            scale: [0.013, 0.027, 0.013],
            color: ["#81709b", "#76608e", "#9b85ad", "#74608e"][
              (i + j + b) % 4
            ],
          });
        }
      }
      for (let z = bed.front + 0.1; z < bed.back; z += 0.22)
        for (const side of [-1, 1]) {
          const x = bed.x + side * (bed.width / 2 + 0.035);
          edging.push({
            position: [x, ground(x, z) + 0.025, z],
            scale: [0.09, 0.045, 0.211],
            color: "#958578",
          });
        }
    });
    const soil = new BufferGeometry();
    soil.setAttribute("position", new Float32BufferAttribute(positions, 3));
    soil.computeVertexNormals();
    return { soil, foliage, flowers, stems, edging };
  }, [ground]);
  useEffect(() => () => model.soil.dispose(), [model]);
  return (
    <group name="Photo-guided lavender strips on both sides of the north entrance">
      <mesh geometry={model.soil} receiveShadow>
        <meshStandardMaterial color="#73684c" roughness={1} />
      </mesh>
      <FacadeBatch boxes={model.edging} />
      <FacadeBatch boxes={model.stems} />
      <Plants items={model.foliage} />
      <Plants items={model.flowers} flower />
    </group>
  );
};
