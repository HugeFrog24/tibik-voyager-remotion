import { useCurrentFrame, useVideoConfig } from "remotion";
import { PlushFrogRig } from "../frog/PlushFrogRig";
import { horizontalBasisRotation } from "./sceneGeometry";
import { aulaDiningFrogPose } from "./aulaDiningFrogPose";
import type { AulaRegistration } from "./aulaLayout";
import { useSchoolStoryTime } from "./SchoolStoryTime";

export const AulaDiningFrog = ({ room }: { room: AulaRegistration }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  const story = useSchoolStoryTime();
  const seconds = frame / fps + (story?.animationOffset ?? 3);
  const p = aulaDiningFrogPose(room, seconds);
  return (
    <group
      position={room.origin}
      quaternion={horizontalBasisRotation(room.east, room.south)}
    >
      <group
        name="Tibik — relaxed at the near Aula dining table"
        position={p.position}
        quaternion={p.rotation}
        scale={p.scale}
      >
        <PlushFrogRig
          timeSeconds={seconds}
          seated
          targets={p.targets}
          handRotations={p.handRotations}
          footRotations={p.footRotations}
          settling={false}
        />
      </group>
    </group>
  );
};
