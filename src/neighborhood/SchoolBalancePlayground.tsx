import { useEffect, useMemo } from "react";
import { Quaternion, Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  BALANCE_PLAYGROUND,
  balancePlaygroundLayout,
  balancePlaygroundPoint,
  type BalanceBeam,
} from "./balancePlaygroundLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";

const TimberBeam = ({ a, b, width, color }: BalanceBeam) => {
  const p = new Vector3(...a),
    q = new Vector3(...b),
    delta = q.clone().sub(p);
  const rotation = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    delta.clone().normalize(),
  );
  return (
    <mesh
      position={p.add(q).multiplyScalar(0.5)}
      quaternion={rotation}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[width, delta.length(), width]} />
      <meshStandardMaterial color={color} roughness={0.91} />
    </mesh>
  );
};
export const SchoolBalancePlayground = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const model = useMemo(() => balancePlaygroundLayout(data), [data]);
  const surfaces = useMemo(() => {
    const c = BALANCE_PLAYGROUND,
      [x, z] = c.center;
    const rect = (
      cx: number,
      cz: number,
      w: number,
      d: number,
    ): [number, number][] => [
      [cx - w / 2, cz - d / 2],
      [cx + w / 2, cz - d / 2],
      [cx + w / 2, cz + d / 2],
      [cx - w / 2, cz + d / 2],
    ];
    return {
      chips: groundSurfaceGeometry(
        data,
        [
          {
            polygon: rect(x, z, ...c.surface),
            color: "#9b8b6a",
            pitch: [0.24, 0.24],
            gap: 0,
          },
        ],
        0.006,
        0.006,
      ),
      rubber: groundSurfaceGeometry(
        data,
        [
          {
            polygon: rect(...balancePlaygroundPoint(-2.7, 1.6), 2.8, 2.8),
            color: c.rubber,
            pitch: [0.7, 0.7],
            gap: 0.005,
          },
          {
            polygon: rect(...balancePlaygroundPoint(2.55, -1.6), 2.8, 2.8),
            color: c.rubber,
            pitch: [0.7, 0.7],
            gap: 0.005,
          },
        ],
        0.015,
      ),
    };
  }, [data]);
  useEffect(
    () => () => {
      surfaces.chips.dispose();
      surfaces.rubber.dispose();
    },
    [surfaces],
  );
  return (
    <group name="Sketch-guided southern timber balance playground">
      <mesh geometry={surfaces.chips} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={surfaces.rubber} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.98} />
      </mesh>
      <FacadeBatch boxes={model.boards} />
      {model.beams.map((b, i) => (
        <TimberBeam key={i} {...b} />
      ))}
    </group>
  );
};
