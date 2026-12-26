import { useMemo } from "react";
import { PlushWalkingFrog } from "../frog/PlushWalkingFrog";
import { planPlushWalk } from "../frog/plushWalk";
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
  const plan = useMemo(() => {
    const layout = schoolArrivalLayout(data);
    return planPlushWalk(
      layout.path,
      layout.ground,
      arrivalWalkSettings(settings.frogScale),
    );
  }, [data, settings.frogScale]);
  return <PlushWalkingFrog plan={plan} />;
};
