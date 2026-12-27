import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { hashFile as hash } from "./lib/file-hash.mjs";

const root = resolve(import.meta.dirname, "..");
const directory = resolve(root, "public/school-covers");
const manifest = JSON.parse(
  readFileSync(resolve(root, "renders/school-covers/manifest.json"), "utf8"),
);
const catalog = JSON.parse(
  readFileSync(resolve(root, "presets/school-covers.json"), "utf8"),
);
const selectedId = catalog.selected;
if (
  !manifest.freshByteIdenticalReplay ||
  manifest.outputs.length !== catalog.covers.length
)
  throw Error(
    "Archive requires all seven independently verified cover renders",
  );
const selected = manifest.outputs.find((item) => item.id === selectedId);
if (!selected) throw Error("Selected cover is missing");
// Validate the complete source set before replacing any retained image.
for (const item of manifest.outputs)
  if (hash(resolve(root, item.file)) !== item.sha256)
    throw Error(`Cover does not match the render manifest: ${item.id}`);
for (const { id } of catalog.covers)
  if (!manifest.outputs.some((item) => item.id === id))
    throw Error(`Missing cover: ${id}`);
for (const [file, digest] of Object.entries(manifest.inputHashes))
  if (hash(resolve(root, file)) !== digest)
    throw Error(`Stale reproduction input: ${file}`);
mkdirSync(directory, { recursive: true });
if (
  new Set(manifest.outputs.map((item) => item.id)).size !==
  catalog.covers.length
)
  throw Error("Render manifest contains duplicate cover IDs");
const outputs = catalog.covers.map(({ id, name }, index) => {
  const item = manifest.outputs.find((output) => output.id === id);
  if (!item) throw Error(`Missing cover: ${id}`);
  const file = `public/school-covers/${String(index + 1).padStart(2, "0")}-${name}.png`;
  copyFileSync(resolve(root, item.file), resolve(root, file));
  if (hash(resolve(root, file)) !== item.sha256)
    throw Error(`Retained copy differs: ${item.id}`);
  return { ...item, file };
});
const selection = outputs.find((item) => item.id === selectedId);
const option = String(
  catalog.covers.findIndex((item) => item.id === selectedId) + 1,
).padStart(2, "0");
writeFileSync(
  resolve(directory, "manifest.json"),
  JSON.stringify(
    {
      ...manifest,
      selected: { option, ...selection },
      outputs,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `Retained all seven native PNGs. Selected ${option}: ${selection.sha256}`,
);
