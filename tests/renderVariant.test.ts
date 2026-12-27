import assert from "node:assert/strict";
import test from "node:test";
import {
  renderVariant,
  assertSeedVariant,
} from "../scripts/lib/render-variant.mjs";
import { chunkSignature } from "../scripts/lib/chunk-plan.mjs";
test("optical render mode has a separate cache/signature and cannot seed with old-policy footage", () => {
  const standard = renderVariant("HalleSchoolMovieFull"),
    optical = renderVariant("HalleSchoolMovieFull", true);
  assert.deepEqual(standard.cacheSegments, []);
  assert.notDeepEqual(optical.cacheSegments, standard.cacheSegments);
  assert.deepEqual(optical.captureFlags, ["--architectural-optics"]);
  assert.equal(optical.inputProps.__architecturalOptics, true);
  const chunk = { first: 0, last: 179 };
  assert.notEqual(
    chunkSignature({ width: 2160, renderingVariant: optical.name }, chunk),
    chunkSignature({ width: 2160 }, chunk),
  );
  assertSeedVariant("standard", undefined);
  assert.throws(() => assertSeedVariant(optical.name, undefined));
  assert.throws(() =>
    assertSeedVariant("standard", { renderingVariant: optical.name }),
  );
  assertSeedVariant(optical.name, { renderingVariant: optical.name });
  assert.throws(() => renderVariant("FrogVoyager", true));
});
