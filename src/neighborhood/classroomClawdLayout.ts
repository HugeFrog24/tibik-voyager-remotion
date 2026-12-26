import { CLAWD } from "../characters/clawdLayout.ts";
/** P3 is the middle desk just left of Tibik's sightline from P5.
 * Pull only its occupied chair back; table and other chairs retain their layout. */
export const CLASSROOM_CLAWD = {
  deskId: "P3",
  seatOffset: 0.53,
  seatTop: 0.452,
  yaw: -Math.PI / 2,
} as const;
export const CLAWD_HAND_RESTS = [-1, 1].map((side) => ({
  x: CLASSROOM_CLAWD.seatOffset - CLAWD.handForward + 0.045,
  z: side * CLAWD.handSide,
  yaw: 0,
  length: 0.25,
  width: 0.15,
}));
