import { VEHICLE_PANEL_SHADOW_SIDE } from "./parkingVehicleMaterials";
import { transitFittingsLayout } from "./fordTransitFittings";
import { vehiclePlateTexture } from "./vehiclePlateTexture";
import { useEffect, useMemo } from "react";
import {
  BackSide,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CurvePath,
  DoubleSide,
  Float32BufferAttribute,
  LineCurve3,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  TRANSIT_DIMENSIONS as D,
  TRANSIT_PARKING,
  transitPlacement,
  transitBodyPoint,
  TRANSIT_BODY_SCALE,
} from "./fordTransitLayout";
import {
  TRANSIT_WINDSHIELD,
  transitBodyGeometry,
  transitCabSide,
  TRANSIT_PASSENGER_DOOR,
  transitPassengerDoor,
  transitRearWindow,
} from "./fordTransitGeometry";
import { glazingPanelGeometry } from "./glazingGeometry";
import { glazingApertureReturns } from "./glazingReturns";
import { MIRROR_MATERIAL, VEHICLE_GLASS_MATERIAL } from "./glassMaterials";

const Box = ({
  position,
  size,
  color,
  rotation = [0, 0, 0],
  mirror = false,
  profile = true,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  rotation?: [number, number, number];
  mirror?: boolean;
  profile?: boolean;
}) => (
  <mesh
    position={profile ? transitBodyPoint(position) : position}
    rotation={rotation}
    castShadow
    receiveShadow
  >
    <boxGeometry
      args={[size[0], size[1] * (profile ? TRANSIT_BODY_SCALE : 1), size[2]]}
    />
    {mirror ? (
      <meshPhysicalMaterial {...MIRROR_MATERIAL} />
    ) : (
      <meshStandardMaterial color={color} roughness={0.5} />
    )}
  </mesh>
);
const panel = (points: [number, number, number][]) => {
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute(
      points
        .slice(1, -1)
        .flatMap((p, i) => [points[0], p, points[i + 2]])
        .flat(),
      3,
    ),
  );
  g.computeVertexNormals();
  return g;
};
const Seam = ({
  points,
  color = "#812027",
  radius = 0.005,
  linear = false,
  profile = true,
}: {
  points: [number, number, number][];
  color?: string;
  radius?: number;
  linear?: boolean;
  profile?: boolean;
}) => {
  const g = useMemo(() => {
    const vertices = profile ? points.map(transitBodyPoint) : points;
    const path = new CurvePath<Vector3>();
    for (let i = 1; i < vertices.length; i++)
      path.add(
        new LineCurve3(
          new Vector3(...vertices[i - 1]),
          new Vector3(...vertices[i]),
        ),
      );
    return new TubeGeometry(
      linear
        ? path
        : new CatmullRomCurve3(
            vertices.map((p) => new Vector3(...p)),
            false,
            "centripetal",
          ),
      vertices.length * 5,
      radius,
      5,
      false,
    );
  }, [points, radius, linear, profile]);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <mesh geometry={g} castShadow>
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
};
const Wheel = ({ side, z }: { side: number; z: number }) => (
  <group position={[side * 0.91, D.wheelRadius, z]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[D.wheelRadius, D.wheelRadius, 0.195, 32]} />
      <meshStandardMaterial color="#202529" roughness={0.95} />
    </mesh>
    <mesh position={[side * 0.102, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[0.272, 0.059, 10, 32]} />
      <meshStandardMaterial color="#272b2c" roughness={1} />
    </mesh>
    <mesh position={[side * 0.113, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.218, 0.218, 0.019, 32]} />
      <meshStandardMaterial color="#adb2b0" metalness={0.65} roughness={0.42} />
    </mesh>
    {Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return (
        <mesh
          key={i}
          position={[side * 0.126, Math.cos(a) * 0.147, Math.sin(a) * 0.147]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.041, 0.041, 0.008, 10]} />
          <meshStandardMaterial color="#444d50" roughness={0.8} />
        </mesh>
      );
    })}
    <mesh position={[side * 0.135, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.083, 0.083, 0.025, 20]} />
      <meshStandardMaterial color="#848d8e" metalness={0.6} roughness={0.45} />
    </mesh>
  </group>
);

export const FordTransit = ({ data }: { data: NeighborhoodData }) => {
  const placement = useMemo(() => transitPlacement(data), [data]);
  const model = useMemo(() => {
    const geometry = transitBodyGeometry(
      placement.frontAxle,
      placement.rearAxle,
    );
    const wind = panel(TRANSIT_WINDSHIELD);
    const sides = [-1, 1].map((s) => panel(transitCabSide(s)));
    const door = transitPassengerDoor();
    const passenger = {
      skin: glazingPanelGeometry(door.skin, [door.glass]),
      gasket: glazingPanelGeometry(door.gasket, [door.glass]),
      glass: panel(door.glass),
      rearGasket: glazingPanelGeometry(door.rearGasket, [door.rearGlass]),
      rearGlass: panel(door.rearGlass),
    };
    const badgeCanvas = document.createElement("canvas");
    badgeCanvas.width = 256;
    badgeCanvas.height = 96;
    const ctx = badgeCanvas.getContext("2d")!;
    ctx.fillStyle = "#123f70";
    ctx.beginPath();
    ctx.ellipse(128, 48, 124, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d1d8da";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.font = "italic bold 60px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Ford", 128, 49);
    const badge = new CanvasTexture(badgeCanvas);
    badge.colorSpace = SRGBColorSpace;
    const rear = [-1, 1].map((side) =>
      glazingPanelGeometry(transitRearWindow(side)),
    );
    const rearTrim = [-1, 1].map((side) =>
      glazingPanelGeometry(transitRearWindow(side, 0.025), [
        transitRearWindow(side),
      ]),
    );
    const fittings = transitFittingsLayout(geometry),
      plate = vehiclePlateTexture("DEMO FT");
    const returns = glazingApertureReturns(geometry, [
      TRANSIT_WINDSHIELD,
      ...[-1, 1].map(transitCabSide),
      door.glass,
      door.rearGlass,
      ...[-1, 1].map((s) => transitRearWindow(s)),
    ]);
    return {
      geometry,
      returns,
      wind,
      sides,
      badge,
      door,
      passenger,
      rear,
      rearTrim,
      fittings,
      plate,
    };
  }, [placement]);
  useEffect(
    () => () => {
      model.geometry.dispose();
      model.returns.dispose();
      model.wind.dispose();
      model.sides.forEach((g) => g.dispose());
      [...model.rear, ...model.rearTrim].forEach((g) => g.dispose());
      Object.values(model.passenger).forEach((g) => g.dispose());
      model.badge.dispose();
      model.plate.dispose();
      model.fittings.front.forEach((p) => p.geometry.dispose());
    },
    [model],
  );
  return (
    <group
      name="Red Ford Transit, period MWB low-roof proportions"
      position={[
        TRANSIT_PARKING.center[0],
        placement.base,
        TRANSIT_PARKING.center[1],
      ]}
      rotation={[0, TRANSIT_PARKING.yaw, 0]}
    >
      <group rotation={[placement.pitch, 0, placement.roll]}>
        <mesh
          geometry={model.returns}
          castShadow
          receiveShadow
          name="Opaque aperture returns joining actual metal rim to glass"
        >
          <meshStandardMaterial
            color="#283438"
            roughness={0.8}
            side={DoubleSide}
          />
        </mesh>
        <mesh geometry={model.geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#bf2432"
            shadowSide={VEHICLE_PANEL_SHADOW_SIDE}
            metalness={0.28}
            roughness={0.34}
            clearcoat={0.6}
            clearcoatRoughness={0.25}
          />
        </mesh>
        {/* Interpreted cabin lining and two front seats give real depth behind glass. */}
        <mesh geometry={model.geometry}>
          <meshStandardMaterial
            color="#42484b"
            roughness={0.92}
            side={BackSide}
          />
        </mesh>
        <Box position={[0, 0.53, 0]} size={[1.72, 0.24, 4.9]} color="#343b3c" />
        <Box
          position={[0, 1.22, -1.43]}
          size={[1.65, 0.18, 0.44]}
          color="#353d40"
        />
        {[-0.43, 0.43].map((x) => (
          <group key={x} name="Interpreted front seat">
            <Box
              position={[x, 0.94, -0.65]}
              size={[0.53, 0.16, 0.56]}
              color="#3d4447"
            />
            <Box
              position={[x, 1.28, -0.36]}
              size={[0.53, 0.64, 0.16]}
              color="#3d4447"
              rotation={[-0.1, 0, 0]}
            />
            <Box
              position={[x, 1.7, -0.34]}
              size={[0.31, 0.23, 0.12]}
              color="#343c40"
            />
          </group>
        ))}
        <mesh
          position={transitBodyPoint([-0.43, 1.33, -1.13])}
          rotation={[-0.45, 0, 0]}
        >
          <torusGeometry args={[0.18, 0.018, 8, 24]} />
          <meshStandardMaterial color="#252d30" roughness={0.8} />
        </mesh>
        {[-1, 1].flatMap((side) =>
          [placement.frontAxle, placement.rearAxle].map((z) => (
            <Wheel key={`${side}:${z}`} side={side} z={z} />
          )),
        )}
        <mesh geometry={model.wind}>
          <meshPhysicalMaterial {...VEHICLE_GLASS_MATERIAL} />
        </mesh>
        {model.sides.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshPhysicalMaterial {...VEHICLE_GLASS_MATERIAL} />
          </mesh>
        ))}
        <group name="Wide windowed sliding passenger door on the marked side">
          <mesh geometry={model.passenger.skin} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#b92331"
              metalness={0.28}
              roughness={0.34}
              clearcoat={0.6}
              side={DoubleSide}
            />
          </mesh>
          <Seam
            profile={false}
            points={model.door.seam}
            color="#6e1822"
            radius={0.009}
            linear
          />
          <mesh geometry={model.passenger.gasket} castShadow>
            <meshStandardMaterial
              color="#283438"
              roughness={0.8}
              side={DoubleSide}
            />
          </mesh>
          <mesh geometry={model.passenger.glass}>
            <meshPhysicalMaterial {...VEHICLE_GLASS_MATERIAL} />
          </mesh>
          <mesh geometry={model.passenger.rearGasket} castShadow>
            <meshStandardMaterial
              color="#283438"
              roughness={0.8}
              side={DoubleSide}
            />
          </mesh>
          <mesh geometry={model.passenger.rearGlass}>
            <meshPhysicalMaterial {...VEHICLE_GLASS_MATERIAL} />
          </mesh>
          <Box
            profile={false}
            position={model.door.track.position}
            size={model.door.track.size}
            color="#50575a"
          />
          <Box
            profile={false}
            position={model.door.handle.position}
            size={model.door.handle.size}
            color="#303a3e"
          />
        </group>
        <Seam
          profile={false}
          points={[...TRANSIT_WINDSHIELD, TRANSIT_WINDSHIELD[0]]}
          color="#343c3e"
          radius={0.018}
          linear
        />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Seam
              profile={false}
              points={[...transitCabSide(side), transitCabSide(side)[0]]}
              color="#343c3e"
              radius={0.018}
              linear
            />
            <Seam
              points={[
                [side * 1.001, 0.59, -1.16],
                [side * 1.001, 1.28, -1.57],
                [side * 1.001, 1.34, -1.56],
                [side * 1.001, 2.16, -0.87],
                [side * 1.001, 2.16, -0.32],
                [side * 1.001, 0.62, -0.32],
                [side * 1.001, 0.59, -1.16],
              ]}
            />
            <Box
              position={[side * 0.999, 0.91, 0.72]}
              size={[0.035, 0.1, 3.55]}
              color="#41474a"
            />
            <Box
              position={[side * 1.014, 1.22, -0.69]}
              size={[0.03, 0.045, 0.16]}
              color="#3f4648"
            />
            {side !== TRANSIT_PASSENGER_DOOR.side ? (
              <Box
                position={[side * 1.014, 1.2, 0.12]}
                size={[0.03, 0.045, 0.16]}
                color="#3f4648"
              />
            ) : null}
            <mesh geometry={model.rear[side === -1 ? 0 : 1]}>
              <meshPhysicalMaterial {...VEHICLE_GLASS_MATERIAL} />
            </mesh>
            <mesh geometry={model.rearTrim[side === -1 ? 0 : 1]} castShadow>
              <meshStandardMaterial
                color="#283438"
                roughness={0.8}
                side={DoubleSide}
              />
            </mesh>
            <Seam
              points={[
                [side * 0.86, 0.64, 2.577],
                [side * 0.86, 2.18, 2.577],
                [side * 0.1, 2.23, 2.577],
              ]}
            />
            {[0.84, 1.72].map((y) => (
              <Box
                key={y}
                position={[side * 0.91, y, 2.551]}
                size={[0.1, 0.1, 0.045]}
                color="#7b8383"
              />
            ))}
          </group>
        ))}
        <Seam
          points={[
            [1.002, 0.62, -0.32],
            [1.002, 2.16, -0.32],
            [1.002, 2.16, 1.75],
            [1.002, 0.62, 1.75],
          ]}
        />
        <Box
          position={[1.013, 1.43, 0.95]}
          size={[0.018, 0.032, 2.35]}
          color="#773039"
        />
        <Box
          position={[0, 0.61, -2.55]}
          size={[1.94, 0.27, 0.12]}
          color="#42494b"
        />
        <Box
          position={[0, 0.58, 2.55]}
          size={[1.96, 0.21, 0.13]}
          color="#42494b"
        />
        <Seam
          points={[
            [0, 0.61, 2.58],
            [0, 2.27, 2.58],
          ]}
        />
        <Box
          position={[0.09, 1.17, 2.59]}
          size={[0.065, 0.16, 0.03]}
          color="#343c3e"
        />
        {[-0.62, -0.3, 0, 0.3, 0.62].map((x) => (
          <Box
            key={x}
            position={[x, 2.368, 1.0]}
            size={[0.025, 0.012, 2.8]}
            color="#aa2732"
          />
        ))}
        <mesh position={model.fittings.frontBadge} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.18, 0.072]} />
          <meshStandardMaterial
            map={model.badge}
            transparent
            roughness={0.45}
          />
        </mesh>
        <mesh position={transitBodyPoint([0.36, 1.15, 2.564])}>
          <planeGeometry args={[0.14, 0.057]} />
          <meshStandardMaterial
            map={model.badge}
            transparent
            roughness={0.45}
          />
        </mesh>
        <group name="Inspected low-roof fittings: exterior-facing lamps and mirrors">
          {model.fittings.front.map((f) => (
            <mesh
              key={f.name}
              name={f.name}
              geometry={f.geometry}
              receiveShadow
            >
              {f.kind === "lens" ? (
                <meshPhysicalMaterial
                  {...VEHICLE_GLASS_MATERIAL}
                  color="#eef2ee"
                  attenuationDistance={1}
                  roughness={0.12}
                />
              ) : (
                <meshPhysicalMaterial
                  color={
                    f.kind === "dark"
                      ? "#283033"
                      : f.kind === "amber"
                        ? "#c96b1b"
                        : "#bbc5c7"
                  }
                  roughness={0.26}
                  metalness={f.kind === "silver" ? 0.72 : 0.12}
                  clearcoat={1}
                  side={DoubleSide}
                />
              )}
            </mesh>
          ))}
          {model.fittings.blocks.map((f) => (
            <group key={f.name} name={f.name}>
              <Box
                profile={false}
                position={f.position}
                size={f.size}
                color={f.color}
                mirror={f.mirror}
              />
            </group>
          ))}
          {model.fittings.strokes.map((f, i) => (
            <group key={f.name + i} name={f.name}>
              <Seam
                profile={false}
                points={f.points}
                color="#293235"
                radius={f.radius}
                linear
              />
            </group>
          ))}
          {model.fittings.plates.map((f) => (
            <group
              key={f.name}
              name={f.name}
              position={f.position}
              rotation={[0, f.rotation, 0]}
            >
              <mesh position={[0, 0, -0.008]}>
                <boxGeometry args={[0.536, 0.125, 0.009]} />
                <meshStandardMaterial color="#242b2d" roughness={0.6} />
              </mesh>
              <mesh>
                <planeGeometry args={[0.52, 0.11]} />
                <meshStandardMaterial map={model.plate} roughness={0.5} />
              </mesh>
            </group>
          ))}
          <mesh
            name="exhaust tailpipe"
            position={model.fittings.exhaust.position}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[
                model.fittings.exhaust.radius,
                model.fittings.exhaust.radius,
                model.fittings.exhaust.length,
                12,
                1,
                true,
              ]}
            />
            <meshStandardMaterial
              color="#6e7777"
              metalness={0.75}
              roughness={0.55}
              side={DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};
