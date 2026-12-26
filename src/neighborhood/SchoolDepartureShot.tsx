import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="departure">
    <HalleNeighborhoodScene
      departureShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={0}
      altitude={12}
      distance={25}
      orbit={false}
      focusX={-31.4}
      focusZ={-7.5}
      targetHeight={9.1}
      fieldOfView={64}
      showTrees
      showLabels={false}
    />
  </SchoolStoryTime>
);
export const SchoolDepartureShot = Interactive.create({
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
