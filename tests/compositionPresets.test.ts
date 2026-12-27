import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CodemodsInternals,
  setCompositionDefaultProps,
  type CodemodValue,
} from "@remotion/codemods";
import { presetHash, readPresetProps } from "./helpers/compositionPresets.ts";

const source = readFileSync("src/Root.tsx", "utf8");
const baseline: { presets: { id: string; defaultPropsSha256: string }[] } =
  JSON.parse(readFileSync("tests/fixtures/composition-presets.json", "utf8"));

test("all composition IDs remain unique and retain their captured default values", () => {
  const ids = CodemodsInternals.getCompositionsInSource(source).map(
    (c) => c.id,
  );
  assert.deepEqual(
    ids,
    [
      "HalleSchoolCoverFacade",
      "HalleSchoolCoverMap",
      "HalleSchoolCoverPortrait",
      "HalleSchoolCoverCollage",
      "HalleSchoolCoverRemix",
      "HalleSchoolCoverYellowCollage",
      "HalleSchoolCoverPhotoPrints",
      "HalleSchoolCoverFrogAsset",
      "HalleSchoolCoverFacadeAsset",
      "HalleSchoolCoverStageAsset",
      ...baseline.presets.map((p) => p.id),
    ],
  );
  assert.equal(new Set(ids).size, ids.length);
  for (const p of baseline.presets)
    assert.equal(
      presetHash(readPresetProps(source, p.id)),
      p.defaultPropsSha256,
      p.id,
    );
});

test("Studio can persist and restore edited defaults for shared metadata and formerly mapped views", () => {
  for (const id of [
    "HalleKatharinenRear",
    "HalleSchoolGlassNight",
    "VastSpaceStellarDrift",
  ]) {
    const original = readPresetProps(source, id);
    const key = Object.keys(original).find(
      (key) => typeof original[key] === "number",
    )!;
    const edited = { ...original, [key]: Number(original[key]) + 1 };
    const write = (content: string, props: Record<string, CodemodValue>) => {
      const result = setCompositionDefaultProps({
        project: { rootDir: ".", files: { "src/Root.tsx": content } },
        compositionFile: "src/Root.tsx",
        compositionId: id,
        defaultProps: props,
      });
      assert.equal(result.changes.length, 1);
      assert.equal(result.changes[0].filePath, "src/Root.tsx");
      return result.changes[0].nextContents!;
    };
    const saved = write(source, edited);
    assert.notEqual(saved, source);
    assert.deepEqual(readPresetProps(saved, id), edited);
    assert.deepEqual(readPresetProps(write(saved, original), id), original);
  }
});
