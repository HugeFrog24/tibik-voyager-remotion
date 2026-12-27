import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { campusCoverageInput } from "./lib/campus-coverage-input.ts";

const root = resolve(import.meta.dirname, ".."),
  out = join(root, "outputs/campus-coverage-fix");
mkdirSync(out, { recursive: true });
const source = readFileSync(
  join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
);
const input = campusCoverageInput(JSON.parse(source));
const serialized = JSON.stringify(input);
const document = {
  input,
  inputSha256: createHash("sha256").update(serialized).digest("hex"),
  sourceSha256: createHash("sha256").update(source).digest("hex"),
};
const inputFile = join(out, "coverage-input.json");
writeFileSync(inputFile, JSON.stringify(document));
const result = spawnSync(
  process.env.SCHOOL_AUDIT_PYTHON ?? "python",
  [
    join(root, "scripts/build-campus-coverage.py"),
    inputFile,
    join(root, "src/neighborhood/campusCoverageData.ts"),
    join(out, "coverage-build.json"),
  ],
  { cwd: root, stdio: "inherit" },
);
if (result.error) throw result.error;
if (result.status !== 0)
  throw Error(`Coverage geometry build failed: ${result.status}`);
