import { Euler, Quaternion, Vector3 } from "three";
import { AULA, aulaStageCenter, type AulaRegistration } from "./aulaLayout.ts";
import type {
  CapeStudentDance,
  CapeStudentFeet,
  CapeStudentHands,
} from "../characters/capeStudentRig.ts";
const up = new Vector3(0, 1, 0),
  ease = (x: number) => {
    const u = Math.max(0, Math.min(1, x));
    return u * u * u * (10 + u * (-15 + 6 * u));
  };
const scale = 1.2,
  interval = 0.4,
  period = interval * 2,
  swing = 0.31;
/** Small sideways briefing steps, facing the audience. Turns in travel direction
 * ease to a standstill; the speaker does not spin on planted shoes. */
export const aulaStagePerformerRoot = (
  r: AulaRegistration,
  seconds: number,
) => {
  const pass = Math.floor(seconds / 3),
    u = seconds / 3 - pass;
  const x = (pass % 2 ? 1 - ease(u) : ease(u)) * 0.72 - 0.36;
  return new Vector3(
    aulaStageCenter(r) + x,
    // Stage parquet is 8 mm above its structural deck; reserve 2 mm at the soles.
    AULA.stageRise + 0.01,
    AULA.stageFront + 1.0,
  );
};
export const aulaStagePerformerPose = (
  r: AulaRegistration,
  seconds: number,
) => {
  const t = Math.max(0, seconds),
    position = aulaStagePerformerRoot(r, t),
    yaw = Math.PI;
  const feet = {} as CapeStudentFeet,
    plants = {} as Record<
      "left" | "right",
      { planted: boolean; anchor: Vector3; id: number }
    >;
  for (const [side, s, offset] of [
    ["left", -1, 0],
    ["right", 1, interval],
  ] as const) {
    const anchor = (when: number) =>
      aulaStagePerformerRoot(r, Math.max(0, when)).add(
        new Vector3(-s * 0.14 * scale, 0.07 * scale, 0),
      );
    let ankle: Vector3, planted: boolean, id: number;
    if (t < offset) {
      ankle = anchor(0);
      planted = true;
      id = -1;
    } else {
      const index = Math.floor((t - offset) / period),
        off = offset + index * period,
        phase = t - off;
      const next = anchor(off + swing + (period - swing) * 0.5);
      if (phase >= swing) {
        ankle = next;
        planted = true;
        id = index;
      } else {
        const previous =
            index === 0
              ? anchor(0)
              : anchor(off - period + swing + (period - swing) * 0.5),
          u = phase / swing;
        ankle = previous.lerp(next, ease(u));
        ankle.y += 0.045 * scale * 64 * u ** 3 * (1 - u) ** 3;
        planted = false;
        id = index - 1;
      }
    }
    feet[side] = {
      ankle: ankle
        .clone()
        .sub(position)
        .applyAxisAngle(up, -yaw)
        .divideScalar(scale)
        .toArray(),
      yaw: 0,
    };
    plants[side] = { planted, anchor: ankle, id };
  }
  const phase = (t * Math.PI) / interval,
    gesture = 0.5 - 0.5 * Math.cos(t * 1.6),
    dance: CapeStudentDance = {
      hipOffset: [0, -0.055 + 0.006 * Math.cos(phase * 2), 0],
      hipRoll: 0.012 * Math.sin(phase),
      headNod: 0.025 + 0.045 * gesture,
      headTilt: 0.028 * Math.sin(t * 0.8),
    },
    headYaw = 0.16 * Math.sin(t * 0.43),
    carryRotation = new Quaternion()
      .setFromAxisAngle(up, 0)
      .multiply(
        new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), dance.hipRoll),
      ),
    carryPosition = new Vector3(0, 0.55, 0)
      .add(new Vector3(...dance.hipOffset))
      .sub(new Vector3(0, 0.55, 0).applyQuaternion(carryRotation)),
    neckRotation = new Quaternion().setFromEuler(
      new Euler(0.6 * dance.headNod, 0, 0.6 * dance.headTilt),
    ),
    headRotation = new Quaternion().setFromEuler(
      new Euler(
        0.012 * Math.sin(t * 0.8) + 0.4 * dance.headNod,
        headYaw + 0.025 * Math.sin(t * 0.6),
        0.4 * dance.headTilt,
      ),
    ),
    mouth = new Vector3(0, -0.06, 0.13)
      .applyQuaternion(headRotation)
      .add(new Vector3(0, 0.12, 0))
      .applyQuaternion(neckRotation)
      .add(new Vector3(0, 0.98, 0)),
    micGrip = new Vector3(0.12, 0.91 + 0.01 * gesture, 0.28),
    micAxis = mouth.clone().sub(micGrip).normalize(),
    micRotation = new Quaternion().setFromUnitVectors(up, micAxis),
    rightRotation = new Quaternion().setFromUnitVectors(
      new Vector3(0, -1, 0),
      micAxis,
    );
  const hands: CapeStudentHands = {
    right: {
      center: micGrip.toArray(),
      rotation: rightRotation.toArray(),
      bendHint: [0.36, 0.79, 0.13],
    },
    left: {
      center: [
        -0.24 - 0.045 * gesture,
        0.72 + 0.11 * gesture,
        0.18 + 0.025 * gesture,
      ],
      rotation: new Quaternion()
        .setFromEuler(new Euler(-0.4, 0, -0.4))
        .toArray(),
      bendHint: [-0.36, 0.68, 0.08],
    },
  };
  for (const hand of Object.values(hands)) {
    hand.center = new Vector3(...hand.center)
      .applyQuaternion(carryRotation)
      .add(carryPosition)
      .toArray();
    hand.bendHint = new Vector3(...hand.bendHint)
      .applyQuaternion(carryRotation)
      .add(carryPosition)
      .toArray();
    hand.rotation = carryRotation
      .clone()
      .multiply(new Quaternion(...hand.rotation))
      .toArray();
  }
  return {
    position,
    yaw,
    scale,
    feet,
    plants,
    dance,
    headYaw,
    hands,
    microphone: {
      position: micGrip.applyQuaternion(carryRotation).add(carryPosition),
      rotation: carryRotation.clone().multiply(micRotation),
      face: mouth.applyQuaternion(carryRotation).add(carryPosition),
    },
  };
};
