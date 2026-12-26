/** SI units: metres, seconds, kilograms, newtons. See PHYSICS.md for sources. */
export const GRAVITY = {
  earthSurfaceAcceleration: 9.81,
  universalConstant: 6.6743e-11,
  earthMeanRadius: 6_371_000,
  earthMass: 5.9722e24,
} as const;

/** Newton's universal gravitation: F = G m1 m2 / r², centre-to-centre distance.
 * Direction is toward the attracting mass; callers apply that unit vector. */
export const gravitationalForce = (
  mass1: number,
  mass2: number,
  distance: number,
) => {
  if (
    ![mass1, mass2, distance].every(Number.isFinite) ||
    mass1 < 0 ||
    mass2 < 0 ||
    distance <= 0
  )
    throw new RangeError(
      "Gravity requires finite nonnegative masses and positive separation",
    );
  const force =
    (GRAVITY.universalConstant * mass1 * mass2) / (distance * distance);
  if (!Number.isFinite(force))
    throw new RangeError("Gravitational force exceeds numeric range");
  return force;
};
