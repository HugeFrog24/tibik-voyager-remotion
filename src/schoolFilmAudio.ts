export const SCHOOL_PLACEHOLDER_AUDIO = {
  file: "audio/school-opening-placeholder.wav",
  gain: 0.32,
  fadeIn: 0.5,
  fadeOut: 0.5,
} as const;
export const schoolAudioGain = (seconds: number, duration: number) => {
  const a = SCHOOL_PLACEHOLDER_AUDIO;
  return (
    a.gain *
    Math.max(
      0,
      Math.min(1, seconds / a.fadeIn, (duration - seconds) / a.fadeOut),
    )
  );
};
