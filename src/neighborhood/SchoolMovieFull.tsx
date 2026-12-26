import {
  Html5Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
} from "remotion";
import { SchoolMovieTimeline } from "./SchoolMovieTimeline";
import { SchoolAfternoonTimeline } from "./SchoolAfternoonTimeline";
import {
  SCHOOL_THEME_AUDIO,
  SCHOOL_FULL_THEME_AUDIO as music,
} from "../schoolThemeAudio";
import { SocialSafeArea } from "../SocialSafeArea";
/** One 85.5s film. Sequence-local clocks/cameras retain their existing schedules;
 * one continuous source runs through the morning-to-afternoon edit. */
export const SchoolMovieFull = ({
  showSafeArea = false,
}: {
  showSafeArea?: boolean;
}) => {
  const frame = useCurrentFrame(),
    { fps, durationInFrames } = useVideoConfig();
  return (
    <>
      <Html5Audio
        src={staticFile(music.file)}
        muted={!SCHOOL_THEME_AUDIO.enabled}
        durationInFrames={durationInFrames}
        volume={interpolate(
          frame,
          [
            0,
            music.fadeIn * fps,
            durationInFrames - music.fadeOut * fps,
            durationInFrames,
          ],
          [0, music.gain, music.gain, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )}
      />
      <Sequence
        durationInFrames={32.5 * fps}
        name="Morning — arrival, classroom and aquarium"
      >
        <SchoolMovieTimeline includeAudio={!SCHOOL_THEME_AUDIO.enabled} />
      </Sequence>
      <Sequence
        from={32.5 * fps}
        durationInFrames={53 * fps}
        name="Afternoon — Aula, courtyard and departure"
      >
        <SchoolAfternoonTimeline includeAudio={!SCHOOL_THEME_AUDIO.enabled} />
      </Sequence>
      {showSafeArea ? <SocialSafeArea /> : null}
    </>
  );
};
