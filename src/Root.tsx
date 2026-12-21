import { Composition, type CalculateMetadataFunction } from "remotion";
import { Movie, type MovieProps } from "./Movie";
import { VoyagerScene, type VoyagerProps } from "./VoyagerScene";
import { FrogRigScene, type FrogRigSceneProps } from "./frog/FrogRigScene";
import { type FrogVoyagerProps } from "./frog/FrogVoyagerScene";
import { FrogVoyagerMotionBlurTimelineScene, FrogVoyagerTimelineScene } from "./frog/FrogVoyagerTimelineScene";
import { FrogVoyagerPortraitSafeAreaScene } from "./frog/FrogVoyagerPortraitSafeAreaScene";
import { VastSpaceStudyScene, type VastSpaceStudyProps } from "./frog/VastSpaceStudyScene";
import { FLIGHT_DURATION } from "./frog/flightPath";

type OutputSettings = Pick<
  VoyagerProps,
  "outputWidth" | "outputHeight" | "outputFps"
>;

const outputMetadata = (props: OutputSettings) => {
  const { outputWidth, outputHeight, outputFps } = props;
  if (
    ![outputWidth, outputHeight, outputFps].every(
      (value) => Number.isFinite(value) && value > 0,
    )
  ) {
    throw new Error(
      "Output width, height, and FPS must be positive finite numbers.",
    );
  }
  const fps = outputFps;
  return {
    width: Math.max(2, Math.round(outputWidth / 2) * 2),
    height: Math.max(2, Math.round(outputHeight / 2) * 2),
    fps,
    durationInFrames: Math.ceil(8 * fps),
  };
};

const calculateMetadata: CalculateMetadataFunction<MovieProps> = ({ props }) =>
  outputMetadata(props);

const calculateVoyagerMetadata: CalculateMetadataFunction<VoyagerProps> = ({
  props,
}) => outputMetadata(props);

const calculateFrogMetadata: CalculateMetadataFunction<FrogRigSceneProps> = ({
  props,
}) => outputMetadata(props);

const calculateFrogVoyagerMetadata: CalculateMetadataFunction<FrogVoyagerProps> = ({
  props,
}) => ({ ...outputMetadata(props), durationInFrames: Math.ceil(FLIGHT_DURATION * props.outputFps) });

const calculateVastSpaceMetadata: CalculateMetadataFunction<VastSpaceStudyProps> = ({
  props,
}) => ({ ...outputMetadata(props), durationInFrames: Math.ceil(FLIGHT_DURATION * props.outputFps) });

export const RemotionRoot = () => (
  <>
    {(["quiet-void", "remote-galaxy", "stellar-drift"] as const).map((design) => <Composition
      key={design}
      id={`VastSpace${design === "quiet-void" ? "QuietVoid" : design === "remote-galaxy" ? "RemoteGalaxy" : "StellarDrift"}`}
      component={VastSpaceStudyScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateVastSpaceMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
        design,
      }}
    />)}
    <Composition
      id="FrogVoyagerPortraitSafeArea"
      component={FrogVoyagerPortraitSafeAreaScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyagerPortraitMotionBlur"
      component={FrogVoyagerMotionBlurTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyagerPortrait"
      component={FrogVoyagerTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyagerMotionBlur"
      component={FrogVoyagerMotionBlurTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyager"
      component={FrogVoyagerTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="PlushFrogRig"
      component={FrogRigScene}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateFrogMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        pose: "wave",
        showRibbon: true,
      }}
    />
    <Composition
      id="Voyager1"
      component={VoyagerScene}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateVoyagerMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        showCaption: true,
      }}
    />
    <Composition
      id="ImpactStudy"
      component={Movie}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateMetadata}
      defaultProps={{
        title: "MOTION\nHAS MASS",
        subtitle: "A PHYSICS-AWARE 3D FILM",
        gravity: 9.81,
        restitution: 0.72,
        friction: 0.38,
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
      }}
    />
  </>
);
