import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const packageRoot = path.dirname(
    fileURLToPath(import.meta.resolve("jscpd/package.json")),
  ),
  pkg = JSON.parse(
    fs.readFileSync(path.join(packageRoot, "package.json"), "utf8"),
  );
const binary = path.join(
  packageRoot,
  typeof pkg.bin === "string" ? pkg.bin : pkg.bin.jscpd,
);
const run = (name, args) => {
  console.log(`Scanning ${name}`);
  const result = spawnSync(
    process.execPath,
    [
      binary,
      ".",
      "--config",
      ".jscpd.json",
      "--no-colors",
      "--report-name",
      name,
      ...args,
    ],
    { cwd: root, stdio: "inherit" },
  );
  assert.equal(result.error, undefined);
  if (result.status !== 0) process.exit(result.status ?? 1);
};
run("strict-after", ["--mode", "strict"]);
run("weak-after", []);
run("normalized-after", [
  "--ignore-identifiers=blind",
  "--ignore-literals",
  "--ignore-annotations",
  "--max-gap-lines",
  "3",
  "--similarity",
  "0.65",
  "--min-nodes",
  "10",
]);
if (process.argv.includes("--semantic")) {
  for (const [model, cross, same] of [
    ["CodeRankEmbed", "0.35", "0.55"],
    ["jina-embeddings-v2-base-code", "0.5", "0.65"],
  ])
    run(`semantic-${model === "CodeRankEmbed" ? "coderank" : "jina"}-after`, [
      "--semantic-download",
      model,
      "--semantic",
      "--semantic-model",
      model,
      "--semantic-threshold",
      cross,
      "--semantic-same-threshold",
      same,
      "--kind",
      "semantic",
    ]);
}
