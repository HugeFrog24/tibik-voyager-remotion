import { useCurrentFrame, useVideoConfig } from "remotion";
import { CapeStudent } from "../characters/CapeStudent";
import { Clawd } from "../characters/Clawd";
import { HandDrum } from "../characters/HandDrum";
import { DrumImpactPuffs } from "../characters/DrumImpactPuffs";
import { courtyardDrumPose } from "../characters/courtyardDrum";
import type { NeighborhoodData } from "./neighborhoodData";
import { schoolDrumLayout } from "./schoolDrumLayout";

export const SchoolCourtyardDrummer = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    seconds = frame / fps;
  const layout = schoolDrumLayout(data, seconds),
    pose = courtyardDrumPose(seconds);
  return (
    <>
      <group
        name="Clawd hopping and turning farther back on the right"
        position={layout.clawdPosition}
        rotation={[0, layout.clawdYaw, 0]}
      >
        <Clawd timeSeconds={seconds} scale={1.35} bounce={layout.clawdBounce} />
      </group>
      {
        <group
          name="Caped student playing a hand drum on the paved courtyard"
          position={layout.position}
          rotation={[0, layout.yaw, 0]}
        >
          <CapeStudent
            timeSeconds={seconds}
            hands={pose.hands}
            dance={pose.dance}
          />
          <group position={pose.carryPosition} quaternion={pose.carryRotation}>
            <HandDrum />
          </group>
          <DrumImpactPuffs seconds={seconds} />
        </group>
      }
    </>
  );
};
