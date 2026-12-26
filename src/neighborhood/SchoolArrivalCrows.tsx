import { useCurrentFrame, useVideoConfig } from "remotion";
import { Crow } from "../characters/Crow";
import { arrivalCrowLayout } from "./arrivalCrowLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import type { SchoolArrivalSettings } from "./schoolArrivalLayout";
export const SchoolArrivalCrows = ({
  data,
  settings,
}: {
  data: NeighborhoodData;
  settings: SchoolArrivalSettings;
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    seconds = frame / fps;
  return (
    <group name="Cloud-height crows crossing in different directions">
      {arrivalCrowLayout(data, settings, seconds).map((p, i) => (
        <group
          key={i}
          position={p.position}
          rotation={[p.pitch, p.yaw, p.roll, "YXZ"]}
        >
          <Crow
            seconds={seconds}
            phase={p.phase}
            wingbeat={p.wingbeat}
            scale={p.scale}
          />
        </group>
      ))}
    </group>
  );
};
