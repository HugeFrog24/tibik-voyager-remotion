import { useEffect, useLayoutEffect, useMemo } from "react";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
  type CapeStudentHands,
  type CapeStudentDance,
} from "./capeStudentRig";

/** Shared reference-inspired model with head-attached bob and twin plaits. */
export const CapeStudent = ({
  seated = false,
  timeSeconds = 0,
  wave = false,
  scale = 1,
  seatHeight = CAPE_STUDENT.seatHeight,
  headYaw = 0,
  hands,
  dance,
}: {
  seated?: boolean;
  timeSeconds?: number;
  wave?: boolean;
  scale?: number;
  seatHeight?: number;
  headYaw?: number;
  hands?: CapeStudentHands;
  dance?: CapeStudentDance;
}) => {
  const rig = useMemo(createCapeStudentRig, []);
  useLayoutEffect(() => {
    poseCapeStudent(rig, {
      seated,
      seconds: timeSeconds,
      wave,
      seatHeight,
      headYaw,
      hands,
      dance,
    });
  }, [rig, seated, timeSeconds, wave, seatHeight, headYaw, hands, dance]);
  useEffect(() => () => rig.dispose(), [rig]);
  return <primitive object={rig.mesh} scale={scale} />;
};
