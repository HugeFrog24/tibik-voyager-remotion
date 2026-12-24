import { boxAdder } from "./boxLayout";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, Object3D } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes.ts";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";

/** Photo-positioned roofed waste enclosure; dimensions and tree-hidden edges are estimates. */
const WASTE_ENCLOSURE = {
  center: [-20.1, -34.9] as const,
  width: 4.3,
  depth: 2.6,
  height: 2.45,
  cabinet: [-22.8, -36.3] as const,
};
type Leaf = {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
};
const Ivy = ({ leaves }: { leaves: Leaf[] }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const object = new Object3D();
    leaves.forEach((v, i) => {
      object.position.set(...v.position);
      object.scale.set(...v.scale);
      object.rotation.set(i * 0.71, i * 2.39, i * 0.27);
      object.updateMatrix();
      ref.current!.setMatrixAt(i, object.matrix);
      ref.current!.setColorAt(i, new Color(v.color));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [leaves]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, leaves.length]}
      castShadow
      receiveShadow
    >
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color="white" roughness={1} />
    </instancedMesh>
  );
};
export const SchoolWasteEnclosure = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => {
    const c = WASTE_ENCLOSURE,
      [cx, cz] = c.center,
      base = terrainSurfaceHeight(data, cx, cz) + 0.045;
    const boxes: FacadeBox[] = [],
      leaves: Leaf[] = [];
    const add = boxAdder(boxes);
    const x0 = cx - c.width / 2,
      x1 = cx + c.width / 2,
      z0 = cz - c.depth / 2,
      z1 = cz + c.depth / 2;
    for (const x of [x0, x1])
      for (const z of [z0, z1])
        add(x, base + c.height / 2, z, 0.085, c.height, 0.085, "#566c72");
    // Three sides of horizontal gray louvers, with an open strip below the roof.
    for (let i = 0; i < 20; i++) {
      const y = base + 0.12 + i * 0.102;
      add(cx, y, z1, c.width, 0.075, 0.035, "#929d9c");
      for (const x of [x0, x1]) add(x, y, cz, 0.035, 0.075, c.depth, "#879593");
      for (const sign of [-1, 1])
        add(
          cx + sign * (0.86 + (c.width / 2 - 0.86) / 2),
          y,
          z0,
          c.width / 2 - 0.86,
          0.075,
          0.04,
          "#8a9695",
        );
    }
    for (const sign of [-1, 1]) {
      const x = cx + sign * 0.435;
      add(x, base + 1.08, z0 - 0.025, 0.84, 2.08, 0.055, "#a7b3b4");
      for (const sx of [-1, 1])
        add(
          x + sx * 0.397,
          base + 1.08,
          z0 - 0.062,
          0.026,
          2.08,
          0.025,
          "#c0c9c6",
        );
      for (const y of [0.055, 2.11])
        add(x, base + y, z0 - 0.062, 0.84, 0.028, 0.025, "#c0c9c6");
      add(
        cx + sign * 0.08,
        base + 1.05,
        z0 - 0.1,
        0.025,
        0.17,
        0.035,
        "#435452",
      );
      for (const y of [0.35, 1.05, 1.8])
        add(
          cx + sign * 0.85,
          base + y,
          z0 - 0.075,
          0.045,
          0.1,
          0.045,
          "#6b7b7c",
        );
    }
    add(cx, base + c.height - 0.14, z0, c.width, 0.13, 0.11, "#4d6771");
    add(cx, base + c.height - 0.14, z1, c.width, 0.13, 0.11, "#4d6771");
    // Closed bins are partly visible through the louvers.
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * 0.86;
      add(x, base + 0.64, cz + 0.2, 0.69, 1.12, 0.69, "#404a43");
      add(
        x,
        base + 1.22,
        cz + 0.2,
        0.74,
        0.075,
        0.74,
        i === 1 ? "#466459" : "#52675b",
      );
    }
    // Ivy wraps the east side and one roof corner, keeping the paired gates legible.
    for (let i = 0; i < 290; i++) {
      const t = groundNoise(i, 31),
        y = base + 0.1 + groundNoise(i, 45) * 2.65;
      const x = x1 - 0.12 + (groundNoise(i, 47) - 0.5) * 0.8,
        z = z0 + groundNoise(i, 49) * c.depth;
      leaves.push({
        position: [x, y, z],
        scale: [0.17 + t * 0.09, 0.14 + t * 0.08, 0.18 + t * 0.07],
        color: i % 3 === 0 ? "#496640" : "#3b5d35",
      });
    }
    // Adjacent weathered distribution cabinet on a low concrete plinth.
    const [ex, ez] = c.cabinet,
      ey = terrainSurfaceHeight(data, ex, ez) + 0.035;
    add(ex, ey + 0.07, ez, 1.06, 0.14, 0.53, "#a1a398");
    add(ex, ey + 0.76, ez, 0.92, 1.3, 0.42, "#a6aca6");
    add(ex, ey + 1.43, ez, 0.99, 0.065, 0.48, "#c1c5ba");
    add(ex, ey + 0.76, ez - 0.22, 0.82, 1.18, 0.025, "#b9bdb3");
    add(ex + 0.28, ey + 0.83, ez - 0.243, 0.027, 0.11, 0.025, "#656d67");
    add(ex, ey + 0.41, ez - 0.244, 0.81, 0.45, 0.012, "#b34f3e");
    add(ex + 0.24, ey + 0.66, ez - 0.245, 0.32, 0.18, 0.012, "#b34f3e");
    for (let i = 0; i < 5; i++)
      add(
        ex - 0.23 + i * 0.11,
        ey + 1.18,
        ez - 0.242,
        0.064,
        0.012,
        0.014,
        "#7b857d",
      );
    const paving = groundSurfaceGeometry(
      data,
      [
        {
          polygon: [
            [x0 - 0.45, z0 - 1.6],
            [x1 + 0.45, z0 - 1.6],
            [x1 + 0.45, z1 + 0.25],
            [x0 - 0.45, z1 + 0.25],
          ],
          color: "#818779",
          pitch: [0.105, 0.21],
          gap: 0.005,
          stagger: true,
        },
      ],
      0.035,
    );
    return { boxes, leaves, base, paving };
  }, [data]);
  useEffect(() => () => model.paving.dispose(), [model]);
  return (
    <group name="North-side roofed waste enclosure and electrical cabinet">
      <mesh geometry={model.paving} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <FacadeBatch boxes={model.boxes} />
      <Ivy leaves={model.leaves} />
      <group
        position={[
          WASTE_ENCLOSURE.center[0],
          model.base + WASTE_ENCLOSURE.height,
          WASTE_ENCLOSURE.center[1],
        ]}
        rotation={[0.025, 0, 0]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4.55, 0.085, 2.86]} />
          <meshStandardMaterial
            color="#839298"
            roughness={0.8}
            metalness={0.3}
          />
        </mesh>
        {Array.from({ length: 24 }, (_, i) => (
          <mesh key={i} position={[(i - 11.5) * 0.19, 0.058, 0]} castShadow>
            <boxGeometry args={[0.044, 0.045, 2.86]} />
            <meshStandardMaterial
              color="#9ba5a5"
              roughness={0.77}
              metalness={0.28}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};
