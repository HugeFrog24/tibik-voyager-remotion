import { SCHOOL_PLACEHOLDER_AUDIO } from "../../src/schoolFilmAudio.ts";
import { SCHOOL_BELL_DURATION_SECONDS } from "../../src/neighborhood/schoolBellSchedule.ts";

/** Sample-addressed FFmpeg envelope using Studio's exact shared duck parameters. */
export const schoolBellDuckExpression = (bells) => {
  const d = SCHOOL_PLACEHOLDER_AUDIO.bellDuck;
  return bells.reduce(
    (expression, at) =>
      `min(${expression},${d.gain}+${1 - d.gain}*max(0,min(1,max((${at}-t)/${d.attack},(t-${at + SCHOOL_BELL_DURATION_SECONDS})/${d.release}))))`,
    "1",
  );
};
