import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Ref } from "react";
import type { SkinnedMesh } from "three";
import { CapeStudent } from "../characters/CapeStudent";
import { aulaStagePerformerPose } from "./aulaStagePerformerLayout";
import type { AulaRegistration } from "./aulaLayout";
export const AulaStagePerformer = ({
  room,
  timeOffset,
  meshRef,
}: {
  room: AulaRegistration;
  timeOffset: number;
  meshRef: Ref<SkinnedMesh>;
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    seconds = timeOffset + frame / fps,
    p = aulaStagePerformerPose(room, seconds);
  return (
    <group
      name="Caped student briefing on the raised Aula stage"
      position={p.position}
      rotation={[0, p.yaw, 0]}
      scale={p.scale}
    >
      <CapeStudent
        timeSeconds={seconds}
        dance={p.dance}
        feet={p.feet}
        hands={p.hands}
        headYaw={p.headYaw}
        meshRef={meshRef}
      />
      <group
        name="Handheld microphone locked in the right glove"
        position={p.microphone.position}
        quaternion={p.microphone.rotation}
      >
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.013, 0.016, 0.18, 16]} />
          <meshStandardMaterial
            color="#242b32"
            roughness={0.34}
            metalness={0.55}
          />
        </mesh>
        <mesh position={[0, 0.135, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.03, 24, 16]} />
          <meshStandardMaterial
            color="#727a80"
            roughness={0.49}
            metalness={0.72}
          />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            position={[0, 0.115 + i * 0.01, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <torusGeometry
              args={[
                Math.sqrt(Math.max(0, 0.03 ** 2 - (i * 0.01 - 0.02) ** 2)),
                0.0012,
                4,
                24,
              ]}
            />
            <meshStandardMaterial color="#30373c" roughness={0.55} />
          </mesh>
        ))}
        <mesh position={[0, 0.102, 0]}>
          <cylinderGeometry args={[0.017, 0.017, 0.036, 16]} />
          <meshStandardMaterial
            color="#2b8aab"
            metalness={0.45}
            roughness={0.3}
          />
        </mesh>
      </group>
    </group>
  );
};
