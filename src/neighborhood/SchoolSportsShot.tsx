import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="sports">
    <HalleNeighborhoodScene
      sportsShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={125}
      altitude={32}
      distance={65}
      orbit={false}
      focusX={81}
      focusZ={0}
      targetHeight={9}
      fieldOfView={64}
      showTrees
      showLabels={false}
    />
  </SchoolStoryTime>
);
export const SchoolSportsShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
  },
});
