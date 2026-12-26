import { useCurrentFrame, useVideoConfig } from "remotion";
import { PlushFrogRig } from "./PlushFrogRig";
import { plushWalkPose, type PlushWalkPlan } from "./plushWalk";

/** Shared rendered walk: world anchors drive the same rig in either school shot. */
export const PlushWalkingFrog = ({ plan }: { plan: PlushWalkPlan }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pose = plushWalkPose(plan, frame / fps);
  return (
    <group
      name="Voyager plush frog — grounded courtyard walk"
      position={pose.position}
      quaternion={pose.rotation}
      scale={pose.scale}
    >
      <PlushFrogRig
        timeSeconds={frame / fps}
        targets={pose.targets}
        footRotations={pose.footRotations}
        settling={false}
      />
    </group>
  );
};
