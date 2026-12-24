import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

test("the public asset tree excludes private reference photos, sketches and raw contributor dumps", () => {
  const root = new URL(
    "../public/neighborhood/halle-oebisfelder/",
    import.meta.url,
  );
  const files = fs.readdirSync(root, { recursive: true }).map(String);
  assert.ok(
    !files.some((name) =>
      /(?:^|[\\/])references(?:[\\/]|$)|sketch|clipboard|north-facade-reference|perimeter-openstreetmap|openstreetmap\.json/i.test(
        name,
      ),
    ),
  );
  const manifest = JSON.parse(
    fs.readFileSync(new URL("sources.json", root), "utf8"),
  );
  assert.ok(!("aulaInteriorPrototype" in manifest));
  assert.ok(!("northHallwayReconstruction" in manifest));
  assert.ok(
    Object.keys(manifest.files).every((name) =>
      fs.existsSync(new URL(name, root)),
    ),
  );
});

test("published footage metadata uses anonymous clip identifiers and retains no source filenames", () => {
  for (const name of ["classroom", "gym"]) {
    const summary = JSON.parse(
      fs.readFileSync(
        new URL(
          `./fixtures/neighborhood/${name}-footage-summary.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    );
    for (const clip of summary.clips) {
      assert.match(clip.id, /^clip-\d{2}$/);
      assert.ok(!("source" in clip) && !("file" in clip));
      for (const sample of clip.samples) assert.ok(!("file" in sample));
    }
  }
});
