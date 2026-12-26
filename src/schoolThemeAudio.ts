/** User-supplied music. The retained scene/SFX mix remains available
 * in the original part compositions when this switch is disabled. Prepared edits include their own gain/tails. */
export const SCHOOL_THEME_AUDIO = {
  enabled: true,
  file: "audio/school-theme.mp3",
  gain: 0.5,
};
export const SCHOOL_FULL_THEME_AUDIO = {
  file: SCHOOL_THEME_AUDIO.file,
  gain: SCHOOL_THEME_AUDIO.gain,
  fadeIn: 0.05,
  fadeOut: 2,
  sourceStart: 0,
};

/** Source seconds, not movie time. Part 2 opens with a new section's pickup,
 * rather than resuming the arbitrary old 0:34 split. Prepared tails fit the current separate timelines. */
const SCHOOL_THEME_CUES = {
  1: {
    file: "audio/school-theme-part1.wav",
    seconds: 32.5,
    sourceIn: 1.5,
    sourceOut: 33.2,
    sendSeconds: 0.38,
    rt60: 0.85,
  },
  2: {
    file: "audio/school-theme-part2.wav",
    seconds: 53,
    sourceIn: 51.58,
    sourceOut: 103.22,
    sendSeconds: 0.48,
    rt60: 1.25,
  },
} as const;

export const schoolThemeMix = (part: 1 | 2) => ({
  file: SCHOOL_THEME_CUES[part].file,
  gain: 1,
  fadeIn: 0,
  fadeOut: 0,
  sourceStart: 0,
  cue: SCHOOL_THEME_CUES[part],
});
