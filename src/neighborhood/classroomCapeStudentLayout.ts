export const CLASSROOM_CAPE_STUDENT = {
  deskId: "P1", // Front desk in the north/right pupil row when facing the board.
  seatOffset: 0.6,
  seatSide: 0.22, // Inner side of the same desk; clear of its task lamp.
  seatTop: 0.452,
  yaw: -Math.PI / 2,
} as const;
export const CAPE_STUDENT_HAND_RESTS = [-1, 1].map((side) => ({
  x: 0.2,
  z: CLASSROOM_CAPE_STUDENT.seatSide + side * 0.17,
  yaw: 0,
  length: 0.3,
  width: 0.12,
}));
