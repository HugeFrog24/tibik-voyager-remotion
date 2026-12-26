import { useCurrentFrame, useVideoConfig } from "remotion";
import { CapeStudent } from "../characters/CapeStudent";
import { CLASSROOM_CAPE_STUDENT as seat } from "./classroomCapeStudentLayout";

export const ClassroomCapeStudent = ({ headYaw }: { headYaw: number }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <group
      position={[seat.seatOffset, 0, seat.seatSide]}
      rotation={[0, seat.yaw, 0]}
    >
      <CapeStudent
        seated
        seatHeight={seat.seatTop}
        breathStrength={4.5}
        timeSeconds={frame / fps}
        headYaw={headYaw}
      />
    </group>
  );
};
