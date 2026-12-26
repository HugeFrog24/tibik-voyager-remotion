import { useCurrentFrame, useVideoConfig } from "remotion";
import { Clawd } from "../characters/Clawd";
import { CLASSROOM_CLAWD as seat } from "./classroomClawdLayout";

/** Desk-local placement; this same actor appears in the film and inspections. */
export const ClassroomClawd = () => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <group
      position={[seat.seatOffset, seat.seatTop, 0]}
      rotation={[0, seat.yaw, 0]}
    >
      <Clawd
        pose="seated"
        timeSeconds={frame / fps}
        armRestHeight={seat.armRestHeight}
      />
    </group>
  );
};
