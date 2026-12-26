import { useEffect, useMemo } from "react";
import {
  Color,
  DataTexture,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
} from "three";
import {
  northParkingGroundLayout,
  northParkingLayout,
} from "./northParkingLayout";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { ParkedVehicleFleet } from "./ParkedVehicleFleet";
export const NorthParking = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => northParkingLayout(data), [data]);
  const grain = useMemo(() => {
    const bytes = Uint8Array.from({ length: 64 * 64 * 4 }, (_, i) =>
      i % 4 === 3
        ? 255
        : Math.round(
            100 +
              groundNoise(Math.floor(i / 4) % 64, Math.floor(i / 256)) * 100,
          ),
    );
    const t = new DataTexture(bytes, 64, 64, RGBAFormat);
    t.colorSpace = NoColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }, []);
  const ground = useMemo(() => {
    const patches = northParkingGroundLayout();
    const g = groundSurfaceGeometry(
      data,
      patches.map((p) => ({
        polygon: p.polygon,
        color: p.kind === "slab" ? "#a3a89d" : "#555a55",
        pitch:
          p.kind === "slab" ? ([0.5, 0.5] as const) : ([1000, 1000] as const),
        gap: p.kind === "slab" ? 0.009 : 0,
      })),
      0.004,
    );
    const pos = g.getAttribute("position"),
      col = g.getAttribute("color");
    for (let i = 0; i < pos.count; i++) {
      const tone = 0.95 + groundNoise(pos.getX(i) * 3, pos.getZ(i) * 3) * 0.1;
      const c = new Color().setRGB(
        col.getX(i) * tone,
        col.getY(i) * tone,
        col.getZ(i) * tone,
      );
      col.setXYZ(i, c.r, c.g, c.b);
    }
    return g;
  }, [data]);
  useEffect(
    () => () => {
      ground.dispose();
      grain.dispose();
    },
    [ground, grain],
  );
  return (
    <group name="Oebisfelder Weg north parking: source-registered representative fleet">
      <mesh geometry={ground} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.95}
          bumpMap={grain}
          bumpScale={0.002}
          polygonOffset
          polygonOffsetUnits={-2}
          polygonOffsetFactor={0}
        />
      </mesh>
      <ParkedVehicleFleet layout={layout} />
    </group>
  );
};
