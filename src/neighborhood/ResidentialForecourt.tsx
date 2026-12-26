import { useEffect, useMemo } from "react";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { residentialForecourtLayout } from "./residentialForecourtLayout";
import { ParkedVehicleFleet } from "./ParkedVehicleFleet";
import { FoliagePlants } from "./SchoolFoliage";
import { StreetLamp } from "./ZscherbenerStreet";
import { Plate } from "./ZscherbenerStreetSigns";

const RefuseScreen = ({ position }: { position: [number, number, number] }) => {
  const boxes = useMemo(() => {
    const b: FacadeBox[] = [];
    const add = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
    ) => b.push({ position: [x, y, z], scale: [w, h, d], color });
    for (const side of [-1, 1])
      add(side * 0.81, 0.82, 0, 0.14, 1.64, 1.6, "#99998d");
    add(0, 0.82, 0.74, 1.7, 1.64, 0.13, "#99998d");
    add(0, 0.66, -0.75, 1.47, 1.3, 0.055, "#c3cabe");
    for (let i = 0; i < 30; i++)
      add(-0.71 + i * 0.049, 0.66, -0.787, 0.017, 1.3, 0.018, "#a2aea3");
    for (const side of [-1, 1])
      add(side * 0.39, 1.43, -0.24, 0.72, 0.045, 1.12, "#b7c1b6");
    return b;
  }, []);
  return (
    <group
      name="Interpreted aggregate refuse screen, pale slatted front"
      position={position}
    >
      <FacadeBatch boxes={boxes} />
      {[-0.76, 0, 0.76].map((x) => (
        <group key={x}>
          <FacadeRail
            a={[x, 1.36, -0.72]}
            b={[x, 1.97, -0.72]}
            radius={0.018}
          />
          {Array.from({ length: 8 }, (_, i) => {
            const p = (j: number): [number, number, number] => [
              x,
              1.97 + 0.19 * Math.sin((Math.PI * j) / 8),
              -0.72 + (1.4 * j) / 8,
            ];
            return <FacadeRail key={i} a={p(i)} b={p(i + 1)} radius={0.018} />;
          })}
          <FacadeRail a={[x, 1.97, 0.68]} b={[x, 1.36, 0.68]} radius={0.018} />
        </group>
      ))}
      {[1.7, 1.96].map((y) => (
        <FacadeRail
          key={y}
          a={[-0.76, y, -0.72]}
          b={[0.76, y, -0.72]}
          radius={0.016}
        />
      ))}
    </group>
  );
};

/** Local source-triangle surfaces, original shared cars and wind-lit vegetation.
 * No source photography is pasted onto the new ground geometry. */
export const ResidentialForecourt = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => residentialForecourtLayout(data), [data]);
  const soil = useMemo(
    () =>
      groundSurfaceGeometry(
        data,
        [
          {
            polygon: layout.soil,
            color: "#6a7751",
            pitch: [1000, 1000],
            gap: 0,
          },
        ],
        0.001,
      ),
    [data, layout],
  );
  useEffect(() => () => soil.dispose(), [soil]);
  return (
    <group name="DOP20-registered southern residential service frontage">
      <mesh geometry={soil} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <FoliagePlants
        plants={layout.plants}
        name="Residential median: source-correlated trees and shrubs"
      />
      <ParkedVehicleFleet layout={layout.cars} />
      {layout.lamps.map((l) => (
        <StreetLamp key={l.id} lamp={l} night={0} />
      ))}
      {layout.refuse.map((p, i) => (
        <RefuseScreen key={i} position={p} />
      ))}
      {layout.signs.map((s) => (
        <group key={s.id} position={s.position} name={s.id}>
          <FacadeRail a={[0, 0, 0]} b={[0, 2.95, 0]} radius={0.03} />
          <Plate p={s} mounted={false} />
          {s.kind === "no-parking-zone-end" ? (
            <mesh position={[0.064, 1.88, 0]} rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[0.45, 0.17, 0.008]} />
              <meshStandardMaterial color="#d9ddcf" roughness={0.8} />
            </mesh>
          ) : null}
        </group>
      ))}
      <group
        position={layout.drain}
        name="Observed rectangular access-lane drainage grate"
      >
        <mesh position={[0, 0.003, 0]}>
          <boxGeometry args={[0.5, 0.008, 0.3]} />
          <meshStandardMaterial
            color="#42483f"
            metalness={0.45}
            roughness={0.85}
          />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[(i - 3.5) * 0.057, 0.011, 0]}>
            <boxGeometry args={[0.023, 0.008, 0.27]} />
            <meshStandardMaterial
              color="#7b8072"
              metalness={0.5}
              roughness={0.8}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};
