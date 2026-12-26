import { useMemo } from "react";
import {
  schoolFilmBellEvents,
  schoolFilmShot,
  type SchoolFilmPart,
} from "./schoolFilmSchedule";
import { SchoolClassroomPOVShot } from "./SchoolClassroomPOVShot";
import { SchoolDrumAudio } from "./SchoolDrumAudio";
import { SchoolAquariumShot } from "./SchoolAquariumShot";
import { SchoolScheduledBells } from "./SchoolScheduledBells";
import { SchoolClassroomDoorShot } from "./SchoolClassroomDoorShot";
import {
  Html5Audio,
  Interactive,
  staticFile,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SchoolStoryTime } from "./SchoolStoryTime";
import { schoolAudioGain, SCHOOL_PLACEHOLDER_AUDIO } from "../schoolFilmAudio";
import { SCHOOL_THEME_AUDIO, schoolThemeMix } from "../schoolThemeAudio";
import { HalleNeighborhoodScene } from "./HalleNeighborhoodScene";
import type { SchoolArrivalSettings } from "./schoolArrivalLayout";
import { SocialSafeArea } from "../SocialSafeArea";

const ArrivalInner = ({
  frogScale,
  craneHeight,
  orbitDegrees,
  showAttribution = true,
}: SchoolArrivalSettings & { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="arrival">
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
  </SchoolStoryTime>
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
      default: 4.8,
      min: 4,
      max: 10,
      step: 0.1,
      description: "Final camera height above the courtyard, metres",
    },
    orbitDegrees: {
      type: "number",
      hiddenFromList: false,
      default: 60,
      min: 20,
      max: 90,
      step: 1,
      description: "Rear following arc in degrees",
    },
  },
});

const EstablishInner = ({
  showAttribution = true,
  afternoon = false,
}: {
  showAttribution?: boolean;
  afternoon?: boolean;
}) => (
  <SchoolStoryTime shot={afternoon ? "afternoon-establish" : "establish"}>
    <HalleNeighborhoodScene
      establishShot={afternoon ? "afternoon" : true}
      showAttribution={showAttribution}
      socialSafeFrame
      azimuth={179}
      altitude={14.2}
      distance={28}
      orbit={false}
      focusX={9.03}
      focusZ={-26.5}
      targetHeight={12.35}
      fieldOfView={62}
      showTrees={true}
      showLabels={false}
    />
  </SchoolStoryTime>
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

const AfternoonEstablishInner = ({
  showAttribution = true,
}: {
  showAttribution?: boolean;
}) => <EstablishInner afternoon showAttribution={showAttribution} />;
/** A distinct connection keeps Studio drill-down on the afternoon clock/angle. */
export const SchoolAfternoonEstablishShot = Interactive.create({
  Component: AfternoonEstablishInner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
  },
});

export const SchoolFilmAudio = ({ part = 1 }: { part?: SchoolFilmPart }) => {
  const frame = useCurrentFrame(),
    { fps, durationInFrames } = useVideoConfig();
  const music = schoolThemeMix(part);
  const bells = useMemo(
    () =>
      schoolFilmBellEvents(fps, durationInFrames, part).map(
        (e) => e.frame / fps,
      ),
    [fps, durationInFrames, part],
  );
  return (
    <>
      <Track name="School theme — music-only final mix">
        <Html5Audio
          src={staticFile(music.file)}
          durationInFrames={durationInFrames}
          muted={!SCHOOL_THEME_AUDIO.enabled}
          volume={music.gain}
        />
      </Track>
      <Track name="School day — continuous placeholder ambience">
        <Html5Audio
          muted={SCHOOL_THEME_AUDIO.enabled}
          src={staticFile(
            part === 2
              ? SCHOOL_PLACEHOLDER_AUDIO.afternoonFile
              : SCHOOL_PLACEHOLDER_AUDIO.file,
          )}
          volume={schoolAudioGain(frame / fps, durationInFrames / fps, bells)}
        />
      </Track>
      <Track name="School bells — authored lesson signals">
        <SchoolScheduledBells part={part} muted={SCHOOL_THEME_AUDIO.enabled} />
      </Track>
      <SchoolDrumAudio part={part} muted={SCHOOL_THEME_AUDIO.enabled} />
    </>
  );
};

/** Part 1: 32.5 seconds after the shorter walking opening hook. */
export const SchoolMovieTimeline = ({
  showSafeArea = false,
  includeAudio = true,
}: {
  showSafeArea?: boolean;
  includeAudio?: boolean;
}) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {includeAudio ? <SchoolFilmAudio /> : null}
      <Track name="School film — shots">
        <SchoolEstablishShot
          name="01 · North school facade — establishment"
          showAttribution={false}
          from={0}
          durationInFrames={schoolFilmShot("establish").seconds * fps}
        />
        <SchoolArrivalShot
          name="02 · West courtyard arrival — continuous aerial descent and rear follow"
          showAttribution={false}
          from={schoolFilmShot("arrival").at * fps}
          durationInFrames={10 * fps}
          frogScale={0.27}
          craneHeight={4.8}
          orbitDegrees={60}
        />
        <SchoolClassroomDoorShot
          name="03 · Classroom east stair landing — room 306"
          from={schoolFilmShot("door").at * fps}
          durationInFrames={3 * fps}
          inspection={false}
          showAttribution={false}
        />
        <SchoolClassroomPOVShot
          name="04 · Classroom seated POV — first lesson at 07:30"
          from={schoolFilmShot("classroom").at * fps}
          durationInFrames={9 * fps}
          showArms={true}
          playBell={false}
          showAttribution={false}
        />
        <SchoolAquariumShot
          name="05 · Aquarium and Braille alphabet — 08:15 break"
          from={schoolFilmShot("aquarium").at * fps}
          durationInFrames={9 * fps}
          showAttribution={false}
        />
      </Track>
      {showSafeArea ? <SocialSafeArea /> : null}
    </>
  );
};
