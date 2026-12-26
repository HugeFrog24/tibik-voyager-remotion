import { createHash } from "node:crypto";

/** @param {{durationInFrames: number, fps: number, seconds?: number, chunkSeconds?: number}} options */
export const planChunks = ({
  durationInFrames,
  fps,
  seconds,
  chunkSeconds = 6,
}) => {
  const frames = seconds === undefined ? durationInFrames : seconds * fps;
  const size = chunkSeconds * fps;
  if (
    !Number.isInteger(frames) ||
    frames < 1 ||
    frames > durationInFrames ||
    !Number.isInteger(size) ||
    size < 1 ||
    !Number.isFinite(fps) ||
    fps <= 0
  )
    throw new Error(
      "Duration must fit the composition and end on a whole frame.",
    );
  return Array.from({ length: Math.ceil(frames / size) }, (_, index) => {
    const first = index * size,
      last = Math.min(frames, first + size) - 1;
    return { index, first, last, frames: last - first + 1 };
  });
};
export const changedChunks = (text, count) => {
  if (text === null) return null;
  if (text === "none") return new Set();
  const values = text.split(",").map(Number);
  if (
    text === "" ||
    values.some((i) => !Number.isInteger(i) || i < 0 || i >= count)
  )
    throw new Error(
      `--changed must contain indexes 0 through ${count - 1}, or none`,
    );
  return new Set(values);
};
export const chunkSignature = (settings, chunk) =>
  createHash("sha256")
    .update(
      JSON.stringify({ ...settings, first: chunk.first, last: chunk.last }),
    )
    .digest("hex");
export const concatEntry = (file) =>
  `file '${file.replaceAll("\\", "/").replaceAll("'", "'\\''")}'`;

/** Fresh browser passes at editorial cuts, without changing chunk cache ranges. */
export const splitChunkAtCuts = ({ first, last }, cuts) => {
  if (
    ![first, last, ...cuts].every(Number.isInteger) ||
    first < 0 ||
    last < first
  )
    throw Error("Invalid capture boundaries");
  const boundaries = [
    first,
    ...new Set(cuts.filter((f) => f > first && f <= last)),
    last + 1,
  ].sort((a, b) => a - b);
  return boundaries
    .slice(0, -1)
    .map((a, i) => ({
      first: a,
      last: boundaries[i + 1] - 1,
      frames: boundaries[i + 1] - a,
    }));
};
