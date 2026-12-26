import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";
import { NEST_SWING } from "./nestSwingLayout";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="swing">
    <HalleNeighborhoodScene
      swingShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={0}
      altitude={12}
      distance={13}
      orbit={false}
      focusX={NEST_SWING.center[0]}
      focusZ={NEST_SWING.center[1]}
      targetHeight={10}
      fieldOfView={48}
      showTrees
      showLabels={false}
    />
  </SchoolStoryTime>
);
export const SchoolSwingShot = Interactive.create({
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
