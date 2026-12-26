import {
  Html5Audio,
  Sequence,
  Track,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  SCHOOL_DRUM_HITS,
  SCHOOL_DRUM_SOUND,
  schoolDrumVolume,
} from "../schoolDrumBeats";
import { schoolFilmShot, type SchoolFilmPart } from "./schoolFilmSchedule";

const Hit = ({ available, muted }: { available: number; muted: boolean }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <Html5Audio
      muted={muted}
      src={staticFile(SCHOOL_DRUM_SOUND.file)}
      volume={schoolDrumVolume(frame / fps, available)}
    />
  );
};
export const SchoolDrumAudio = ({
  part = 2,
  standalone = false,
  muted = false,
}: {
  part?: SchoolFilmPart;
  standalone?: boolean;
  muted?: boolean;
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (part !== 2) return null;
  const offset = standalone ? 0 : schoolFilmShot("drum").at;
  return (
    <>
      {SCHOOL_DRUM_HITS.map((hit, i) => {
        const from = Math.round((offset + hit) * fps);
        return from >= durationInFrames ? null : (
          <Track key={i} name={`Hand drum · decay ${i + 1}`}>
            <Sequence
              from={from}
              durationInFrames={Math.ceil(SCHOOL_DRUM_SOUND.seconds * fps)}
              name={`Hand drum · strike ${i + 1}`}
            >
              <Hit available={(durationInFrames - from) / fps} muted={muted} />
            </Sequence>
          </Track>
        );
      })}
    </>
  );
};
