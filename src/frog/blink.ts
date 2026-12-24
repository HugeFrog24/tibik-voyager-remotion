import { FLIGHT_DURATION } from "./flightPath.ts";
import { easeUnit as ease } from "../easing.ts";

/** Fixed seed makes blink timing identical in Studio, stills, and video renders. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const BLINK_STARTS = (() => {
  const starts: number[] = [];
  let seed = 0x5eed1234;
  let seconds = 1.18;
  while (seconds < FLIGHT_DURATION) {
    starts.push(seconds);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    seconds += 3.1 + (seed / 0x100000000) * 2.6;
  }
  return starts;
})();

/** Close in 80 ms, pause for 30 ms, reopen over 130 ms. */
export const blinkAmount = (seconds: number) => {
  for (const start of BLINK_STARTS) {
    const elapsed = seconds - start;
    if (elapsed < 0 || elapsed > 0.24) continue;
    if (elapsed < 0.08) return ease(elapsed / 0.08);
    if (elapsed < 0.11) return 1;
    return 1 - ease((elapsed - 0.11) / 0.13);
  }
  return 0;
};
