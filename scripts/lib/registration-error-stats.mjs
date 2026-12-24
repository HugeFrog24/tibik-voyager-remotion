/** Residual statistics shared by the independent orthophoto registration reports.
 * @param {number[]} distances
 */
export const registrationErrorStats = (distances) => ({
  rmsMeters: Math.sqrt(
    distances.reduce((sum, distance) => sum + distance ** 2, 0) /
      distances.length,
  ),
  maxMeters: Math.max(...distances),
});
