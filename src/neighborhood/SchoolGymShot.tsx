import { Interactive } from "remotion";
import { SchoolGymScene } from "./SchoolGymScene";
import { SchoolStoryTime } from "./SchoolStoryTime";
import { SchoolScheduledBells } from "./SchoolScheduledBells";
import { schoolFilmShot } from "./schoolFilmSchedule";
import { SchoolShotCredits } from "./SchoolShotCredits";

const Inner = ({
  showAttribution = true,
  playBell = true,
}: {
  showAttribution?: boolean;
  playBell?: boolean;
}) => (
  <SchoolStoryTime shot="gym">
    <SchoolGymScene view="north" lightsOn showLegend={false} movieShot />
    {playBell ? (
      <SchoolScheduledBells part={2} offsetSeconds={schoolFilmShot("gym").at} />
    ) : null}
    {showAttribution ? <SchoolShotCredits /> : null}
  </SchoolStoryTime>
);
export const SchoolGymShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
    playBell: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Scheduled 13:30 bell for standalone playback",
    },
  },
});
