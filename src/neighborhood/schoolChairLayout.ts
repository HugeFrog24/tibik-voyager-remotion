/** Shared physical chair design, first modeled from the Aula reference. */
export const SCHOOL_CHAIR = {
  width: 0.405,
  depth: 0.43,
  height: 0.83,
  seatDepth: 0.38,
  runnerBaseHeight: 0.0335,
  glideHeight: 0.016,
} as const;
export type SchoolChairPlacement = {
  x: number;
  z: number;
  yaw: number;
  id: string;
};
