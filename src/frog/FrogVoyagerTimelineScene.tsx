import {
  Html5Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FrogVoyagerScene, type FrogVoyagerProps } from "./FrogVoyagerScene";
import { FrogVoyagerMotionBlurScene } from "./FrogVoyagerMotionBlurScene";

const ThemeMusic = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const fadeInEnd = Math.round(1.5 * fps);
  const fadeOutStart = durationInFrames - Math.round(2.5 * fps);

  return (
    <Html5Audio
      src={staticFile("audio/theme.mp3")}
      volume={interpolate(
        frame,
        [0, fadeInEnd, fadeOutStart, durationInFrames - 1],
        [0, 0.65, 0.65, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      )}
    />
  );
};

export const FrogVoyagerTimelineScene = (props: FrogVoyagerProps) => (
  <>
    <FrogVoyagerScene {...props} />
    <ThemeMusic />
  </>
);

export const FrogVoyagerMotionBlurTimelineScene = (props: FrogVoyagerProps) => (
  <>
    <FrogVoyagerMotionBlurScene {...props} />
    <ThemeMusic />
  </>
);
