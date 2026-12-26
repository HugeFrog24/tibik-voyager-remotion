import { useEffect, useLayoutEffect, useMemo, type Ref } from "react";
import type { SkinnedMesh } from "three";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
  type CapeStudentHands,
  type CapeStudentDance,
  type CapeStudentFeet,
} from "./capeStudentRig";

/** Shared reference-inspired model with head-attached bob and twin plaits. */
export const CapeStudent = ({
  seated = false,
  timeSeconds = 0,
  wave = false,
  scale = 1,
  seatHeight = CAPE_STUDENT.seatHeight,
  headYaw = 0,
  breathStrength = 1,
  hands,
  dance,
  feet,
  meshRef,
}: {
  seated?: boolean;
  timeSeconds?: number;
  wave?: boolean;
  scale?: number;
  seatHeight?: number;
  headYaw?: number;
  breathStrength?: number;
  hands?: CapeStudentHands;
  dance?: CapeStudentDance;
  feet?: CapeStudentFeet;
  meshRef?: Ref<SkinnedMesh>;
}) => {
  const rig = useMemo(createCapeStudentRig, []);
  useLayoutEffect(() => {
    poseCapeStudent(rig, {
      seated,
      seconds: timeSeconds,
      wave,
      seatHeight,
      headYaw,
      breathStrength,
      hands,
      dance,
      feet,
    });
  }, [
    rig,
    seated,
    timeSeconds,
    wave,
    seatHeight,
    headYaw,
    breathStrength,
    hands,
    dance,
    feet,
  ]);
  useEffect(() => () => rig.dispose(), [rig]);
  return <primitive object={rig.mesh} ref={meshRef} scale={scale} />;
};
