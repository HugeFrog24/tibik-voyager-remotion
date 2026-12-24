import { horizontalBasisRotation } from "./sceneGeometry";
import { boxAdder } from "./boxLayout";
import { useMemo } from "react";
import {} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch, SchoolFacadePanel } from "./SchoolCourtyardFacades";
import {
  southEntrances,
  southPanels,
  type SouthPanel,
} from "./schoolSouthLayout";
import type { FacadeBox } from "./sceneTypes.ts";
import { schoolEntranceDetails } from "./schoolEntranceLayout";
import { SchoolDoorPulls } from "./SchoolDoorPulls";

const SouthFrontDetails = ({
  panel,
  data,
}: {
  panel: SouthPanel;
  data: NeighborhoodData;
}) => {
  const entries = useMemo(() => southEntrances(panel, data), [panel, data]);
  const boxes = useMemo(() => {
    const boxes: FacadeBox[] = [];
    const add = boxAdder(boxes);
    const { left, right, bottom, top } = panel.bounds,
      pitch = (right - left) / 15;
    entries.forEach((entry) => boxes.push(...schoolEntranceDetails(entry)));
    // Thin precast module joints and stronger five-module divisions follow the front's observed rhythm.
    for (let bay = 1; bay < 15; bay++) {
      const strong = bay % 5 === 0;
      add(
        left + bay * pitch,
        (bottom + top) / 2,
        0.012,
        strong ? 0.1 : 0.018,
        top - bottom - 0.08,
        strong ? 0.065 : 0.02,
        strong ? "#dce0d7" : "#b9c0b5",
      );
    }
    add(
      (left + right) / 2,
      bottom + 4.65,
      0.022,
      right - left,
      0.08,
      0.12,
      "#c9d0c4",
    );
    return boxes;
  }, [panel, entries]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(panel.tangent, panel.normal),
    [panel],
  );
  return (
    <group
      name="Three south double doors with left and right fixed sidelights"
      position={panel.origin}
      quaternion={quaternion}
    >
      <FacadeBatch boxes={boxes} />
      <SchoolDoorPulls entries={entries} />
    </group>
  );
};

export const SchoolSouthFacades = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => southPanels(data), [data]);
  return (
    <group name="Halle Atrium south-facing facade reconstruction">
      {panels.map((panel) => (
        <group key={panel.source.sourceWallIndex}>
          <SchoolFacadePanel
            panel={panel}
            name={`South ${panel.source.profile}, source wall ${panel.source.sourceWallIndex}`}
            wallDepth={panel.source.profile === "teaching-front" ? 0.38 : 0.18}
          />
          {panel.source.profile === "teaching-front" ? (
            <SouthFrontDetails panel={panel} data={data} />
          ) : null}
        </group>
      ))}
    </group>
  );
};
