import { spawnSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import ts from "typescript";

const output = resolve(
  process.argv[2] ?? "outputs/optical-surfaces/source-inventory.json",
);
const found = spawnSync("rg", ["--files", "src"], { encoding: "utf8" });
if (found.status) throw Error(found.stderr);
const files = found.stdout
  .trim()
  .split(/\r?\n/)
  .filter((f) => /\.[cm]?[jt]sx?$/.test(f));
const rows = [];
for (const file of files) {
  const text = readFileSync(file, "utf8"),
    source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const add = (node, kind, symbol) =>
    rows.push({
      file: file.replaceAll("\\", "/"),
      line:
        source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
      kind,
      symbol,
      declaration: node.getText(source).slice(0, 1400),
    });
  const visit = (node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const name = node.tagName.getText(source),
        body = node.getText(source);
      if (
        /Material$/.test(name) &&
        (/Physical|Phong/.test(name) ||
          /metalness|GLASS|MIRROR|reflectionSurface|transmission/i.test(body))
      )
        add(node, "JSX-material-site", name);
    } else if (ts.isNewExpression(node)) {
      const name = node.expression.getText(source),
        body = node.getText(source);
      if (
        /Material$/.test(name) &&
        (/Physical|Phong/.test(name) ||
          /metalness|GLASS|MIRROR|reflectionSurface|transmission/i.test(body))
      )
        add(node, "material-constructor", name);
    } else if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      /glass|glaz|mirror|reflect.*material/i.test(node.name.getText(source))
    ) {
      let value = node.initializer;
      while (
        ts.isAsExpression(value) ||
        ts.isSatisfiesExpression(value) ||
        ts.isParenthesizedExpression(value)
      )
        value = value.expression;
      if (ts.isObjectLiteralExpression(value))
        add(node, "shared-optical-definition", node.name.getText(source));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
mkdirSync(dirname(output), { recursive: true });
writeFileSync(
  output,
  JSON.stringify(
    {
      scannedFiles: files.length,
      filesWithSites: new Set(rows.map((r) => r.file)).size,
      sites: rows.length,
      rows,
      scope:
        "Entire src tree, including Voyager. Source sites/factories are not physical pane counts. Runtime inventory resolves generated and instanced materials; opacity-only effects and unnamed shader surfaces require individual review.",
    },
    null,
    2,
  ),
);
console.log(
  `Optical source inventory: ${rows.length} sites in ${new Set(rows.map((r) => r.file)).size}/${files.length} files -> ${output}`,
);
