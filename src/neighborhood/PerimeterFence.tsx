import { populateInstances } from "./sceneGeometry";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  InstancedMesh,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { terrainSurfaceHeight } from "./neighborhoodData";
import {
  perimeterFenceLayout,
  type FenceInstance,
} from "./perimeterFenceLayout";

const Instances = ({
  items,
  geometry,
  color,
}: {
  items: FenceInstance[];
  geometry: BufferGeometry;
  color: string;
}) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstances(ref.current, items, (o, v) => {
      o.position.set(...v.position);
      o.scale.set(...v.scale);
      o.quaternion.set(...v.quaternion);
      return undefined;
    });
  }, [items]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, items.length]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} metalness={0.58} roughness={0.62} />
    </instancedMesh>
  );
};
const toothGeometry = () => {
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0, 0.5, -0.5, -0.5, -0.5, 0.5, 0.5,
        -0.5, 0.5, 0, 0.5, 0.5,
      ],
      3,
    ),
  );
  g.setIndex([
    0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5,
  ]);
  g.computeVertexNormals();
  return g;
};
export const PerimeterFence = ({ data }: { data: NeighborhoodData }) => {
  const m = useMemo(() => perimeterFenceLayout(data), [data]);
  const gate = m.routes.find((r) => r.id === "school south car gate")!.points;
  const cx = (gate[0][0] + gate[1][0]) / 2,
    cz = (gate[0][1] + gate[1][1]) / 2;
  const g = useMemo(
    () => ({
      box: new BoxGeometry(1, 1, 1),
      bar: new CylinderGeometry(0.5, 0.5, 1, 6),
      tooth: toothGeometry(),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(g).forEach((v) => v.dispose());
    },
    [g],
  );
  return (
    <group name="Two spiked perimeter enclosures, fifteen bars per bay, open north forecourt">
      <Instances items={m.posts} geometry={g.box} color="#78827f" />
      <Instances items={m.rails} geometry={g.box} color="#75817e" />
      <Instances items={m.bars} geometry={g.bar} color="#89938f" />
      <Instances items={m.spikes} geometry={g.tooth} color="#7b8581" />
      <group
        name="South drive-through double gate, closed; planting-free approach"
        position={[cx, terrainSurfaceHeight(data, cx, cz), cz]}
        rotation={[
          0,
          -Math.atan2(gate[1][1] - gate[0][1], gate[1][0] - gate[0][0]),
          0,
        ]}
      >
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.04, 0.93, 0]} castShadow>
              <boxGeometry args={[0.045, 1.68, 0.055]} />
              <meshStandardMaterial
                color="#7b8581"
                metalness={0.6}
                roughness={0.6}
              />
            </mesh>
            <mesh position={[side, 1.0, 0]} castShadow>
              <boxGeometry args={[1.91, 0.045, 0.04]} />
              <meshStandardMaterial
                color="#7b8581"
                metalness={0.6}
                roughness={0.6}
              />
            </mesh>
            <mesh position={[side * 0.14, 1.03, 0.06]} castShadow>
              <boxGeometry args={[0.065, 0.16, 0.04]} />
              <meshStandardMaterial
                color="#464e4b"
                metalness={0.5}
                roughness={0.65}
              />
            </mesh>
            {[0.3, 1.4].map((y) => (
              <mesh key={y} position={[side * 1.95, y, 0.04]}>
                <cylinderGeometry args={[0.035, 0.035, 0.15, 8]} />
                <meshStandardMaterial
                  color="#59645e"
                  metalness={0.6}
                  roughness={0.65}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};
