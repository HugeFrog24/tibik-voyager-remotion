/** One event list drives the hand, dance accents, Studio playback and chunk export. */
export const SCHOOL_DRUM_HITS = [9, 28, 49, 68, 88, 109].map(
  (frame) => frame / 30,
);

export const schoolDrumDance = (seconds: number) => {
  let pulse = 0,
    sway = 0,
    kneeDip = 0;
  SCHOOL_DRUM_HITS.forEach((hit, i) => {
    const accent = Math.exp(-(((seconds - hit) / 0.13) ** 2));
    pulse += accent;
    sway += (i % 2 ? -1 : 1) * accent;
    // Indexed variation, independent of playback order. Unequal dip depths and
    // small timing offsets keep the knees from repeating an identical squat.
    const sample = Math.sin((i + 1) * 127.1 + 41 * 311.7) * 43758.5453;
    const variation = sample - Math.floor(sample);
    const center = hit + 0.045 + 0.06 * variation;
    kneeDip +=
      (0.018 + 0.036 * variation) *
      Math.exp(-(((seconds - center) / (0.15 + 0.045 * variation)) ** 2));
  });
  // Continuous rocking between impacts, rather than a brief head pulse that
  // spends most of each beat upright. The phase is anchored to the audio hits.
  let beat = 0;
  SCHOOL_DRUM_HITS.forEach((hit, i) => {
    if (hit <= seconds) beat = i;
  });
  const interval =
    beat < SCHOOL_DRUM_HITS.length - 1
      ? SCHOOL_DRUM_HITS[beat + 1] - SCHOOL_DRUM_HITS[beat]
      : SCHOOL_DRUM_HITS[beat] - SCHOOL_DRUM_HITS[beat - 1];
  const phase = beat + (seconds - SCHOOL_DRUM_HITS[beat]) / interval;
  return {
    hipOffset: [0.075 * sway, -0.024 - 0.028 * pulse - kneeDip, 0] as const,
    // Lean with the lateral weight shift: +Z roll would send the upper body
    // the other way, cancelling the head tilt and pushing the hem off the knee.
    hipRoll: -0.1 * sway,
    headNod: 0.14 + 0.16 * (0.5 + 0.5 * Math.cos(2 * Math.PI * phase)),
    headTilt: -0.18 * Math.cos(Math.PI * phase),
  };
};
export const SCHOOL_DRUM_SOUND = {
  file: "audio/school-courtyard-hand-drum.wav",
  seconds: 1.082,
  gain: 0.55,
};
export const schoolDrumVolume = (
  localSeconds: number,
  availableSeconds: number,
) => {
  const fade =
    availableSeconds < SCHOOL_DRUM_SOUND.seconds
      ? Math.min(0.1, availableSeconds)
      : 0;
  return (
    SCHOOL_DRUM_SOUND.gain *
    (fade
      ? Math.max(0, Math.min(1, (availableSeconds - localSeconds) / fade))
      : 1)
  );
};
