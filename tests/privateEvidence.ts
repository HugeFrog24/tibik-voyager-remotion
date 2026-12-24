import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";

const archive = new URL(
  "../.private/neighborhood/references/",
  import.meta.url,
);
export const privateEvidenceAvailable = (folder: string) =>
  fs.existsSync(new URL(`${folder}/footage-inventory.json`, archive));

/** Local-only originals strengthen provenance checks without publishing people/media paths. */
export const verifyPrivateEvidence = (folder: string, summaryName: string) => {
  const base = new URL(`${folder}/`, archive);
  const original = JSON.parse(
    fs.readFileSync(new URL("footage-inventory.json", base), "utf8"),
  );
  const summary = JSON.parse(
    fs.readFileSync(
      new URL(`./fixtures/neighborhood/${summaryName}`, import.meta.url),
      "utf8",
    ),
  );
  assert.equal(original.clips.length, summary.clips.length);
  summary.clips.forEach(
    (
      clip: {
        durationSeconds: number;
        samples: { seconds: number; bytes?: number; sha256?: string }[];
      },
      i: number,
    ) => {
      assert.equal(clip.durationSeconds, original.clips[i].durationSeconds);
      clip.samples.forEach((sample, j) => {
        assert.equal(sample.seconds, original.clips[i].samples[j].seconds);
        if (sample.bytes === undefined) return;
        const bytes = fs.readFileSync(
          new URL(original.clips[i].samples[j].file, base),
        );
        assert.equal(bytes.length, sample.bytes);
        assert.equal(
          createHash("sha256").update(bytes).digest("hex"),
          sample.sha256,
        );
      });
    },
  );
};
