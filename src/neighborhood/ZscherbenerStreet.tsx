import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Color,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { easternStreetLamps } from "./zscherbenerEastStreetLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import {
  streetLampsLayout,
  zscherbenerStreetPaint,
} from "./zscherbenerStreetLayout";

export const StreetLamp = ({
  lamp,
  night,
}: {
  lamp: ReturnType<typeof streetLampsLayout>[number];
  night: number;
}) => {
  const { height: h, arm, kind } = lamp;
  const short = kind !== "street",
    stem = h - (short ? 0.15 : 0.6),
    green = kind === "old-green";
  const resources = useMemo(() => {
    const neck = new TubeGeometry(
      new CatmullRomCurve3(
        [
          new Vector3(0, stem - 0.2, 0),
          new Vector3(0, h - 0.3, 0),
          new Vector3(0, h - 0.03, short ? 0.13 : 0.45),
          new Vector3(0, h, arm),
        ],
        false,
        "centripetal",
      ),
      24,
      short ? 0.027 : 0.048,
      8,
      false,
    );
    return { neck };
  }, [h, arm, stem, short]);
  useEffect(() => () => resources.neck.dispose(), [resources]);
  const housing = green ? "#636b60" : "#a4aaa6",
    pole = green ? "#646f58" : short ? "#c8d0c6" : "#959f9c";
  const headLength = short ? 0.58 : 0.9,
    headWidth = short ? 0.32 : 0.39;
  return (
    <group
      position={lamp.position}
      rotation={[0, lamp.yaw, 0]}
      name={`Street View lamp — ${lamp.id}`}
    >
      <mesh position={[0, stem / 2 - 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry
          args={[short ? 0.035 : 0.065, short ? 0.055 : 0.115, stem, 12]}
        />
        <meshStandardMaterial color={pole} roughness={0.63} metalness={0.48} />
      </mesh>
      <mesh geometry={resources.neck} castShadow>
        <meshStandardMaterial color={pole} roughness={0.57} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.67, -(short ? 0.052 : 0.108)]} castShadow>
        <boxGeometry args={[short ? 0.06 : 0.12, 0.4, 0.018]} />
        <meshStandardMaterial
          color={green ? "#78806b" : "#aab0a6"}
          roughness={0.7}
          metalness={0.35}
        />
      </mesh>
      <mesh
        position={[0, h + 0.025, arm + headLength * 0.28]}
        scale={[headWidth / 2, 0.13, headLength / 2]}
        castShadow
      >
        <sphereGeometry args={[1, 16, 8]} />
        <meshStandardMaterial
          color={housing}
          roughness={0.6}
          metalness={0.42}
        />
      </mesh>
      <mesh position={[0, h - 0.065, arm + headLength * 0.28]}>
        <boxGeometry args={[headWidth * 0.83, 0.045, headLength * 0.83]} />
        <meshStandardMaterial
          color="#dedbc9"
          emissive="#ffe2a9"
          emissiveIntensity={night * 2.6}
          roughness={0.47}
        />
      </mesh>
    </group>
  );
};

/** Survey-generated fixtures share the existing ThreeCanvas and atmosphere.
 * Night pools are an interpreted diffuse approximation, not photometric data. */
export const ZscherbenerStreet = ({
  data,
  sunAltitude = 30,
}: {
  data: NeighborhoodData;
  sunAltitude?: number;
}) => {
  const lamps = useMemo(() => [...streetLampsLayout(data), ...easternStreetLamps(data)], [data]);
  const paint = useMemo(
    () =>
      groundSurfaceGeometry(
        data,
        zscherbenerStreetPaint().map((p) => ({
          polygon: p.polygon,
          color: p.kind === "center" ? "#c9c8b9" : "#ddd9c8",
          pitch: [1000, 1000] as const,
          gap: 0,
        })),
        0.008,
      ),
    [data],
  );
  useEffect(() => () => paint.dispose(), [paint]);
  const night = Math.max(0, Math.min(1, (2 - sunAltitude) / 7));
  // One local ground shader avoids adding light loops to every building and leaf
  // material. Its inputs depend only on source positions and absolute sun state.
  const pools = useMemo(() => {
    const centers = lamps.map(
      (l) =>
        new Vector2(
          l.center[0] + l.toward[0] * (l.arm + 0.25),
          l.center[1] + l.toward[1] * (l.arm + 0.25),
        ),
    );
    const radii = lamps.map((l) => (l.kind === "street" ? 7.4 : 4.2));
    const geometry = groundSurfaceGeometry(
      data,
      centers.map((c, i) => ({
        polygon: Array.from(
          { length: 20 },
          (_, n) =>
            [
              c.x + Math.cos((n * Math.PI) / 10) * radii[i],
              c.y + Math.sin((n * Math.PI) / 10) * radii[i],
            ] as [number, number],
        ),
        color: "white",
        pitch: [1000, 1000] as const,
        gap: 0,
      })),
      0.013,
    );
    return { geometry, centers, radii };
  }, [data, lamps]);
  useEffect(() => () => pools.geometry.dispose(), [pools]);
  return (
    <group name="Zscherbener 12–15 — curb-registered lamps and street paint">
      <mesh geometry={paint} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.98} />
      </mesh>
      {lamps.map((l) => (
        <StreetLamp key={l.id} lamp={l} night={night} />
      ))}
      {night > 0.001 ? (
        <mesh geometry={pools.geometry} renderOrder={2}>
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            uniforms={{
              night: { value: night },
              centers: { value: pools.centers },
              radii: { value: pools.radii },
              tint: { value: new Color("#ffdb9e") },
            }}
            vertexShader={`varying vec2 groundXZ; void main(){groundXZ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
            fragmentShader={`uniform float night; uniform vec2 centers[${lamps.length}]; uniform float radii[${lamps.length}]; uniform vec3 tint; varying vec2 groundXZ;
          void main(){float strength=0.;for(int i=0;i<${lamps.length};i++){float d=distance(groundXZ,centers[i])/radii[i];strength=max(strength,pow(max(0.,1.-d*d),2.));}
          gl_FragColor=vec4(tint,night*.22*strength);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`}
          />
        </mesh>
      ) : null}
    </group>
  );
};
