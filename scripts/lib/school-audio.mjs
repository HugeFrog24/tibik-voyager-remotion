import {
  SCHOOL_PLACEHOLDER_AUDIO,
  schoolBellEnvelope,
} from "../../src/schoolFilmAudio.ts";
import { SCHOOL_BELL_DURATION_SECONDS } from "../../src/neighborhood/schoolBellSchedule.ts";
import { SCHOOL_DRUM_SOUND } from "../../src/schoolDrumBeats.ts";

export const schoolDrumMixFilters = (hits, duration, inputStart = 0) =>
  hits.map((at, i) => {
    const available = duration - at,
      fade =
        available < SCHOOL_DRUM_SOUND.seconds ? Math.min(0.1, available) : 0;
    const end = fade ? `,afade=t=out:st=${available - fade}:d=${fade}` : "";
    return `[${inputStart + i}:a]asetpts=PTS-STARTPTS,volume=${SCHOOL_DRUM_SOUND.gain}${end},adelay=${Math.round(at * 1000)}:all=1[drum${i}]`;
  });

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
