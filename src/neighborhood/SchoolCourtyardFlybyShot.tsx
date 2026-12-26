import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="courtyard">
    <HalleNeighborhoodScene
      courtyardShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={0}
      altitude={35}
      distance={60}
      orbit={false}
      focusX={0}
      focusZ={28}
      targetHeight={10}
      fieldOfView={78}
      showTrees
      showLabels={false}
    />
  </SchoolStoryTime>
);
export const SchoolCourtyardFlybyShot = Interactive.create({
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
