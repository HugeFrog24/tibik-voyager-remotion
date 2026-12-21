import type { FC } from "react";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FrogVoyagerScene, type FrogVoyagerProps } from "./FrogVoyagerScene";
import { IDENTITY_CLOSE_END, IDENTITY_CLOSE_START, PASS_COUNT, PASS_DURATION, POV_PASS, SECOND_MACRO_END, SECOND_MACRO_START } from "./flightPath";
import { TechnicalCameraHUD } from "./TechnicalCameraHUD";
import { VhsPlaybackOverlay } from "./VhsPlaybackOverlay";

/** Layered shutter samples avoid intermittent blank WebGL captures in HTML-in-canvas blur. */
export const FrogVoyagerMotionBlurScene: FC<FrogVoyagerProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // A shutter exposure must never blend two different shots across a hard cut.
  const nearCut = [...Array.from({ length: PASS_COUNT - 1 }, (_, index) => (index + 1) * PASS_DURATION * fps), IDENTITY_CLOSE_START * fps, IDENTITY_CLOSE_END * fps, SECOND_MACRO_START * fps, SECOND_MACRO_END * fps]
    .some((cutFrame) => Math.abs(frame - cutFrame) <= 1);

  const isRecordedPov = props.cameraYaw === undefined && frame >= POV_PASS * PASS_DURATION * fps;
  return <AbsoluteFill>
    {nearCut ? <FrogVoyagerScene {...props} showHud={false} /> :
      <CameraMotionBlur samples={5} shutterAngle={300}>
        <FrogVoyagerScene {...props} showHud={false} />
      </CameraMotionBlur>}
    {isRecordedPov ? <TechnicalCameraHUD /> : null}
    {isRecordedPov ? <VhsPlaybackOverlay /> : null}
  </AbsoluteFill>;
};
