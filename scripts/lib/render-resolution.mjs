/** Explicit native dimensions, preserving the approved camera aspect ratio. */
export const requestedResolution = (width, height) => {
  if (width === null && height === null) return null;
  const values = [width, height].map(Number);
  if (
    width === null ||
    height === null ||
    values.some((n) => !Number.isSafeInteger(n) || n < 2 || n % 2 !== 0)
  )
    throw Error("--width and --height must both be positive even integers");
  return { width: values[0], height: values[1] };
};

export const resolveRenderComposition = (composition, resolution) => {
  if (!resolution) return composition;
  if (
    resolution.width * composition.height !==
    resolution.height * composition.width
  )
    throw Error("Output dimensions must preserve the composition aspect ratio");
  return { ...composition, ...resolution };
};
