import { Track, useVideoConfig } from "remotion";
import {
  SchoolAfternoonEstablishShot,
  SchoolFilmAudio,
} from "./SchoolMovieTimeline";
import { SchoolAulaShot, SchoolAulaBalconyShot } from "./SchoolAulaShot";
import { SocialSafeArea } from "../SocialSafeArea";
import { SchoolGymShot } from "./SchoolGymShot";
import { SchoolSwingShot } from "./SchoolSwingShot";
import { SchoolCourtyardFlybyShot } from "./SchoolCourtyardFlybyShot";
import { SchoolSportsShot } from "./SchoolSportsShot";
import { SchoolDepartureShot } from "./SchoolDepartureShot";
import { SchoolKatharinenCornerShot } from "./SchoolKatharinenCornerShot";
import { SchoolDrumShot } from "./SchoolDrumShot";

/** Part 2: the authored afternoon school, courtyard and sports-field scenes. */
export const SchoolAfternoonTimeline = ({
  showSafeArea = false,
  includeAudio = true,
}: {
  showSafeArea?: boolean;
  includeAudio?: boolean;
}) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {includeAudio ? <SchoolFilmAudio part={2} /> : null}
      <Track name="Part 2 — afternoon school life">
        <SchoolAfternoonEstablishShot
          name="01 · Afternoon north entrance — 13:00"
          showAttribution={false}
          from={0}
          durationInFrames={2 * fps}
        />
        <SchoolAulaShot
          name="02 · Aula dining to performance stage — lunch at 13:00"
          showAttribution={false}
          from={2 * fps}
          durationInFrames={8 * fps}
        />
        <SchoolAulaBalconyShot
          name="03 · Aula balcony — stage view at 13:20"
          showAttribution={false}
          from={10 * fps}
          durationInFrames={4 * fps}
        />
        <SchoolGymShot
          name="04 · Turnhalle interior pan — seventh lesson at 13:30"
          showAttribution={false}
          playBell={false}
          from={14 * fps}
          durationInFrames={6 * fps}
        />
        <SchoolSwingShot
          name="05 · Courtyard nest swing — 15:10"
          showAttribution={false}
          from={20 * fps}
          durationInFrames={8 * fps}
        />
        <SchoolDrumShot
          name="06 · Courtyard hand drum — 15:20"
          showAttribution={false}
          playDrum={false}
          from={28 * fps}
          durationInFrames={4 * fps}
        />
        <SchoolCourtyardFlybyShot
          name="07 · South courtyard crane flyby — 15:25"
          showAttribution={false}
          from={32 * fps}
          durationInFrames={5 * fps}
        />
        <SchoolSportsShot
          name="08 · East exit POV — Sportplatz at 15:30"
          showAttribution={false}
          from={37 * fps}
          durationInFrames={5 * fps}
        />
        <SchoolDepartureShot
          name="09 · West courtyard departure — 15:40"
          showAttribution={false}
          from={42 * fps}
          durationInFrames={6 * fps}
        />
        <SchoolKatharinenCornerShot
          name="10 · Katharinen southeast corner — 15:41"
          showAttribution={false}
          from={48 * fps}
          durationInFrames={5 * fps}
        />
      </Track>
      {showSafeArea ? <SocialSafeArea /> : null}
    </>
  );
};
