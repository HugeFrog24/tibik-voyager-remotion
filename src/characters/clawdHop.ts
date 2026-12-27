import { ballisticJumpHeight } from "../earthPhysics.ts";
import { clawdBounce, CLAWD_JUMP_AIRTIME } from "./clawdBounce.ts";

/** Stable non-cardinal turns; landing headings accumulate, never snap/reset. */
const clawdTurnAmount = (index: number, seed = 3) => {
  const n = Math.sin((index + 1) * 127.1 + seed * 311.7) * 43758.5453;
  return (0.9 + 3.1 * (n - Math.floor(n))) * (index % 5 === 3 ? -1 : 1);
};

/** Bounded scatter, with no repeated destination, cardinal grid or tiny steps.
 * A rejection sequence is indexed from the hop/attempt, never playback history. */
const landingPoints = (count: number, seed: number) => {
  const points: [number, number][] = [[0, 0]];
  const sample = (i: number, attempt: number, salt: number) => {
    const n =
      Math.sin((i + 1) * 127.1 + (seed * 13 + attempt * 7 + salt) * 311.7) *
      43758.5453;
    return n - Math.floor(n);
  };
  for (let i = 0; i < count; i++) {
    const previous = points.at(-1)!;
    for (let attempt = 0; attempt < 64; attempt++) {
      const angle = sample(i, attempt, 2) * Math.PI * 2;
      const radius = 0.34 + 0.3 * sample(i, attempt, 8);
      const next: [number, number] = [
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
      ];
      const distance = Math.hypot(next[0] - previous[0], next[1] - previous[1]);
      if (
        distance < 0.32 ||
        distance > 1.1 ||
        points.some((p) => Math.hypot(p[0] - next[0], p[1] - next[1]) < 0.16)
      )
        continue;
      points.push(next);
      break;
    }
    if (points.length !== i + 2)
      throw new Error(
        "Unable to place Clawd landing inside its clear hop zone",
      );
  }
  return points;
};

/** Same Earth gravity for court and yard. Ground may vary with the rotated
 * footprint: interpolate launch/landing datums, preserving y''=-9.81 in flight.
 */
export const clawdHopPose = (
  seconds: number,
  beats: readonly number[],
  groundAtYaw: (yaw: number, x: number, z: number) => number,
  { airtime = CLAWD_JUMP_AIRTIME, seed = 3, initialYaw = 0 } = {},
) => {
  const index = beats.reduce((index, t, i) => (t <= seconds ? i : index), -1);
  const before =
    initialYaw +
    beats
      .slice(0, Math.max(0, index))
      .reduce((a, _, i) => a + clawdTurnAmount(i, seed), 0);
  const start = index < 0 ? initialYaw : before;
  const end = index < 0 ? initialYaw : start + clawdTurnAmount(index, seed);
  const elapsed =
    index < 0 ? 0 : Math.max(0, Math.min(airtime, seconds - beats[index]));
  const u = elapsed / airtime,
    ease = u ** 3 * (10 - 15 * u + 6 * u * u);
  const yaw = start + (end - start) * ease;
  const hop = ballisticJumpHeight(elapsed, airtime);
  const landings = landingPoints(beats.length, seed);
  const from = landings[Math.max(0, index)],
    to = landings[Math.max(0, index + 1)];
  const x = from[0] * (1 - u) + to[0] * u,
    z = from[1] * (1 - u) + to[1] * u;
  const base =
    groundAtYaw(start, ...from) * (1 - u) + groundAtYaw(end, ...to) * u;
  return {
    x,
    z,
    yaw,
    hop,
    height: base + hop,
    airborne: elapsed > 0 && elapsed < airtime,
    startYaw: start,
    endYaw: end,
    bounce: clawdBounce(seconds, beats, airtime),
  };
};
