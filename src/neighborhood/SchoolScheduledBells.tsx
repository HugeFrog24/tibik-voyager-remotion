import {
  Html5Audio,
  Sequence,
  staticFile,
  useVideoConfig,
  useCurrentFrame,
} from "remotion";
import {
  schoolFilmBellEvents,
  type SchoolFilmPart,
} from "./schoolFilmSchedule";
import { SCHOOL_BELL_DURATION_SECONDS } from "./schoolBellSchedule";
import { schoolBellEnvelope } from "../schoolFilmAudio";

const BellAudio = ({
  availableSeconds,
  muted,
}: {
  availableSeconds: number;
  muted: boolean;
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <Html5Audio
      muted={muted}
      src={staticFile("neighborhood/halle-oebisfelder/school-bell.wav")}
      volume={schoolBellEnvelope(availableSeconds).gain(frame / fps)}
    />
  );
};

/** Both the full film and standalone shots use the same event planner. */
export const SchoolScheduledBells = ({
  offsetSeconds = 0,
  part = 1,
  muted = false,
}: {
  offsetSeconds?: number;
  part?: SchoolFilmPart;
  muted?: boolean;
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
            <BellAudio
              muted={muted}
              availableSeconds={(durationInFrames - e.frame + offset) / fps}
            />
          </Sequence>
        ))}
    </>
  );
};
