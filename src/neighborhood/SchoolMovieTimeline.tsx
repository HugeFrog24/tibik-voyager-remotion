import { Interactive, Track, useVideoConfig } from "remotion";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import type { SchoolArrivalSettings } from "./schoolArrivalLayout";
import { SocialSafeArea } from "../SocialSafeArea";

const ArrivalInner = ({
  frogScale,
  craneHeight,
  orbitDegrees,
  showAttribution = true,
}: SchoolArrivalSettings & { showAttribution?: boolean }) => (
  <HalleNeighborhoodScene
    arrivalShot={{ frogScale, craneHeight, orbitDegrees }}
    showAttribution={showAttribution}
    socialSafeFrame
    azimuth={0}
    altitude={12}
    distance={20}
    orbit={false}
    focusX={-9}
    focusZ={13}
    targetHeight={9.1}
    fieldOfView={54}
    showTrees={true}
    showLabels={false}
  />
);

export const SchoolArrivalShot = Interactive.create({
  Component: ArrivalInner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      description: "Show source credits in the standalone inspection",
      hiddenFromList: false,
    },
    frogScale: {
      type: "number",
      hiddenFromList: false,
      default: 0.27,
      min: 0.22,
      max: 0.32,
      step: 0.01,
      description: "Plush frog scale in the metre-based school world",
    },
    craneHeight: {
      type: "number",
      hiddenFromList: false,
      default: 6.8,
      min: 4,
      max: 10,
      step: 0.1,
      description: "Final camera height above the courtyard, metres",
    },
    orbitDegrees: {
      type: "number",
      hiddenFromList: false,
      default: 240,
      min: 200,
      max: 260,
      step: 1,
      description: "Circling crane sweep in degrees",
    },
  },
});

const EstablishInner = ({
  showAttribution = true,
}: {
  showAttribution?: boolean;
}) => (
  <HalleNeighborhoodScene
    establishShot
    showAttribution={showAttribution}
    socialSafeFrame
    azimuth={179}
    altitude={14.2}
    distance={28}
    orbit={false}
    focusX={9.03}
    focusZ={-26.5}
    targetHeight={12.35}
    fieldOfView={54}
    showTrees={true}
    showLabels={false}
  />
);
export const SchoolEstablishShot = Interactive.create({
  Component: EstablishInner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      description: "Show source credits in the standalone inspection",
      hiddenFromList: false,
    },
  },
});

/** Opening assembly. The remaining 44 seconds of the proposed film are not yet authored. */
export const SchoolMovieTimeline = ({
  showSafeArea = false,
}: {
  showSafeArea?: boolean;
}) => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Track name="School film — shots">
        <SchoolEstablishShot
          name="01 · North school facade — establishment"
          showAttribution={false}
          from={0}
          durationInFrames={6 * fps}
        />
        <SchoolArrivalShot
          name="02 · West courtyard arrival — circling crane"
          showAttribution={false}
          from={6 * fps}
          durationInFrames={10 * fps}
          frogScale={0.27}
          craneHeight={6.8}
          orbitDegrees={240}
        />
      </Track>
      {showSafeArea ? <SocialSafeArea /> : null}
    </>
  );
};
