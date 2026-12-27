/** Keep optical-policy changes out of legacy chunk caches and seeded footage. */
export const renderVariant = (composition, architectural = false) => {
  if (architectural && !composition.startsWith("HalleSchoolMovie"))
    throw Error(
      "Architectural optics is supported only by school movie compositions",
    );
  return architectural
    ? {
        name: "architectural-optics-v1",
        cacheSegments: ["architectural-optics-v1"],
        inputProps: { __architecturalOptics: true },
        captureFlags: ["--architectural-optics"],
      }
    : { name: "standard", cacheSegments: [], inputProps: {}, captureFlags: [] };
};
export const assertSeedVariant = (expected, metadata) => {
  const actual = metadata?.renderingVariant ?? "standard";
  if (actual !== expected)
    throw Error(`Seed optical policy ${actual} does not match ${expected}`);
};
