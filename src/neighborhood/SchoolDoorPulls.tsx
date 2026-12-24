import { useEffect, useMemo } from "react";
import { TubeGeometry } from "three";
import {
  SCHOOL_GLASS_DOOR_HANDLE_COLOR,
  schoolDoorPullCurves,
} from "./schoolDoorHardware";
import type { GroundLevelEntrance } from "./schoolEntranceLayout";

export const SchoolDoorPulls = ({
  entries,
}: {
  entries: GroundLevelEntrance[];
}) => {
  const geometries = useMemo(
    () =>
      entries.flatMap((e) =>
        schoolDoorPullCurves(e).map(
          (curve) => new TubeGeometry(curve, 44, 0.012, 8, false),
        ),
      ),
    [entries],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  return (
    <group name="Paired red D-shaped door pulls, outside and inside">
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial
            color={SCHOOL_GLASS_DOOR_HANDLE_COLOR}
            roughness={0.44}
            metalness={0.12}
          />
        </mesh>
      ))}
    </group>
  );
};
