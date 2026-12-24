import { horizontalBasisRotation } from "./sceneGeometry";
import { useEffect, useMemo } from "react";
import {} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { northAlternativeEntranceLayout } from "./northAlternativeEntranceLayout";
import { FacadeBatch, SchoolFacadePanel } from "./SchoolCourtyardFacades";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { SCHOOL_PATH_THEME } from "./schoolPathTheme";

export const SchoolNorthAlternativeEntrance = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const model = useMemo(() => northAlternativeEntranceLayout(data), [data]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(model.panel.tangent, model.panel.normal),
    [model],
  );
  const approach = useMemo(() => {
    const p = (u: number, out: number) => {
      const a = model.panel.origin
        .clone()
        .addScaledVector(model.panel.tangent, u)
        .addScaledVector(model.panel.normal, out);
      return [a.x, a.z] as [number, number];
    };
    const { left, right } = model.panel.bounds;
    return groundSurfaceGeometry(
      data,
      [
        {
          polygon: [
            p(left + 0.1, 1.48),
            p(right - 0.1, 1.48),
            p(right - 0.1, 9.3),
            p(left + 0.1, 9.3),
          ],
          color: SCHOOL_PATH_THEME.field,
          pitch: [0.105, 0.21],
          gap: 0.005,
          stagger: true,
        },
      ],
      0.025,
    );
  }, [data, model]);
  useEffect(() => () => approach.dispose(), [approach]);
  return (
    <group name="Alternative north vestibule with paired doors and red handles">
      <SchoolFacadePanel
        panel={model.panel}
        name="Surveyed north vestibule wall 33"
        color="#deded5"
      />
      <mesh geometry={approach} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <group position={model.panel.origin} quaternion={quaternion}>
        <FacadeBatch boxes={model.boxes} />
      </group>
    </group>
  );
};
