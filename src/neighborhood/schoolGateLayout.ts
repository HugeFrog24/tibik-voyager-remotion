export const SOUTH_CAR_GATE = {
  centerX: -15.5,
  width: 4.0,
  approachNorthZ: 27.6,
  driveCenterX: -15.5,
  driveWidth: 3.2,
  flareNorthZ: 43.8,
  // South edge of the paved sidewalk apron; the gate follows the mapped fence
  // near Z 45 via perimeterFenceRoutes, rather than being moved onto the road.
  gateZ: 47,
};
/** Clearance includes crown overhang, so branches cannot close the drive opening. */
export const blocksSouthGate = (x: number, z: number, radius = 0) => {
  const c = SOUTH_CAR_GATE;
  if (z + radius < c.approachNorthZ - 0.6 || z - radius > 51) return false;
  const center =
    z <= c.flareNorthZ
      ? c.driveCenterX
      : c.driveCenterX +
        (c.centerX - c.driveCenterX) *
          Math.min(1, (z - c.flareNorthZ) / (c.gateZ - c.flareNorthZ));
  return Math.abs(x - center) < 2.6 + radius;
};
