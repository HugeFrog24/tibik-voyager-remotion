import { horizontalBasisRotation } from "./sceneGeometry";
import { useEffect, useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch, SchoolFacadePanel } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import { northSideAccessLayout, SIDE_RAMPS } from "./northSideAccessLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";

export const SchoolNorthSideAccess = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => northSideAccessLayout(data), [data]);
  const geometry = useMemo(() => {
    const positions: number[] = [],
      colors: number[] = [];
    const quad = (
      u0: number,
      u1: number,
      o0: number,
      o1: number,
      low: boolean,
      color: string,
      offset: number,
    ) => {
      const corners = [
        [u0, model.height(low, o0) + offset, o0],
        [u0, model.height(low, o1) + offset, o1],
        [u1, model.height(low, o1) + offset, o1],
        [u1, model.height(low, o0) + offset, o0],
      ];
      const c = new Color(color);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        positions.push(...corners[i]);
        colors.push(c.r, c.g, c.b);
      }
    };
    for (const [a, b, low] of [
      [SIDE_RAMPS.lowLeft, SIDE_RAMPS.divider - 0.09, true],
      [SIDE_RAMPS.divider + 0.09, SIDE_RAMPS.highRight, false],
    ] as const) {
      quad(a, b, 0, SIDE_RAMPS.length, low, "#62675d", 0);
      for (let row = 0, out = 0; out < SIDE_RAMPS.length; out += 0.21, row++)
        for (let u = a - (row % 2 ? 0.0525 : 0); u < b; u += 0.105) {
          const l = Math.max(a, u) + 0.003,
            r = Math.min(b, u + 0.105) - 0.003;
          if (r - l > 0.012)
            quad(
              l,
              r,
              out + 0.003,
              Math.min(SIDE_RAMPS.length, out + 0.207),
              low,
              (row + Math.round(u * 100)) % 4 === 0 ? "#8d9081" : "#7e8379",
              0.012,
            );
        }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [model]);
  const connection = useMemo(() => {
    const p = (u: number, out: number) => {
      const a = model.world(u, out);
      return [a.x, a.z] as [number, number];
    };
    return groundSurfaceGeometry(
      data,
      [
        {
          polygon: [p(-4.05, 12), p(0.05, 12), p(0.05, 13.4), p(-4.05, 13.4)],
          color: "#858a7f",
          pitch: [0.105, 0.21],
          gap: 0.005,
          stagger: true,
        },
      ],
      0.035,
    );
  }, [data, model]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(model.panel.tangent, model.panel.normal),
    [model],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      connection.dispose();
    },
    [geometry, connection],
  );
  return (
    <group name="Two western north access ramps and raised brick borders">
      <mesh geometry={connection} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <SchoolFacadePanel
        panel={model.panel}
        name="Aula north end, source wall 22, access door and window"
        color="#dadcd2"
      />
      <SchoolFacadePanel
        panel={model.basement}
        name="Interpreted exposed basement return"
        color="#d2d3c8"
      />
      <SchoolFacadePanel
        panel={model.sideBasement}
        name="Lower ramp door in the left-hand school wall"
        color="#d2d3c8"
      />
      <group position={model.panel.origin} quaternion={quaternion}>
        <mesh geometry={geometry} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.96} />
        </mesh>
        <FacadeBatch boxes={model.boxes} />
        {model.rails.map((r, i) => (
          <FacadeRail key={i} {...r} color="#7d9499" />
        ))}
      </group>
    </group>
  );
};
