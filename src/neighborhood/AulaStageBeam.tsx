import { useMemo, useRef, useLayoutEffect, type RefObject } from "react";
import {
  Object3D,
  Quaternion,
  Vector3,
  Color,
  DoubleSide,
  AdditiveBlending,
  type Mesh,
  type SkinnedMesh,
} from "three";
import { stageBeamOcclusion } from "./stageBeamOcclusion";
import type { aulaStageBeams } from "./aulaStageLightingLayout";

/** Layer 1 excludes theatrical light/shafts from cubemap probes. A finite,
 * narrow cone supplies real stage illumination plus translucent haze. */
export const AulaStageBeam = ({
  beam,
  occluder,
}: {
  beam: ReturnType<typeof aulaStageBeams>[number];
  occluder?: RefObject<SkinnedMesh | null>;
}) => {
  const target = useMemo(() => new Object3D(), []);
  const shaft = useRef<Mesh>(null);
  useLayoutEffect(() => {
    if (!shaft.current) return;
    const mesh = shaft.current;
    mesh.parent!.updateWorldMatrix(true, false);
    const length = occluder?.current
      ? stageBeamOcclusion(beam, occluder.current, mesh.parent!.matrixWorld)
      : beam.length;
    mesh.position.copy(beam.source).addScaledVector(beam.direction, length / 2);
    mesh.scale.set(
      Math.tan(beam.angle) * length,
      length,
      Math.tan(beam.angle) * length,
    );
    mesh.userData.occlusionDistance = length;
  }, [beam, occluder]);
  const q = new Quaternion().setFromUnitVectors(
    new Vector3(0, -1, 0),
    beam.direction,
  );
  return (
    <group name="Moving stage projector with posed-mesh beam occlusion">
      <primitive object={target} position={beam.target} />
      <group position={beam.source} quaternion={q}>
        <mesh castShadow>
          <cylinderGeometry args={[0.092, 0.105, 0.25, 12]} />
          <meshStandardMaterial
            color="#252b2a"
            roughness={0.38}
            metalness={0.55}
          />
        </mesh>
        <mesh position={[0, -0.126, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.078, 20]} />
          <meshBasicMaterial
            color={beam.color}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>
      <spotLight
        position={beam.source}
        target={target}
        color={beam.color}
        intensity={85}
        angle={beam.angle}
        penumbra={0.8}
        distance={beam.length * 1.35}
        decay={2}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.00005}
        onUpdate={(o) => o.layers.set(1)}
      />
      <mesh
        ref={shaft}
        position={beam.source
          .clone()
          .addScaledVector(beam.direction, beam.length / 2)}
        quaternion={new Quaternion().setFromUnitVectors(
          new Vector3(0, 1, 0),
          beam.direction,
        )}
        onUpdate={(o) => o.layers.set(1)}
        renderOrder={3}
      >
        <cylinderGeometry args={[1, 0, 1, 32, 1, true]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={DoubleSide}
          blending={AdditiveBlending}
          uniforms={{ tint: { value: new Color(beam.color) } }}
          vertexShader={`varying vec2 v;varying vec3 n;varying vec3 eye;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);eye=-p.xyz;gl_Position=projectionMatrix*p;}`}
          fragmentShader={`uniform vec3 tint;varying vec2 v;varying vec3 n;varying vec3 eye;void main(){float edge=pow(abs(dot(normalize(n),normalize(eye))),.75);float a=.13*edge*smoothstep(0.,.09,1.-v.y)*smoothstep(0.,.12,v.y);gl_FragColor=vec4(tint,a);}`}
        />
      </mesh>
    </group>
  );
};
