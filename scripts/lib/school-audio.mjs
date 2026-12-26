import {
  SCHOOL_PLACEHOLDER_AUDIO,
  schoolBellEnvelope,
} from "../../src/schoolFilmAudio.ts";
import { SCHOOL_BELL_DURATION_SECONDS } from "../../src/neighborhood/schoolBellSchedule.ts";

/** Local audio time, before the ring is delayed to its timeline position. */
export const schoolBellEndFilter = (at, duration) => {
  const available = duration - at,
    fade = schoolBellEnvelope(available).fadeOut;
  return fade ? `,afade=t=out:st=${available - fade}:d=${fade}` : "";
};

/** Sample-addressed FFmpeg envelope using Studio's exact shared duck parameters. */
export const schoolBellDuckExpression = (bells) => {
  const d = SCHOOL_PLACEHOLDER_AUDIO.bellDuck;
  return bells.reduce(
    (expression, at) =>
      `min(${expression},${d.gain}+${1 - d.gain}*max(0,min(1,max((${at}-t)/${d.attack},(t-${at + SCHOOL_BELL_DURATION_SECONDS})/${d.release}))))`,
    "1",
  );
};
