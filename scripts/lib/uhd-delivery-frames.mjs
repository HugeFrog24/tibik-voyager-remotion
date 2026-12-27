import { readFileSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** Preserve approved native interior samples across continuous HD shot/chunk joins. */
export const validateRetainedDeliveryFrames = (source, target) => {
  for (const key of [
    "composition",
    "renderingVariant",
    "width",
    "height",
    "fps",
    "frameCount",
  ])
    if (source[key] !== target[key])
      throw Error(`Retained native frames have mismatched ${key}`);
  if (
    !Array.isArray(source.frames) ||
    !/^[a-f0-9]{64}$/.test(source.sourceVideoSha256)
  )
    throw Error(
      "Retained native frames require an approved video hash and frame list",
    );
  const seen = new Set();
  for (const frame of source.frames) {
    if (
      !Number.isInteger(frame.frame) ||
      frame.frame < 0 ||
      frame.frame >= target.frameCount ||
      seen.has(frame.frame)
    )
      throw Error("Retained native frame index is invalid or duplicated");
    seen.add(frame.frame);
    const bytes = readFileSync(frame.file);
    if (
      digest(bytes) !== frame.sha256 ||
      bytes.length < 24 ||
      bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
      bytes.readUInt32BE(16) !== target.width ||
      bytes.readUInt32BE(20) !== target.height
    )
      throw Error(
        `Retained native PNG/hash/dimensions differ at frame ${frame.frame}`,
      );
  }
};

export const validateUhdDeliverySource = (source, target, plan) => {
  if (
    source.composition !== target.composition ||
    source.fps !== target.fps ||
    source.frameCount !== target.frameCount ||
    source.width !== target.width * 2 ||
    source.height !== target.height * 2 ||
    source.renderingVariant !== target.renderingVariant
  )
    throw Error(
      "UHD source must match composition, optics, frame count, fps and exactly twice the delivery dimensions",
    );
  for (const part of plan) {
    const chunk = source.chunks.find((c) => c.index === part.index);
    if (
      !chunk ||
      ["first", "last", "frames"].some((key) => chunk[key] !== part[key]) ||
      !chunk.frameDir
    )
      throw Error(
        `UHD source chunk ${part.index} has no matching lossless frame range`,
      );
  }
};

/** Downsample the already validated, lossless master frames, never its H.264 decode. */
export const deriveDeliveryFrames = ({
  source,
  part,
  width,
  height,
  outputDir,
  run,
  retainedSource,
}) => {
  const chunk = source.chunks.find((c) => c.index === part.index);
  const files = readdirSync(chunk.frameDir)
    .filter((f) => f.endsWith(".png"))
    .sort();
  if (files.length !== part.frames)
    throw Error(`Wrong UHD PNG count for chunk ${part.index}`);
  const first = files[0].match(/^(.*?)(\d+)\.png$/);
  if (!first || Number(first[2]) !== part.first)
    throw Error("Unexpected UHD frame sequence");
  for (let i = 0; i < files.length; i++)
    if (Number(files[i].match(/(\d+)\.png$/)?.[1]) !== part.first + i)
      throw Error("Noncontiguous UHD master frames");
  run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    String(source.fps),
    "-start_number",
    String(part.first),
    "-i",
    join(chunk.frameDir, `${first[1]}%0${first[2].length}d.png`),
    "-frames:v",
    String(part.frames),
    "-vf",
    `scale=${width}:${height}:flags=lanczos`,
    "-fps_mode",
    "passthrough",
    "-start_number",
    String(part.first),
    join(outputDir, `${first[1]}%0${String(part.last).length}d.png`),
  ]);
  const expected = join(
    outputDir,
    `${first[1]}${String(part.last).padStart(String(part.last).length, "0")}.png`,
  );
  if (!existsSync(expected))
    throw Error("Delivery conversion did not write the final frame");
  const retained =
    retainedSource?.frames.filter(
      (f) => f.frame >= part.first && f.frame <= part.last,
    ) ?? [];
  for (const frame of retained) {
    const bytes = readFileSync(frame.file);
    if (digest(bytes) !== frame.sha256)
      throw Error(
        `Retained native frame changed during conversion: ${frame.frame}`,
      );
    copyFileSync(
      frame.file,
      join(
        outputDir,
        `${first[1]}${String(frame.frame).padStart(String(part.last).length, "0")}.png`,
      ),
    );
  }
  return {
    method: retained.length
      ? "mixed-native-HD-and-lossless-UHD"
      : "lossless-UHD-frame-downsample",
    sourceWidth: source.width,
    sourceHeight: source.height,
    filter: "lanczos",
    sourceChunk: chunk.file,
    sourceChunkSha256: digest(readFileSync(chunk.file)),
    ...(retained.length
      ? {
          retainedNativeFrames: retained.map(({ frame, sha256 }) => ({
            frame,
            sha256,
          })),
          retainedSourceVideoSha256: retainedSource.sourceVideoSha256,
        }
      : {}),
  };
};
