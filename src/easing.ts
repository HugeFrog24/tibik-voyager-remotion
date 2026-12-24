/** Clamped cubic easing shared by deterministic animation and optical weights. */
export const easeUnit = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
export const smoothstep = (start: number, end: number, value: number) =>
  easeUnit((value - start) / (end - start));
