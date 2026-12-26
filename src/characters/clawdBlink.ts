import { easeUnit } from "../easing.ts";

/** Indexed fixed-seed eyelid schedule, independent of render order and Tibik's
 * blink phase. Variable 3–5.6s intervals, 70ms close / 30ms hold / 130ms open. */
export const clawdBlink = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  let start = 1.05,
    seed = 0xc1a0d;
  while (start <= seconds) {
    const age = seconds - start;
    if (age <= 0.23) {
      if (age < 0.07) return easeUnit(age / 0.07);
      if (age < 0.1) return 1;
      return 1 - easeUnit((age - 0.1) / 0.13);
    }
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    start += 3 + (seed / 0x100000000) * 2.6;
  }
  return 0;
};
