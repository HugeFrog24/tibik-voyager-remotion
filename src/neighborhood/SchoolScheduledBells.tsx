import { Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import {
  schoolFilmBellEvents,
  type SchoolFilmPart,
} from "./schoolFilmSchedule";
import { SCHOOL_BELL_DURATION_SECONDS } from "./schoolBellSchedule";

/** Both the full film and standalone shots use the same event planner. */
export const SchoolScheduledBells = ({
  offsetSeconds = 0,
  part = 1,
}: {
  offsetSeconds?: number;
  part?: SchoolFilmPart;
}) => {
  const { fps, durationInFrames } = useVideoConfig(),
    offset = Math.round(offsetSeconds * fps);
  return (
    <>
      {schoolFilmBellEvents(fps, offset + durationInFrames, part)
        .filter((e) => e.frame >= offset)
        .map((e) => (
          <Sequence
            key={`${e.day}-${e.time}`}
            from={e.frame - offset}
            durationInFrames={Math.ceil(SCHOOL_BELL_DURATION_SECONDS * fps)}
            name={`School bell · ${e.time}`}
          >
            <Html5Audio
              src={staticFile("neighborhood/halle-oebisfelder/school-bell.wav")}
              volume={1}
            />
          </Sequence>
        ))}
    </>
  );
};
