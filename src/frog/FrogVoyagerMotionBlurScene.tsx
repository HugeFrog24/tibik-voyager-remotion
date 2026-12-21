import type { FC } from "react";
import { HtmlInCanvasMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FrogVoyagerScene, type FrogVoyagerProps } from "./FrogVoyagerScene";
import { PASS_COUNT, PASS_DURATION, POV_PASS } from "./flightPath";
import { TechnicalCameraHUD } from "./TechnicalCameraHUD";
import { VhsPlaybackOverlay } from "./VhsPlaybackOverlay";

/** Official fractional-frame shutter blur, kept separate for inexpensive editing. */
export const FrogVoyagerMotionBlurScene: FC<FrogVoyagerProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  // A shutter exposure must never blend two different shots across a hard cut.
  const nearCut = Array.from({ length: PASS_COUNT - 1 }, (_, index) => (index + 1) * PASS_DURATION * fps)
    .some((cutFrame) => Math.abs(frame - cutFrame) <= 1);

  const isRecordedPov = props.cameraYaw === undefined && frame >= POV_PASS * PASS_DURATION * fps;
  return <AbsoluteFill>
    <HtmlInCanvasMotionBlur
      width={width}
      height={height}
      samples={4}
      shutterAngle={180}
      disabled={nearCut}
      disabledInPreview
    >
      <FrogVoyagerScene {...props} showHud={false} />
    </HtmlInCanvasMotionBlur>
    {isRecordedPov ? <TechnicalCameraHUD /> : null}
    {isRecordedPov ? <VhsPlaybackOverlay /> : null}
  </AbsoluteFill>;
};
