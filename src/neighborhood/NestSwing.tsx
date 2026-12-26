import { useEffect, useMemo } from "react";
import { SchoolSwingRider } from "./SchoolSwingRider";
import { schoolSwingPendulum } from "./schoolSwingMotion";
import {
  CatmullRomCurve3,
  DataTexture,
  Quaternion,
  TubeGeometry,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { schoolSandPatches } from "./schoolSandLayout";
import { schoolSandGeometry } from "./schoolSandGeometry";
import { nestSandboxBorderGeometry } from "./nestSandboxBorderGeometry";
import {
  NEST_SWING as C,
  nestSwingLayout,
  nestSwingBench,
  type SwingBar,
} from "./nestSwingLayout";

const Bar = ({
  a,
  b,
  radius,
  color,
  wood,
}: {
  a: SwingBar["a"];
  b: SwingBar["b"];
  radius: number;
  color: string;
  wood?: DataTexture;
}) => {
  const start = new Vector3(...a),
    end = new Vector3(...b),
    delta = end.clone().sub(start);
  const q = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    delta.clone().normalize(),
  );
  return (
    <mesh
      position={start.add(end).multiplyScalar(0.5)}
      quaternion={q}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[radius * 0.94, radius, delta.length(), 14]} />
      <meshStandardMaterial
        color={color}
        roughness={wood ? 0.94 : 0.72}
        bumpMap={wood}
        bumpScale={wood ? 0.003 : 0}
      />
    </mesh>
  );
};
const Web = ({ height }: { height: number }) => {
  const curves = useMemo(() => {
    const out: TubeGeometry[] = [],
      r = C.basketRadius;
    const y = (d: number) => height - C.bowlSag * (1 - (d * d) / (r * r));
    for (const radius of [0.13, 0.25, 0.37, 0.49, 0.6]) {
      const pts = Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return new Vector3(
          Math.cos(a) * radius,
          y(radius),
          Math.sin(a) * radius,
        );
      });
      out.push(
        new TubeGeometry(new CatmullRomCurve3(pts), 64, 0.008, 5, false),
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const pts = Array.from({ length: 12 }, (_, j) => {
        const d = (j / 11) * r;
        return new Vector3(Math.cos(a) * d, y(d), Math.sin(a) * d);
      });
      out.push(
        new TubeGeometry(new CatmullRomCurve3(pts), 18, 0.008, 5, false),
      );
    }
    return out;
  }, [height]);
  useEffect(() => () => curves.forEach((g) => g.dispose()), [curves]);
  return (
    <group name="Concave black woven nest net">
      {curves.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial color={C.colors.net} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};
export const NestSwing = ({
  data,
  wood,
  grain,
  riderSeconds,
}: {
  data: NeighborhoodData;
  wood: DataTexture;
  grain: DataTexture;
  riderSeconds?: number;
}) => {
  const model = useMemo(() => nestSwingLayout(data), [data]);
  const bench = useMemo(() => nestSwingBench(data), [data]);
  const retaining = useMemo(() => nestSandboxBorderGeometry(data), [data]);
  const sand = useMemo(
    () => schoolSandGeometry(data, schoolSandPatches().slice(2, 4)),
    [data],
  );
  useEffect(() => () => sand.dispose(), [sand]);
  useEffect(() => () => retaining.dispose(), [retaining]);
  return (
    <group name="Small sand area with north-south timber nest swing; travel east-west">
      <group name="Wooden bench facing north into the schoolyard">
        {bench.map((box, i) => (
          <mesh key={i} position={box.position} castShadow receiveShadow>
            <boxGeometry args={box.scale} />
            <meshStandardMaterial
              color={box.color}
              roughness={box.material === "wood" ? 0.9 : 0.7}
              bumpMap={box.material === "wood" ? wood : undefined}
              bumpScale={0.002}
            />
          </mesh>
        ))}
      </group>
      <mesh
        geometry={sand}
        receiveShadow
        castShadow
        name="Sculpted swing and companion sandbox sand"
      >
        <meshStandardMaterial
          vertexColors
          bumpMap={grain}
          bumpScale={0.007}
          roughness={1}
        />
      </mesh>
      {[...model.wood, ...model.edging].map((b, i) => (
        <Bar key={i} {...b} wood={wood} />
      ))}
      <mesh
        name="Solid terrain-following timber retaining skirts below the round edging"
        geometry={retaining}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#887252"
          roughness={0.94}
          bumpMap={wood}
          bumpScale={0.003}
        />
      </mesh>
      <group
        position={[C.center[0], model.beamY - 0.1, C.center[1]]}
        rotation={[
          0,
          0,
          riderSeconds === undefined
            ? 0
            : schoolSwingPendulum(riderSeconds).angle,
        ]}
      >
        <group position={[-C.center[0], -(model.beamY - 0.1), -C.center[1]]}>
          {model.red.map((b, i) => (
            <Bar key={i} {...b} />
          ))}
          {model.chains.map((b, i) => (
            <Bar key={i} {...b} />
          ))}
          <group position={[C.center[0], 0, C.center[1]]}>
            <mesh
              position={[0, model.base + C.seatHeight, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
              receiveShadow
            >
              <torusGeometry args={[C.basketRadius, 0.047, 12, 64]} />
              <meshStandardMaterial
                color={C.colors.blue}
                roughness={0.9}
                bumpMap={grain}
                bumpScale={0.003}
              />
            </mesh>
            <Web height={model.base + C.seatHeight} />
            {riderSeconds === undefined ? null : (
              <SchoolSwingRider data={data} seconds={riderSeconds} />
            )}
          </group>
        </group>
      </group>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[
            C.center[0] - 0.125,
            model.beamY - 0.02,
            C.center[1] + (s * C.frameSpan) / 2,
          ]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.028, 0.028, 0.02, 10]} />
          <meshStandardMaterial
            color="#454a46"
            roughness={0.65}
            metalness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
};
