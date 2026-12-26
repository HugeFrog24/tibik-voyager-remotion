import { useEffect, useLayoutEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { DoubleSide, PlaneGeometry, MeshPhysicalMaterial } from "three";
import { GLASS_MATERIAL } from "./glassMaterials";
import { useSchoolStoryTime } from "./SchoolStoryTime";
import {
  AQUARIUM,
  AQUARIUM_PLANTS,
  AQUARIUM_FISH_COLORS,
  aquariumFishPose,
  aquariumBubbles,
  aquariumWaterHeight,
} from "./aquariumLayout";

const WaterSurface = ({ seconds }: { seconds: number }) => {
  const { material, time } = useMemo(() => {
    const time = { value: 0 },
      material = new MeshPhysicalMaterial({
        color: "#8dcac5",
        roughness: 0.13,
        metalness: 0.03,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        side: DoubleSide,
        clearcoat: 1,
      });
    material.userData.reflectionSurface = true;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.aquariumTime = time;
      shader.vertexShader =
        "varying vec2 aquariumUV;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\naquariumUV = uv;",
        );
      shader.fragmentShader =
        "uniform float aquariumTime; varying vec2 aquariumUV;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\nfloat glint = pow(0.5 + 0.5 * sin(aquariumUV.x * 32.0 + aquariumUV.y * 46.0 - aquariumTime * 2.2), 16.0); diffuseColor.rgb *= 0.96 + 0.08 * glint;",
        );
    };
    material.customProgramCacheKey = () => "aquarium-water-v1";
    return { material, time };
  }, []);
  const geometry = useMemo(
    () => new PlaneGeometry(0.51, 1.53, 16, 56).rotateX(-Math.PI / 2),
    [],
  );
  useLayoutEffect(() => {
    time.value = seconds;
    const p = geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      p.setY(i, aquariumWaterHeight(p.getX(i), p.getZ(i), seconds));
    p.needsUpdate = true;
    geometry.computeVertexNormals();
  }, [geometry, seconds, time]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      name="Frame-addressed rippling water surface"
    />
  );
};

const Fish = ({ id, seconds }: { id: number; seconds: number }) => {
  const p = aquariumFishPose(id, seconds),
    color = AQUARIUM_FISH_COLORS[id % AQUARIUM_FISH_COLORS.length];
  return (
    <group
      name={`Swimming fish ${id + 1}`}
      position={p.position}
      rotation={[0, p.yaw, 0]}
    >
      <mesh scale={[0.024, 0.027, 0.059]} castShadow>
        <sphereGeometry args={[1, 20, 12]} />
        <meshStandardMaterial color={color} roughness={0.38} envMapIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.059]} scale={[0.008, 0.01, 0.014]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={color} roughness={0.38} envMapIntensity={0.35} />
      </mesh>
      <group position={[0, 0, -0.062]} rotation={[0, p.tail, 0]}>
        <mesh
          position={[0, 0, -0.025]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.8, 1, 1]}
        >
          <coneGeometry args={[0.025, 0.05, 3]} />
          <meshStandardMaterial
            color={color}
            side={DoubleSide}
            envMapIntensity={0.35}
            roughness={0.43}
          />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.022, 0.008, 0.035]}>
            <sphereGeometry args={[0.005, 12, 8]} />
            <meshStandardMaterial color="#172b2c" roughness={0.2} />
          </mesh>
          <mesh
            position={[side * 0.019, -0.007, 0.005]}
            rotation={[
              0,
              side * (0.6 + 0.12 * Math.sin(seconds * 9 + id)),
              side * 0.5,
            ]}
            scale={[0.01, 0.005, 0.018]}
          >
            <sphereGeometry args={[1, 10, 6]} />
            <meshStandardMaterial
              color={color}
              envMapIntensity={0.35}
              transparent
              opacity={0.7}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.023, -0.009]} scale={[0.004, 0.011, 0.027]}>
        <sphereGeometry args={[1, 10, 6]} />
        <meshStandardMaterial color={color} envMapIntensity={0.35} />
      </mesh>
    </group>
  );
};

const Plants = ({ seconds }: { seconds: number }) => (
  <group name="Rooted coral ornaments and aquatic flowers — rear planting zone">
    {AQUARIUM_PLANTS.map((p) => (
      <group key={p.id} position={[p.x, p.bottom, p.z]}>
        <mesh position={[0, 0.009, 0]} scale={[0.027, 0.012, 0.024]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#8b8b73" roughness={0.95} />
        </mesh>
        {p.kind === "coral" ? (
          <group>
            <mesh position={[0, p.height * 0.44, 0]}>
              <cylinderGeometry args={[0.006, 0.011, p.height * 0.85, 10]} />
              <meshStandardMaterial color={p.color} roughness={0.7} />
            </mesh>
            {[-1, 1].flatMap((side) =>
              [0, 1, 2].map((n) => (
                <group key={`${side}-${n}`}>
                  <mesh
                    position={[
                      side * 0.014,
                      p.height * (0.3 + n * 0.19),
                      0.008 * Math.sin(n + p.id),
                    ]}
                    rotation={[0, 0, -side * 0.58]}
                  >
                    <cylinderGeometry args={[0.005, 0.008, 0.052, 8]} />
                    <meshStandardMaterial color={p.color} roughness={0.7} />
                  </mesh>
                  <mesh
                    position={[
                      side * 0.028,
                      p.height * (0.3 + n * 0.19) + 0.02,
                      0.008 * Math.sin(n + p.id),
                    ]}
                  >
                    <sphereGeometry args={[0.009, 10, 6]} />
                    <meshStandardMaterial color={p.color} roughness={0.65} />
                  </mesh>
                </group>
              )),
            )}
          </group>
        ) : (
          <group>
            <mesh position={[0, p.height * 0.36, 0]}>
              <cylinderGeometry args={[0.003, 0.005, p.height * 0.72, 8]} />
              <meshStandardMaterial color="#4a8f69" roughness={0.7} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.013, p.height * 0.36, 0]}
                rotation={[0, 0, side * 0.55]}
                scale={[0.009, 0.025, 0.004]}
              >
                <sphereGeometry args={[1, 10, 6]} />
                <meshStandardMaterial color="#638e5b" />
              </mesh>
            ))}
            <group
              position={[
                0.003 * Math.sin(seconds * 1.6 + p.id),
                p.height * 0.79,
                0,
              ]}
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <mesh
                  key={n}
                  position={[
                    0.022 * Math.cos((n * Math.PI) / 3),
                    0,
                    0.022 * Math.sin((n * Math.PI) / 3),
                  ]}
                  rotation={[0, (-n * Math.PI) / 3, 0]}
                  scale={[0.019, 0.007, 0.012]}
                >
                  <sphereGeometry args={[1, 12, 8]} />
                  <meshStandardMaterial color={p.color} roughness={0.55} />
                </mesh>
              ))}
              <mesh position={[0, 0.006, 0]}>
                <sphereGeometry args={[0.011, 12, 8]} />
                <meshStandardMaterial color="#d8ab42" roughness={0.6} />
              </mesh>
            </group>
          </group>
        )}
      </group>
    ))}
  </group>
);

/** One animated tank shared by hallway inspections and the scheduled movie. */
export const SchoolAquarium = ({ x, z }: { x: number; z: number }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    story = useSchoolStoryTime();
  const seconds = frame / fps + (story?.animationOffset ?? 0);
  return (
    <group
      name="Living aquarium in timber display cabinet"
      position={[x, 0, z]}
    >
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.76, 1.65]} />
        <meshStandardMaterial color="#9e7d4d" roughness={0.65} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.298, 0.42, s * 0.405]}>
          <boxGeometry args={[0.018, 0.58, 0.76]} />
          <meshStandardMaterial color="#ad8c57" roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0.318, 0.46, 0]}>
        <boxGeometry args={[0.027, 0.16, 0.025]} />
        <meshStandardMaterial
          color="#c3cdc5"
          metalness={0.75}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 1.025, 0]}>
        <boxGeometry args={[0.55, 0.5, 1.57]} />
        <meshPhysicalMaterial
          {...GLASS_MATERIAL}
          color="#b9e2dd"
          roughness={0.08}
          transmission={0}
          transparent
          opacity={0.18}
          depthWrite={false}
          userData={{ reflectionSurface: true }}
          thickness={0.007}
        />
      </mesh>
      <mesh position={[0, 1.01, 0]}>
        <boxGeometry args={[0.51, 0.44, 1.53]} />
        <meshPhysicalMaterial
          color="#7bcbc2"
          transparent
          opacity={0.055}
          roughness={0.18}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0.795, 0]} receiveShadow>
        <boxGeometry args={[0.51, 0.035, 1.53]} />
        <meshStandardMaterial color="#cbb782" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.765, 0]} castShadow>
        <boxGeometry args={[0.61, 0.045, 1.69]} />
        <meshStandardMaterial color="#4c6060" roughness={0.45} />
      </mesh>
      <group name="Open top rim exposes the water surface">
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.292, 1.29, 0]}>
              <boxGeometry args={[0.026, 0.045, 1.69]} />
              <meshStandardMaterial color="#4c6060" roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.29, s * 0.825]}>
              <boxGeometry args={[0.61, 0.045, 0.04]} />
              <meshStandardMaterial color="#4c6060" roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>
      <WaterSurface seconds={seconds} />
      <group name="Soft expanding ripples above both aerators">
        {[-1, 1].flatMap((side) =>
          [0, 1, 2].map((n) => {
            const phase = (((seconds * 0.6 + n / 3) % 1) + 1) % 1,
              z = side * 0.7;
            return (
              <mesh
                key={`${side}-${n}`}
                position={[
                  -0.09,
                  aquariumWaterHeight(-0.09, z, seconds) + 0.0007,
                  z,
                ]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <torusGeometry args={[0.008 + 0.048 * phase, 0.0008, 6, 40]} />
                <meshStandardMaterial
                  color="#d2fff5"
                  transparent
                  opacity={0.3 * Math.min(1, phase * 10) * (1 - phase)}
                  depthWrite={false}
                  roughness={0.2}
                />
              </mesh>
            );
          }),
        )}
      </group>
      <Plants seconds={seconds} />
      {Array.from({ length: 8 }, (_, id) => (
        <Fish key={id} id={id} seconds={seconds} />
      ))}
      <group name="Two aerator bubble columns">
        {aquariumBubbles(seconds).map((b) => (
          <mesh key={b.id} position={b.position}>
            <sphereGeometry args={[b.radius, 10, 8]} />
            <meshPhysicalMaterial
              color="#e7ffff"
              transparent
              opacity={b.opacity}
              depthWrite={false}
              roughness={0.08}
              clearcoat={1}
              userData={{ reflectionSurface: true }}
            />
          </mesh>
        ))}
      </group>
      <mesh position={[-0.09, AQUARIUM.gravelTop + 0.009, 0.7]}>
        <boxGeometry args={[0.018, 0.014, 0.06]} />
        <meshStandardMaterial color="#5a6860" />
      </mesh>
      <mesh position={[-0.09, AQUARIUM.gravelTop + 0.009, -0.7]}>
        <boxGeometry args={[0.018, 0.014, 0.06]} />
        <meshStandardMaterial color="#5a6860" />
      </mesh>
      <pointLight
        position={[0, 1.25, 0]}
        intensity={0.8}
        distance={1.6}
        color="#d8f6e5"
        decay={2}
      />
    </group>
  );
};
