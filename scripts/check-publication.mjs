import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const listing = spawnSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { cwd: root, encoding: "utf8" },
);
if (listing.status !== 0)
  throw new Error("Could not inventory publication candidates");
const candidates = [...new Set(listing.stdout.split("\0").filter(Boolean))];
const problems = [];
for (const file of candidates) {
  if (!fs.existsSync(path.join(root, file))) continue;
  if (
    /^(?:\.private|references|outputs|renders|node_modules)\//.test(file) ||
    /(?:^|\/)[^/]*(?:sketch|clipboard)[^/]*\.(?:png|jpe?g|webp)$/i.test(file)
  )
    problems.push(`${file}: private material`);
  if (/(?:^|\/)\.env(?:\.|$)/.test(file) && !file.endsWith(".env.example"))
    problems.push(`${file}: environment configuration`);
  if (!/\.(?:md|json|ts|tsx|js|mjs|cjs|py|html|txt|svg|toml|ya?ml)$/.test(file))
    continue;
  const contents = fs.readFileSync(path.join(root, file), "utf8");
  contents.split(/\r?\n/).forEach((line, i) => {
    const personalPath =
      /(?<![\w])[A-Za-z]:[\\/](?![\\/]?(?:Program Files|Windows)[\\/])/i;
    const networkShare = /(?:\\\\|\/\/)(?:\d{1,3}\.){3}\d{1,3}[\\/]/;
    const toolArtifact = /sediment:\/\/file_[a-z\d]+/;
    if (
      personalPath.test(line) ||
      networkShare.test(line) ||
      toolArtifact.test(line)
    )
      problems.push(
        `${file}:${i + 1}: local path/share or private tool artifact`,
      );
  });
}
if (problems.length) {
  // Report locations only; never echo potential credentials or private values.
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    `Publication path/content checks passed for ${candidates.length} candidate files.`,
  );
