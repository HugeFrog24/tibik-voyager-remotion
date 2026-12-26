import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import type { FacadeBox, GroundPoint } from "./sceneTypes";
import { mediMobilLayout, MEDI_MOBIL_SOIL } from "./mediMobilLayout";
import { mediMobilRoofGeometry } from "./mediMobilRoofGeometry";
import { FoliagePlants } from "./SchoolFoliage";
import { WindConifer } from "./WindConifer";
import { ParkedVehicleFleet } from "./ParkedVehicleFleet";
import { GardenLantern } from "./GardenLantern";
import { GLASS_MATERIAL } from "./glassMaterials";
import { Plate } from "./ZscherbenerStreetSigns";
import { createLawnTexture } from "./lawnTexture";

type Box = FacadeBox & { rotationY?: number };
const brickTexture = () => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#77766a";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++)
    for (let x = -1; x < 3; x++) {
      const n = groundNoise(x, y),
        shift = (y % 2) * 64;
      ctx.fillStyle = `rgb(${112 + n * 34},${62 + n * 16},${43 + n * 14})`;
      ctx.fillRect(x * 128 + shift + 3, y * 32 + 2, 122, 28);
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = `rgba(32,23,19,${0.04 + n * 0.1})`;
        ctx.fillRect(
          x * 128 + shift + groundNoise(i + x, y) * 120,
          y * 32 + groundNoise(i, y + 3) * 27,
          3,
          1,
        );
      }
    }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
};
const PavilionShell = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => mediMobilLayout(data), [data]),
    r = layout.registration;
  const geometry = useMemo(() => {
    const frames: Box[] = [],
      glass: Box[] = [],
      detail: Box[] = [],
      positions: number[] = [],
      uv: number[] = [];
    const add = (
      arr: Box[],
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
      a: number,
    ) =>
      arr.push({
        position: [
          r.center[0] + Math.cos(a) * z - Math.sin(a) * x,
          y,
          r.center[1] + Math.sin(a) * z + Math.cos(a) * x,
        ],
        scale: [w, h, d],
        rotationY: Math.PI / 2 - a,
        color,
      });
    const brick = (a: number, l: number, rr: number, b: number, t: number) => {
      const points = [
        [l, b],
        [rr, b],
        [rr, t],
        [l, b],
        [rr, t],
        [l, t],
      ];
      for (const [x, y] of points) {
        positions.push(
          r.center[0] + Math.cos(a) * r.wallRadius - Math.sin(a) * x,
          y,
          r.center[1] + Math.sin(a) * r.wallRadius + Math.cos(a) * x,
        );
        uv.push((a * r.wallRadius + x) / 0.52, (y - r.base) / 1.04);
      }
    };
    const width = 2 * r.wallRadius * Math.tan(Math.PI / 50);
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2,
        w = width - 0.12,
        entrance = i === 3 || i === 4,
        window = entrance || i % 5 !== 0;
      if (!window) brick(a, -width / 2, width / 2, r.base, 12.1);
      else {
        brick(
          a,
          -width / 2,
          width / 2,
          r.base,
          entrance ? r.base + 0.04 : 10.08,
        );
        brick(a, -width / 2, -w / 2, 10.08, 12.1);
        brick(a, w / 2, width / 2, 10.08, 12.1);
        add(glass, 0, 11.06, r.wallRadius + 0.012, w, 2.02, 0.02, "#b7d2ca", a);
        for (const x of [-w / 2, 0, w / 2])
          add(
            frames,
            x,
            11.08,
            r.wallRadius + 0.06,
            0.055,
            2.08,
            0.075,
            "#e0e4d7",
            a,
          );
        for (const y of [10.04, 12.1])
          add(
            frames,
            0,
            y,
            r.wallRadius + 0.06,
            w + 0.08,
            0.06,
            0.085,
            "#e0e4d7",
            a,
          );
        if (!entrance) {
          const end = 10.6 + (i % 4) * 0.11;
          for (let y = end; y < 12.03; y += 0.064)
            add(
              detail,
              0,
              y,
              r.wallRadius + 0.11,
              w - 0.08,
              0.043,
              0.045,
              i % 3 ? "#a3aba2" : "#8b968f",
              a,
            );
        } else {
          add(
            detail,
            -0.26,
            10.98,
            r.wallRadius + 0.15,
            0.024,
            0.38,
            0.035,
            "#76877e",
            a,
          );
          add(
            detail,
            0,
            10.15,
            r.wallRadius + 0.2,
            w,
            0.025,
            0.32,
            "#575f58",
            a,
          );
        }
      }
      add(
        glass,
        0,
        12.44,
        r.wallRadius + 0.01,
        width - 0.1,
        0.5,
        0.018,
        "#b6cdca",
        a,
      );
      for (const y of [12.13, 12.74])
        add(
          frames,
          0,
          y,
          r.wallRadius + 0.045,
          width,
          0.06,
          0.09,
          "#e1e4d9",
          a,
        );
      add(
        detail,
        0,
        13.21,
        r.wallRadius + 0.005,
        width - 0.09,
        0.87,
        0.09,
        "#d7d4be",
        a,
      );
      add(
        frames,
        width / 2,
        12.86,
        r.wallRadius + 0.06,
        0.08,
        1.46,
        0.1,
        "#6f7e75",
        a,
      );
    }
    // Brick pilasters and modest flat canopy on the east/southeast entrance.
    const a = (3.5 / 50) * Math.PI * 2;
    for (const x of [-2.32, 2.32])
      add(detail, x, 11.04, r.wallRadius + 0.7, 0.35, 3.15, 0.85, "#84513b", a);
    add(detail, 0, 12.7, r.wallRadius + 1.12, 5.1, 0.19, 2.5, "#c6cbbd", a);
    add(
      detail,
      2.32,
      11.65,
      r.wallRadius + 1.15,
      0.22,
      0.22,
      0.06,
      "#e0dfcd",
      a,
    );
    const wall = new BufferGeometry();
    wall.setAttribute("position", new Float32BufferAttribute(positions, 3));
    wall.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    wall.computeVertexNormals();
    return { wall, roof: mediMobilRoofGeometry(r), frames, glass, detail };
  }, [r]);
  const texture = useMemo(brickTexture, []);
  useEffect(
    () => () => {
      geometry.wall.dispose();
      geometry.roof.dispose();
      texture.dispose();
    },
    [geometry, texture],
  );
  return (
    <group name="Medi mobil: source-registered circular brick pavilion and 50-fold shell roof">
      <mesh geometry={geometry.wall} castShadow receiveShadow>
        <meshStandardMaterial
          map={texture}
          roughness={0.92}
          side={DoubleSide}
        />
      </mesh>
      <FacadeBatch boxes={geometry.frames} />
      <FacadeBatch boxes={geometry.detail} />
      <FacadeBatch boxes={geometry.glass} glass />
      <mesh geometry={geometry.roof} castShadow receiveShadow>
        <meshStandardMaterial
          color="#aab2aa"
          roughness={0.78}
          metalness={0.28}
          side={DoubleSide}
        />
      </mesh>
      <mesh
        position={[r.center[0], r.innerRoofY - 0.08, r.center[1]]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <torusGeometry args={[r.domeRadius, 0.12, 8, 80]} />
        <meshStandardMaterial
          color="#929b94"
          roughness={0.65}
          metalness={0.3}
        />
      </mesh>
      <mesh
        position={[r.center[0], r.innerRoofY, r.center[1]]}
        scale={[1, (r.domeTop - r.innerRoofY) / r.domeRadius, 1]}
      >
        <sphereGeometry
          args={[r.domeRadius, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2]}
        />
        <meshPhysicalMaterial
          {...GLASS_MATERIAL}
          color="#b9d1d1"
          roughness={0.19}
          thickness={0.025}
        />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <FacadeRail
          key={i}
          a={[
            r.center[0] + r.domeRadius * Math.cos((i * Math.PI) / 2),
            r.innerRoofY + 0.015,
            r.center[1] + r.domeRadius * Math.sin((i * Math.PI) / 2),
          ]}
          b={[r.center[0], r.domeTop + 0.015, r.center[1]]}
          color="#88958f"
          radius={0.025}
        />
      ))}
    </group>
  );
};

const GardenFence = ({
  a,
  b,
  data,
  blue = false,
}: {
  a: GroundPoint;
  b: GroundPoint;
  data: NeighborhoodData;
  blue?: boolean;
}) => {
  const model = useMemo(() => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / length,
      dz = (b[1] - a[1]) / length,
      boxes: Box[] = [],
      wires: number[] = [];
    const p = (u: number, h: number): [number, number, number] => {
      const x = a[0] + u * dx,
        z = a[1] + u * dz;
      return [x, terrainSurfaceHeight(data, x, z) + h, z];
    };
    const add = (u: number, y: number, w: number, h: number) =>
      boxes.push({
        position: p(u, y),
        scale: [w, h, 0.035],
        rotationY: -Math.atan2(dz, dx),
        color: blue ? "#255c79" : "#6e8371",
      });
    for (let u = 0; u <= length; u += blue ? 0.16 : 2.2)
      add(u, 0.6, blue ? 0.022 : 0.038, 1.2);
    add(length, 0.6, 0.04, 1.2);
    for (const y of [0.15, 1.18]) add(length / 2, y, length, 0.025);
    if (!blue)
      for (let u = -1.2; u < length; u += 0.13)
        for (const slope of [-1, 1]) {
          const u0 = Math.max(0, u),
            u1 = Math.min(length, u + 1.05);
          if (u1 <= u0) continue;
          const h = (v: number) => (slope > 0 ? 0.15 + (v - u) : 1.2 - (v - u));
          wires.push(...p(u0, h(u0)), ...p(u1, h(u1)));
        }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(wires, 3));
    return { boxes, g };
  }, [a, b, data, blue]);
  useEffect(() => () => model.g.dispose(), [model]);
  return (
    <group
      name={
        blue ? "Blue vertical-bar entrance gate" : "Low garden chain-link fence"
      }
    >
      <FacadeBatch boxes={model.boxes} />
      {!blue ? (
        <lineSegments geometry={model.g}>
          <lineBasicMaterial color="#788673" transparent opacity={0.75} />
        </lineSegments>
      ) : null}
    </group>
  );
};
const GardenSeating = ({
  position,
}: {
  position: [number, number, number];
}) => {
  const boxes = useMemo(() => {
    const b: Box[] = [];
    const add = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
    ) => b.push({ position: [x, y, z], scale: [w, h, d], color });
    for (const x of [-1.6, 1.6])
      for (const z of [-2.9, 2.9]) add(x, 1.1, z, 0.06, 2.2, 0.06, "#969e8d");
    for (const z of [-1.48, 1.48]) {
      add(0, 2.22, z, 3.4, 0.06, 2.75, "#c1cbbb");
      for (let x = -1.65; x < 1.7; x += 0.19)
        add(x, 2.26, z, 0.025, 0.035, 2.75, "#a0ae9e");
    }
    add(0, 0.74, 0, 1.5, 0.045, 0.78, "#d3d4c2");
    for (const x of [-0.6, 0.6])
      for (const z of [-0.3, 0.3])
        add(x, 0.36, z, 0.035, 0.72, 0.035, "#7f8c7e");
    for (const side of [-1, 1])
      for (const x of [-0.49, 0.49]) {
        const z = side * 0.82;
        add(x, 0.46, z, 0.42, 0.045, 0.42, "#d9d7c3");
        add(x, 0.73, z + side * 0.21, 0.42, 0.5, 0.045, "#d9d7c3");
        for (const xx of [-0.16, 0.16])
          for (const zz of [-0.16, 0.16])
            add(x + xx, 0.23, z + zz, 0.026, 0.44, 0.026, "#8e9b8d");
      }
    return b;
  }, []);
  return (
    <group
      name="Observed garden canopy, table and four pale chairs"
      position={position}
      rotation={[0, 0.12, 0]}
    >
      <FacadeBatch boxes={boxes} />
    </group>
  );
};
export const MediMobilPavilion = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => mediMobilLayout(data), [data]);
  const turf = useMemo(createLawnTexture, []);
  const ground = useMemo(
      () => groundSurfaceGeometry(data, layout.surfaces, 0.009),
      [data, layout],
    ),
    soil = useMemo(
      () =>
        groundSurfaceGeometry(
          data,
          [
            {
              polygon: MEDI_MOBIL_SOIL,
              color: "#758058",
              pitch: [1000, 1000],
              gap: 0,
            },
          ],
          0.001,
        ),
      [data],
    );
  useEffect(
    () => () => {
      ground.dispose();
      soil.dispose();
      turf.dispose();
    },
    [ground, soil, turf],
  );
  return (
    <group name="Medi mobil Am Gastronom — July 2022 and May 2023 survey">
      <mesh geometry={soil} receiveShadow>
        <meshStandardMaterial map={turf} vertexColors roughness={1} />
      </mesh>
      <mesh geometry={ground} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <PavilionShell data={data} />
      <FoliagePlants
        plants={layout.plants}
        name="Pavilion source-correlated garden trees and hedges"
      />
      <WindConifer data={data} plant={layout.conifer} />
      <ParkedVehicleFleet layout={layout.cars} />
      {layout.fences.map(([a, b], i) => (
        <GardenFence key={i} a={a} b={b} data={data} />
      ))}
      <GardenFence
        data={data}
        a={[layout.gate[0][0], layout.gate[0][2]]}
        b={[layout.gate[1][0], layout.gate[1][2]]}
        blue
      />
      <GardenFence data={data} a={[-100.5, -36.5]} b={[-100.5, -32.8]} />
      <GardenFence data={data} a={[-97.4, -36.5]} b={[-94.3, -36.5]} />
      {layout.gate.map((p, i) => (
        <group position={p} key={i}>
          <mesh position={[0, 0.64, 0]} castShadow>
            <boxGeometry args={[0.38, 1.28, 0.38]} />
            <meshStandardMaterial color="#86513c" roughness={1} />
          </mesh>
          {i === 1 ? (
            <mesh position={[0.22, 0.93, 0]}>
              <boxGeometry args={[0.12, 0.28, 0.35]} />
              <meshStandardMaterial
                color="#2c6079"
                metalness={0.25}
                roughness={0.65}
              />
            </mesh>
          ) : null}
        </group>
      ))}
      {layout.lamps.map((p, i) => (
        <GardenLantern key={i} position={p} />
      ))}
      <GardenSeating position={layout.seating} />
      {layout.bins.map((p, i) => (
        <group
          position={p}
          key={i}
          name="Observed wheelie bins, representative occupancy"
        >
          <mesh position={[0, 0.48, 0]} castShadow>
            <boxGeometry args={[0.54, 0.9, 0.57]} />
            <meshStandardMaterial color="#4c5146" roughness={0.94} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <boxGeometry args={[0.59, 0.055, 0.62]} />
            <meshStandardMaterial
              color={i === 0 ? "#c6a93d" : "#3b453a"}
              roughness={0.8}
            />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * 0.24, 0.12, 0.21]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.1, 0.1, 0.07, 12]} />
              <meshStandardMaterial color="#252d28" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
      <group
        position={layout.pedestrianSign}
        name="Pedestrian zone and bicycles permitted, observed May 2023"
      >
        <FacadeRail a={[0, 0, 0]} b={[0, 3.2, 0]} radius={0.028} />
        <Plate
          mounted={false}
          p={{
            kind: "pedestrian-zone",
            height: 2.74,
            width: 0.6,
            sizeY: 0.8,
            yaw: -Math.PI / 2,
          }}
        />
        <Plate
          mounted={false}
          p={{
            kind: "bicycle-free",
            height: 2.1,
            width: 0.6,
            sizeY: 0.3,
            yaw: -Math.PI / 2,
          }}
        />
      </group>
      {/* Physical white X seen on the paved lane; Google arrows/text are not modeled. */}
      <group
        position={[
          -68.5,
          terrainSurfaceHeight(data, -68.5, -32.8) + 0.014,
          -32.8,
        ]}
      >
        {[-1, 1].map((s) => (
          <mesh key={s} rotation={[-Math.PI / 2, 0, s * 0.77]}>
            <planeGeometry args={[0.12, 1.55]} />
            <meshStandardMaterial color="#d9d8c6" roughness={1} />
          </mesh>
        ))}
      </group>
      {[
        [-78.3, 1.4],
        [-80.6, 5.8],
        [-82.5, 8.2],
      ].map(([x, z], i) => (
        <group
          key={i}
          position={[x, terrainSurfaceHeight(data, x, z), z]}
          name="Terracotta entrance planter"
        >
          <mesh position={[0, 0.23, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.22, 0.46, 16]} />
            <meshStandardMaterial color="#a57250" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.47, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.28, 16]} />
            <meshStandardMaterial color="#4c4932" roughness={1} />
          </mesh>
          <mesh position={[0, 0.62, 0]} scale={[0.29, 0.25, 0.29]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color={i % 2 ? "#7d8a52" : "#6a7c48"}
              roughness={1}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};
