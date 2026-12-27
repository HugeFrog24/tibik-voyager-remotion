/** A captured PNG is not evidence of a valid shader. Reject console-reported
 * compile/link failures instead of allowing an incomplete chunk into the cache. */
/** @param {(entry: {text: string}) => void} [forward] */
export const renderLogGuard = (forward = () => {}) => {
  const failures = new Set();
  return {
    onBrowserLog: (entry) => {
      const text = String(entry.text ?? "");
      if (
        /THREE\.WebGLProgram:\s*Shader Error|VALIDATE_STATUS\s+false|WebGL:\s*INVALID_OPERATION:\s*(useProgram|draw\w*)/i.test(
          text,
        )
      ) {
        failures.add(text);
        console.error(text);
      }
      if (text.startsWith("ARCHITECTURAL_OPTICAL_CAPACITY:")) {
        const capacity = JSON.parse(text.slice(text.indexOf(":") + 1));
        if (capacity.overflowTexels > 0) {
          failures.add(`Glass layer capacity exceeded: ${text}`);
          console.error(text);
        }
      }
      forward(entry);
    },
    assertClean: () => {
      if (failures.size)
        throw Error(
          `GPU optical validation failed; discard this capture:\n${[...failures].join("\n")}`,
        );
    },
  };
};
