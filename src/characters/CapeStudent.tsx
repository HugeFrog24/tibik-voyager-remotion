import { useEffect, useLayoutEffect, useMemo } from "react";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
} from "./capeStudentRig";

/** Shared reference-inspired model with head-attached bob and twin plaits. */
export const CapeStudent = ({
  seated = false,
  timeSeconds = 0,
  wave = false,
  scale = 1,
  seatHeight = CAPE_STUDENT.seatHeight,
  headYaw = 0,
}: {
  seated?: boolean;
  timeSeconds?: number;
  wave?: boolean;
  scale?: number;
  seatHeight?: number;
  headYaw?: number;
}) => {
  const rig = useMemo(createCapeStudentRig, []);
  useLayoutEffect(() => {
    poseCapeStudent(rig, {
      seated,
      seconds: timeSeconds,
      wave,
      seatHeight,
      headYaw,
    });
  }, [rig, seated, timeSeconds, wave, seatHeight, headYaw]);
  useEffect(() => () => rig.dispose(), [rig]);
  return <primitive object={rig.mesh} scale={scale} />;
};
