import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  MeshPhysicalMaterial,
  SRGBColorSpace,
} from "three";
import { parkingVehicleMaterials } from "./parkingVehicleMaterials";
import { parkingVehicleGeometry } from "./parkingVehicleGeometry";
import { PARKING_VEHICLE_SPECS } from "./parkingVehicleSpecs";
import {
  northParkingGroundLayout,
  northParkingLayout,
} from "./northParkingLayout";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";

const plateTexture = (text: string) => {
  const c = document.createElement("canvas");
  c.width = 520;
  c.height = 110;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e4e6d9";
  ctx.fillRect(0, 0, 520, 110);
  ctx.strokeStyle = "#222b2c";
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 512, 102);
  ctx.fillStyle = "#204e83";
  ctx.fillRect(8, 8, 42, 94);
  ctx.fillStyle = "#f2d85b";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.arc(29 + Math.sin(a) * 11, 31 + Math.cos(a) * 11, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "white";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("D", 20, 86);
  ctx.fillStyle = "#172022";
  ctx.font = "bold 66px monospace";
  ctx.textAlign = "center";
  ctx.fillText(text, 286, 80);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

/** Parked fleet is part of the continuous source-coordinate scene. Shared
 * prototypes/material batches keep fittings economical in the full campus. */
export const NorthParking = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => northParkingLayout(data), [data]);
  const prototypes = useMemo(
    () =>
      Object.fromEntries(
        PARKING_VEHICLE_SPECS.map((s) => [s.id, parkingVehicleGeometry(s)]),
      ),
    [],
  );
  const materials = useMemo(parkingVehicleMaterials, []);
  const paint = useMemo(
    () =>
      layout.map(
        (c) =>
          new MeshPhysicalMaterial({
            color: c.color,
            roughness: 0.27,
            metalness: 0.32,
            clearcoat: 1,
            clearcoatRoughness: 0.16,
            side: DoubleSide,
          }),
      ),
    [layout],
  );
  const plates = useMemo(
    () => layout.map((c) => plateTexture(c.plate)),
    [layout],
  );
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
      for (const proto of Object.values(prototypes))
        for (const g of [
          ...Object.values(proto.body),
          ...Object.values(proto.wheel),
        ])
          g?.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      paint.forEach((m) => m.dispose());
      plates.forEach((t) => t.dispose());
      ground.dispose();
      grain.dispose();
    },
    [prototypes, materials, paint, plates, ground, grain],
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
      {layout.map((car, i) => {
        const proto = prototypes[car.model];
        return (
          <group
            key={car.id}
            name={`${car.id}: ${car.spec.label}; fictional ${car.plate}`}
            position={car.position}
            quaternion={car.quaternion}
          >
            {Object.entries(proto.body).map(([key, g]) => (
              <mesh
                key={key}
                geometry={g}
                material={
                  key === "paint"
                    ? paint[i]
                    : materials[key as keyof typeof materials]
                }
                castShadow
                receiveShadow
              />
            ))}
            {car.contacts.map((c, j) => (
              <group
                key={j}
                position={[c.x, car.spec.wheelRadius + c.suspension, c.z]}
              >
                {Object.entries(proto.wheel).map(([key, g]) => (
                  <mesh
                    key={key}
                    geometry={g}
                    material={materials[key as keyof typeof materials]}
                    castShadow
                    receiveShadow
                  />
                ))}
              </group>
            ))}
            {proto.plates.map((p, j) => (
              <mesh key={j} position={p.position} rotation={[0, p.rotation, 0]}>
                <planeGeometry args={[0.52, 0.11]} />
                <meshStandardMaterial map={plates[i]} roughness={0.5} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};
