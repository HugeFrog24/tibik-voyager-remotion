import { SCHOOL_BELL_DURATION_SECONDS } from "./neighborhood/schoolBellSchedule.ts";

export const SCHOOL_PLACEHOLDER_AUDIO = {
  file: "audio/school-opening-placeholder.wav",
  gain: 0.32,
  fadeIn: 0.5,
  fadeOut: 0.5,
  bellDuck: { gain: 0.15, attack: 0.25, release: 0.35 },
} as const;
const BELL_DUCK = SCHOOL_PLACEHOLDER_AUDIO.bellDuck;
/** Preserve the original bell level; smoothly make room in the ambience bed. */
const bellDuckGain = (seconds: number, bells: readonly number[]) =>
  bells.reduce(
    (gain, at) =>
      Math.min(
        gain,
        BELL_DUCK.gain +
          (1 - BELL_DUCK.gain) *
            Math.max(
              0,
              Math.min(
                1,
                Math.max(
                  (at - seconds) / BELL_DUCK.attack,
                  (seconds - at - SCHOOL_BELL_DURATION_SECONDS) /
                    BELL_DUCK.release,
                ),
              ),
            ),
      ),
    1,
  );

export const schoolAudioGain = (
  seconds: number,
  duration: number,
  bells: readonly number[] = [],
) => {
  const a = SCHOOL_PLACEHOLDER_AUDIO;
  return (
    a.gain *
    bellDuckGain(seconds, bells) *
    Math.max(
      0,
      Math.min(1, seconds / a.fadeIn, (duration - seconds) / a.fadeOut),
    )
  );
};
