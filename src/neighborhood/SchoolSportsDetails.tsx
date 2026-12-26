import { useEffect, useMemo } from "react";
import { BufferGeometry, DataTexture, Float32BufferAttribute } from "three";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { schoolSandPatches } from "./schoolSandLayout";
import { schoolSandGeometry } from "./schoolSandGeometry";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import type { GroundPoint } from "./sceneTypes.ts";
import {
  FIELD_TRAMPOLINE,
  LONG_JUMP,
  sportsFieldDetailsLayout,
} from "./sportsFieldDetailsLayout";
import { RUNNING_TRACK } from "./runningTrackLayout";

/** Shallow dark border skirts join the terrain without a floating box/plinth. */
const borderSkirt = (data: NeighborhoodData, loops: GroundPoint[][]) => {
  const positions: number[] = [];
  for (const loop of loops)
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        b = loop[(i + 1) % loop.length];
      const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.15);
      for (let j = 0; j < n; j++) {
        const p = [
          a[0] + ((b[0] - a[0]) * j) / n,
          a[1] + ((b[1] - a[1]) * j) / n,
        ];
        const q = [
          a[0] + ((b[0] - a[0]) * (j + 1)) / n,
          a[1] + ((b[1] - a[1]) * (j + 1)) / n,
        ];
        const py = terrainSurfaceHeight(data, p[0], p[1]),
          qy = terrainSurfaceHeight(data, q[0], q[1]);
        const top = FIELD_TRAMPOLINE.borderHeight;
        positions.push(
          p[0],
          py + 0.002,
          p[1],
          q[0],
          qy + top,
          q[1],
          q[0],
          qy + 0.002,
          q[1],
          p[0],
          py + 0.002,
          p[1],
          p[0],
          py + top,
          p[1],
          q[0],
          qy + top,
          q[1],
        );
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
};

export const SchoolSportsDetails = ({
  data,
  grain,
}: {
  data: NeighborhoodData;
  grain: DataTexture;
}) => {
  const geometries = useMemo(() => {
    const m = sportsFieldDetailsLayout(),
      t = FIELD_TRAMPOLINE;
    const surface = (
      polygons: GroundPoint[][],
      color: string,
      top: number,
      pitch = 50,
    ) =>
      groundSurfaceGeometry(
        data,
        polygons.map((polygon) => ({
          polygon,
          color,
          pitch: [pitch, pitch],
          gap: 0,
        })),
        top,
      );
    return {
      runway: groundSurfaceGeometry(
        data,
        m.runwaySurfaces.map((p) => ({ ...p, pitch: [0.3, 0.3], gap: 0 })),
        0.003,
      ),
      paint: surface(m.paint, RUNNING_TRACK.white, 0.008),
      sand: schoolSandGeometry(data, schoolSandPatches().slice(4)),
      pitBorder: surface(m.pitBorder, LONG_JUMP.border, 0.006),
      border: surface(m.trampoline.border, t.border, t.borderHeight),
      skirt: borderSkirt(data, [
        m.trampoline.footprint,
        [...m.trampoline.bed].reverse(),
      ]),
      // Dark shallow well conceals aerial grass through the actual mesh apertures.
      well: surface([m.trampoline.bed], "#080a08", 0.003),
      meshX: surface(m.trampoline.meshX, t.mesh, t.bedHeight),
      meshZ: surface(m.trampoline.meshZ, "#1c1d1b", t.bedHeight + 0.001),
    };
  }, [data]);
  useEffect(
    () => () => Object.values(geometries).forEach((g) => g.dispose()),
    [geometries],
  );
  return (
    <group name="Long-jump runway, connected north sand pit and flush field trampoline">
      {Object.entries(geometries).map(([name, geometry]) => (
        <mesh
          key={name}
          name={name}
          geometry={geometry}
          receiveShadow
          castShadow={name === "sand" || name === "border" || name === "skirt"}
        >
          <meshStandardMaterial
            vertexColors={name !== "skirt"}
            color={name === "skirt" ? FIELD_TRAMPOLINE.border : "white"}
            bumpMap={name === "sand" || name === "runway" ? grain : undefined}
            bumpScale={name === "sand" ? 0.006 : 0.0015}
            roughness={name.startsWith("mesh") ? 0.88 : 0.97}
          />
        </mesh>
      ))}
    </group>
  );
};
