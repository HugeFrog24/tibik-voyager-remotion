import { useEffect, useMemo } from "react";
import { DoubleSide, MeshPhysicalMaterial } from "three";
import { vehiclePlateTexture } from "./vehiclePlateTexture";
import { parkingVehicleMaterials } from "./parkingVehicleMaterials";
import { parkingVehicleGeometry } from "./parkingVehicleGeometry";
import { PARKING_VEHICLE_SPECS } from "./parkingVehicleSpecs";
import type { parkedVehicleLayout } from "./parkingVehiclePlacement";
/** Shared parked-car primitive: identical glazing, slim gaskets and fittings in every lot. */
export const ParkedVehicleFleet = ({
  layout,
}: {
  layout: ReturnType<typeof parkedVehicleLayout>;
}) => {
  const prototypes = useMemo(
    () =>
      Object.fromEntries(
        PARKING_VEHICLE_SPECS.filter((s) =>
          layout.some((c) => c.model === s.id),
        ).map((s) => [s.id, parkingVehicleGeometry(s)]),
      ),
    [layout],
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
    () => layout.map((c) => vehiclePlateTexture(c.plate)),
    [layout],
  );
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
    },
    [prototypes, materials, paint, plates],
  );
  return (
    <group name="Shared terrain-fitted parked vehicle fleet">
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
