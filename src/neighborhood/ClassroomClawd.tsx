import { useCurrentFrame, useVideoConfig } from "remotion";
import { Clawd } from "../characters/Clawd";
import { CLASSROOM_CLAWD as seat } from "./classroomClawdLayout";
import { Quaternion, Vector3 } from "three";
import { classroomClawdTeaching } from "./classroomClawdTeachingLayout";
import type { ClassroomRegistration } from "./classroomLayout";

/** Desk-local placement; this same actor appears in the film and inspections. */
export const ClassroomClawd = ({
  room,
  animate = false,
}: {
  room: ClassroomRegistration;
  animate?: boolean;
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  const teaching = classroomClawdTeaching(room, animate ? frame / fps : 0);
  const direction = teaching.tip.clone().sub(teaching.end);
  return (
    <group
      position={[seat.seatOffset, seat.seatTop, 0]}
      rotation={[0, seat.yaw, 0]}
    >
      <Clawd
        pose="seated"
        breathStrength={4.5}
        timeSeconds={frame / fps}
        armRestHeight={seat.armRestHeight}
        armTargets={teaching.armTargets}
      >
        <mesh
          name="Yellow teacher pointer — locked through Clawd's grip"
          position={teaching.tip.clone().add(teaching.end).multiplyScalar(0.5)}
          quaternion={new Quaternion().setFromUnitVectors(
            new Vector3(0, 1, 0),
            direction.clone().normalize(),
          )}
          castShadow
        >
          <cylinderGeometry args={[0.011, 0.012, direction.length(), 12]} />
          <meshStandardMaterial color="#ffdc08" roughness={0.55} />
        </mesh>
        <mesh position={teaching.tip}>
          <sphereGeometry args={[0.014, 12, 8]} />
          <meshStandardMaterial color="#574926" roughness={0.8} />
        </mesh>
      </Clawd>
    </group>
  );
};
