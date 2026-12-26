/** Parse ffmpeg's ordered silence events without scanning repeatedly across a log.
 * @param {string} log
 * @returns {Array<[number, number]>}
 */
export const silenceIntervals = (log) => {
  /** @type {Array<[number, number]>} */
  const intervals = [];
  /** @type {number | null} */
  let start = null;
  for (const match of log.matchAll(/silence_(start|end):\s+([\d.]+)/g)) {
    if (match[1] === "start") start ??= Number(match[2]);
    else if (start !== null) {
      intervals.push([start, Number(match[2])]);
      start = null;
    }
  }
  return intervals;
};

/** Musical rests already present in the reference are not export dropouts. */
export const unexpectedSilences = (actual, reference, tolerance = 0.06) =>
  actual.filter(
    ([start, end]) =>
      !reference.some(
        ([a, b]) => start >= a - tolerance && end <= b + tolerance,
      ),
  );
