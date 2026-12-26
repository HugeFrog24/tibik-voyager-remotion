import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="sports">
    <HalleNeighborhoodScene
      sportsShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={90}
      altitude={1.62}
      distance={45}
      orbit={false}
      focusX={72}
      focusZ={8}
      targetHeight={9}
      fieldOfView={78}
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
