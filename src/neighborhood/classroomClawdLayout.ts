import { CLAWD } from "../characters/clawdLayout.ts";
/** T1 faces the class, so Clawd's square eyes read clearly from Tibik's POV.
 * Pull only its occupied chair back; table and other chairs retain their layout. */
export const CLASSROOM_CLAWD = {
  deskId: "T1",
  seatOffset: 0.53,
  seatTop: 0.474, // Office seat: 0.42 + 0.05 extrusion + 0.004 bevel.
  armRestHeight: 0.29,
  yaw: -Math.PI / 2,
} as const;
export const CLAWD_HAND_RESTS = [-1, 1].map((side) => ({
  x: CLASSROOM_CLAWD.seatOffset - CLAWD.handForward + 0.045,
  z: side * CLAWD.handSide,
  yaw: 0,
  length: 0.25,
  width: 0.15,
}));
