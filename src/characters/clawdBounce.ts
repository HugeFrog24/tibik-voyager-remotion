import { CLAWD, type ClawdPoint } from "./clawdLayout.ts";

/** World-time flight budget: enough clearance after deformation at both scene scales. */
export const CLAWD_JUMP_AIRTIME = 0.58;

const smooth = (value: number) => {
  const u = Math.max(0, Math.min(1, value));
  return u ** 3 * (10 - 15 * u + 6 * u * u);
};
export type ClawdBounce = {
  vertical: number;
  horizontal: number;
  release: number;
  lift: number;
};

/** One compression shared by landing, waiting and the next wind-up. No second
 * ground pulse. The torso keeps its ballistic centre while the silhouette
 * changes; horizontal axes compensate volume. All values derive from beat time. */
export const clawdBounce = (
  seconds: number,
  beats: readonly number[],
  airtime = CLAWD_JUMP_AIRTIME,
): ClawdBounce => {
  const index = beats.reduce((a, beat, i) => (beat <= seconds ? i : a), -1);
  const compressed = 0.78;
  if (!beats.length) return { vertical: 1, horizontal: 1, release: 0, lift: 0 };
  if (index < 0) {
    const start = Math.max(0, beats[0] - 0.22);
    const vertical =
      1 -
      (1 - compressed) *
        smooth((seconds - start) / Math.max(0.001, beats[0] - start));
    return {
      vertical,
      horizontal: 1 / Math.sqrt(vertical),
      release: 0,
      lift: 0,
    };
  }
  const phase = Math.max(0, Math.min(1, (seconds - beats[index]) / airtime));
  const stretch = smooth(phase / 0.3) * smooth((1 - phase) / 0.3);
  const amplitude = Math.min(0.42, 0.42 * (airtime / 0.46) ** 2);
  const vertical = compressed + amplitude * stretch;
  return {
    vertical,
    horizontal: 1 / Math.sqrt(vertical),
    release: stretch,
    lift: (CLAWD.legLength + CLAWD.height / 2) * (compressed - vertical),
  };
};

/** Foot contact vertices stay fixed in X/Z throughout the grounded hold. Higher
 * leg vertices follow the torso; the same actual geometry casts the shadow. */
export const clawdBounceLegPoint = (
  p: ClawdPoint,
  shape: ClawdBounce,
): ClawdPoint => {
  const aboveSole = smooth(p[1] / CLAWD.legLength);
  const influence = aboveSole + (1 - aboveSole) * shape.release;
  const horizontal = 1 + (shape.horizontal - 1) * influence;
  return [
    p[0] * horizontal,
    p[1] * shape.vertical + shape.lift,
    p[2] * horizontal,
  ];
};
