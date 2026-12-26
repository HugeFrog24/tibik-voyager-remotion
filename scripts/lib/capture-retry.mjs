/** Only browser transport/startup failures are retryable. Application/geometry
 * exceptions must fail immediately; a killed process must not restart itself. */
export const captureExitCode = (error) =>
  /Page crashed|Target closed|Session closed|browser has disconnected|Timed out[\s\S]*setting up the headless browser/i.test(
    String(error?.stack ?? error),
  )
    ? 75
    : 1;

/** @param {() => number | null} run
 * @param {(attempt: number) => void} [onRetry] */
export const retryCapture = (run, onRetry = () => {}) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const status = run();
    if (status === 0) return;
    if (status !== 75 || attempt === 3)
      throw Error(
        `Capture failed with status ${status} after ${attempt} attempt(s)`,
      );
    onRetry(attempt + 1);
  }
};
