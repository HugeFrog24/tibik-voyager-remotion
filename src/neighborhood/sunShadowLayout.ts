/** Tight inspection coverage avoids spreading 4096 texels across 760 metres. */
export const sunShadowLayout = (distance: number, hallway = false) => {
  const radius = hallway ? 35 : Math.max(35, Math.min(380, distance * 1.05));
  return { radius, mapSize: 4096, normalBias: 0.018, bias: -0.000015, far: 1400,
    texelMeters: radius * 2 / 4096 };
};
