import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// Test-only compiler bridge so --jitless can bypass native runtime access
// violations on Windows. The native TS loader needs WebAssembly, unavailable
// in that mode. The project's pinned compiler handles syntax; tsc checks types.
registerHooks({
  load(url, context, nextLoad) {
    if (!url.startsWith("file:") || !/\.tsx?$/.test(new URL(url).pathname))
      return nextLoad(url, context);
    const result = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
      },
      reportDiagnostics: true,
    });
    const errors = result.diagnostics?.filter(
      (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
    );
    if (errors?.length)
      throw Error(
        ts.formatDiagnosticsWithColorAndContext(errors, {
          getCanonicalFileName: (file) => file,
          getCurrentDirectory: () => process.cwd(),
          getNewLine: () => "\n",
        }),
      );
    return { format: "module", source: result.outputText, shortCircuit: true };
  },
});
