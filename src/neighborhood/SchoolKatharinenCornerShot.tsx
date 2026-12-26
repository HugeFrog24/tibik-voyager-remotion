import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="katharinen-corner">
    <HalleNeighborhoodScene
      katharinenCornerShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={45}
      altitude={12}
      distance={35}
      orbit={false}
      focusX={-40}
      focusZ={-51.5}
      targetHeight={15}
      fieldOfView={66}
      showTrees
      showLabels={false}
    />
  </SchoolStoryTime>
);
export const SchoolKatharinenCornerShot = Interactive.create({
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
