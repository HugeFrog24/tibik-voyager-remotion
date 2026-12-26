import { Interactive } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import { SchoolStoryTime } from "./SchoolStoryTime";
import { SchoolDrumAudio } from "./SchoolDrumAudio";

const Inner = ({
  showAttribution = true,
  playDrum = true,
}: {
  showAttribution?: boolean;
  playDrum?: boolean;
}) => (
  <SchoolStoryTime shot="drum">
    {playDrum ? <SchoolDrumAudio standalone /> : null}
    <HalleNeighborhoodScene
      drumShot
      socialSafeFrame
      showAttribution={showAttribution}
      azimuth={0}
      altitude={12}
      distance={36}
      orbit={false}
      focusX={-23}
      focusZ={26}
      targetHeight={10}
      fieldOfView={54}
      showTrees
      showLabels={false}
    />
  </SchoolStoryTime>
);
export const SchoolDrumShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
    playDrum: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Synchronized hand drum hits in standalone playback",
    },
  },
});
