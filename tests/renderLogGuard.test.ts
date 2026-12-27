import assert from "node:assert/strict";
import test from "node:test";
import { renderLogGuard } from "../scripts/lib/render-log-guard.mjs";

test("GPU-invalid captures fail even if the renderer produced image files", () => {
  const forwarded: string[] = [];
  const guard = renderLogGuard(({ text }: { text: string }) =>
    forwarded.push(text),
  );
  guard.onBrowserLog({ text: "THREE.Clock: deprecated" });
  guard.onBrowserLog({
    text: 'ARCHITECTURAL_OPTICAL_CAPACITY:{"overflowTexels":0}',
  });
  assert.doesNotThrow(guard.assertClean);
  const original = console.error;
  try {
    console.error = () => {};
    guard.onBrowserLog({
      text: "THREE.WebGLProgram: Shader Error 0 - VALIDATE_STATUS false",
    });
  } finally {
    console.error = original;
  }
  assert.throws(guard.assertClean, /discard this capture/);
  assert.equal(forwarded.length, 3);
});

test("an overflowing optical layer budget cannot silently enter the export cache", () => {
  const guard = renderLogGuard(),
    original = console.error;
  try {
    console.error = () => {};
    guard.onBrowserLog({
      text: 'ARCHITECTURAL_OPTICAL_CAPACITY:{"overflowTexels":1}',
    });
  } finally {
    console.error = original;
  }
  assert.throws(guard.assertClean, /Glass layer capacity exceeded/);
});
