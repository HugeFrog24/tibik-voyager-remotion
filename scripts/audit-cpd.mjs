import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "outputs/code-audit");
const pmd =
  process.env.CODE_AUDIT_PMD ?? path.join(output, "pmd/pmd-bin-7.30.0");
assert.ok(
  fs.existsSync(path.join(pmd, "lib")),
  "Install PMD 7.30.0; see CODE_AUDIT.md or set CODE_AUDIT_PMD to its extracted directory.",
);
const walk = (directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
const files = [
  ...["src", "scripts", "tests"].flatMap((directory) =>
    walk(path.join(root, directory)),
  ),
  ...fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(root, entry.name)),
];
const languages = { typescript: [], ecmascript: [], python: [] };
const mapping = {};
for (const file of files) {
  const extension = path.extname(file);
  const language =
    extension === ".py"
      ? "python"
      : [".ts", ".tsx"].includes(extension)
        ? "typescript"
        : [".js", ".jsx", ".mjs", ".cjs"].includes(extension)
          ? "ecmascript"
          : null;
  if (!language) continue;
  let input = file;
  // PMD 7.30 ignores TSX/MJS/CJS suffixes. Byte-identical aliases let its lexer
  // inspect every authored source file; mapping retains original review paths.
  if ([".tsx", ".jsx", ".mjs", ".cjs"].includes(extension)) {
    input = path.join(
      output,
      "cpd-input",
      path.relative(root, file) + (extension === ".tsx" ? ".ts" : ".js"),
    );
    fs.mkdirSync(path.dirname(input), { recursive: true });
    fs.copyFileSync(file, input);
    mapping[input] = path.relative(root, file);
  }
  languages[language].push(input);
}
fs.writeFileSync(
  path.join(output, "cpd-input/mapping.json"),
  JSON.stringify(mapping, null, 2),
);
let duplicates = false;
for (const [language, input] of Object.entries(languages)) {
  const list = path.join(output, `cpd-${language}-files.txt`);
  fs.writeFileSync(list, input.join("\n"));
  const result = spawnSync(
    "java",
    [
      "-cp",
      [path.join(pmd, "conf"), path.join(pmd, "lib/*")].join(path.delimiter),
      "net.sourceforge.pmd.cli.PmdCli",
      "cpd",
      "--language",
      language,
      "--minimum-tokens",
      "30",
      "--file-list",
      list,
      "--format",
      "xml",
      "--report-file",
      path.join(output, `cpd-${language}-after.xml`),
    ],
    { cwd: root, encoding: "utf8" },
  );
  fs.writeFileSync(
    path.join(output, `cpd-${language}-after.log`),
    result.stdout + result.stderr,
  );
  assert.ifError(result.error);
  assert.ok(
    [0, 4].includes(result.status),
    `CPD ${language} failed: ${result.stderr}`,
  );
  duplicates ||= result.status === 4;
  console.log(
    `CPD ${language}: ${input.length} files; ${result.status === 4 ? "review reported matches" : "no matches"}`,
  );
}
process.exitCode = duplicates ? 4 : 0;
