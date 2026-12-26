import { Track, useVideoConfig } from "remotion";
import {
  SchoolAfternoonEstablishShot,
  SchoolFilmAudio,
} from "./SchoolMovieTimeline";
import { SchoolAulaShot, SchoolAulaBalconyShot } from "./SchoolAulaShot";
import { SocialSafeArea } from "../SocialSafeArea";
import { SchoolGymShot } from "./SchoolGymShot";

/** Part 2 opening. Extend with the retained outdoor shots as authored. */
export const SchoolAfternoonTimeline = ({
  showSafeArea = false,
}: {
  showSafeArea?: boolean;
}) => {
  const { fps } = useVideoConfig();
  return (
    <>
      <SchoolFilmAudio part={2} />
      <Track name="Part 2 — afternoon school life">
        <SchoolAfternoonEstablishShot
          name="01 · Afternoon north entrance — 13:00"
          showAttribution={false}
          from={0}
          durationInFrames={3 * fps}
        />
        <SchoolAulaShot
          name="02 · Aula dining to performance stage — lunch at 13:00"
          showAttribution={false}
          from={3 * fps}
          durationInFrames={8 * fps}
        />
        <SchoolAulaBalconyShot
          name="03 · Aula balcony — stage view at 13:20"
          showAttribution={false}
          from={11 * fps}
          durationInFrames={4 * fps}
        />
        <SchoolGymShot
          name="04 · Turnhalle interior pan — seventh lesson at 13:30"
          showAttribution={false}
          playBell={false}
          from={15 * fps}
          durationInFrames={6 * fps}
        />
      </Track>
      {showSafeArea ? <SocialSafeArea /> : null}
    </>
  );
};
