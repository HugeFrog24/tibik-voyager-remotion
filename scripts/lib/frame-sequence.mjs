import { renameSync } from "node:fs";
import { join, resolve, dirname } from "node:path";

/** CLI padding depends on each rendered range's last frame. Normalize immediately
 * so a six-second chunk spanning0..89 and90..179 is still one contiguous sequence. */
export const normalizeCapturedFrames = (directory, first, last, chunkLast) => {
  if (
    ![first, last, chunkLast].every(Number.isInteger) ||
    first < 0 ||
    last < first ||
    chunkLast < last
  )
    throw Error("Invalid image sequence range");
  const base = resolve(directory),
    fromWidth = String(last).length,
    toWidth = String(chunkLast).length;
  if (fromWidth === toWidth) return;
  for (let f = first; f <= last; f++) {
    const from = join(
        base,
        `element-${String(f).padStart(fromWidth, "0")}.png`,
      ),
      to = join(base, `element-${String(f).padStart(toWidth, "0")}.png`);
    if (dirname(from) !== base || dirname(to) !== base)
      throw Error("Image sequence escaped output directory");
    renameSync(from, to);
  }
};
