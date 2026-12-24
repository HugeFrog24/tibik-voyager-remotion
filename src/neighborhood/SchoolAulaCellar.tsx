import { useMemo } from "react";
import { Matrix4, Vector3 } from "three";
import { aulaCellarLayout } from "./aulaCellarLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
export const SchoolAulaCellar = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => aulaCellarLayout(data), [data]);
  const matrix = useMemo(
    () =>
      new Matrix4()
        .makeBasis(
          model.panel.tangent,
          new Vector3(0, 1, 0),
          model.panel.normal,
        )
        .setPosition(model.panel.origin),
    [model],
  );
  return (
    <group
      name="Descending Aula cellar stairs and solid left-handled door"
      matrix={matrix}
      matrixAutoUpdate={false}
    >
      <FacadeBatch boxes={model.boxes} />
      {model.rails.map((r, i) => (
        <FacadeRail key={i} {...r} color="#788b86" />
      ))}
    </group>
  );
};
