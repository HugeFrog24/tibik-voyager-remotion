import { useEffect, useLayoutEffect, useMemo } from "react";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
} from "./capeStudentRig";

/** Hairless reference-inspired model. Skeleton/head crown are reusable later. */
export const CapeStudent = ({
  seated = false,
  timeSeconds = 0,
  wave = false,
  scale = 1,
  seatHeight = CAPE_STUDENT.seatHeight,
}: {
  seated?: boolean;
  timeSeconds?: number;
  wave?: boolean;
  scale?: number;
  seatHeight?: number;
}) => {
  const rig = useMemo(createCapeStudentRig, []);
  useLayoutEffect(() => {
    poseCapeStudent(rig, { seated, seconds: timeSeconds, wave, seatHeight });
  }, [rig, seated, timeSeconds, wave, seatHeight]);
  useEffect(() => () => rig.dispose(), [rig]);
  return <primitive object={rig.mesh} scale={scale} />;
};
