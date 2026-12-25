import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { PlushFrogRig } from "../frog/PlushFrogRig";
import { planPlushWalk, plushWalkPose } from "../frog/plushWalk";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  arrivalWalkSettings,
  schoolArrivalLayout,
  type SchoolArrivalSettings,
} from "./schoolArrivalLayout";

/** One deterministic actor template; its generated limbs are not separate clips. */
export const SchoolArrivalFrog = ({
  data,
  settings,
}: {
  data: NeighborhoodData;
  settings: SchoolArrivalSettings;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const plan = useMemo(() => {
    const layout = schoolArrivalLayout(data);
    return planPlushWalk(
      layout.path,
      layout.ground,
      arrivalWalkSettings(settings.frogScale),
    );
  }, [data, settings.frogScale]);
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
