import { PlushFrogRig } from "../frog/PlushFrogRig";
import type { NeighborhoodData } from "./neighborhoodData";
import { schoolSwingPose } from "./schoolSwingMotion";

/** Mounted inside the basket's single suspension transform. */
export const SchoolSwingRider = ({
  data,
  seconds,
}: {
  data: NeighborhoodData;
  seconds: number;
}) => {
  const pose = schoolSwingPose(data, seconds);
  return (
    <group
      name="Tibik — seated with planted feet and sling contacts"
      position={[pose.body.x, pose.base + pose.body.y, pose.body.z]}
      quaternion={pose.bodyRotation}
      scale={pose.scale}
    >
      <PlushFrogRig
        timeSeconds={seconds}
        seated
        targets={pose.targets}
        handRotations={pose.handRotations}
        footRotations={pose.footRotations}
        settling={false}
      />
    </group>
  );
};
