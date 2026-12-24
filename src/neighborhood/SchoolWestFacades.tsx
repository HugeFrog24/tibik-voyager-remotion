import { horizontalBasisRotation } from "./sceneGeometry";
import { useMemo } from "react";
import {} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch, SchoolFacadePanel } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import {
  aulaTerraceLayout,
  westEntrance,
  westPanels,
  type WestPanel,
} from "./schoolWestLayout";
import { schoolEntranceDetails } from "./schoolEntranceLayout";
import { AulaParasols } from "./AulaParasols";
import { SchoolDoorPulls } from "./SchoolDoorPulls";

const WestDetails = ({
  panel,
  data,
}: {
  panel: WestPanel;
  data: NeighborhoodData;
}) => {
  const entries = useMemo(
    () =>
      panel.source.profile === "link-entry" ? [westEntrance(panel, data)] : [],
    [panel, data],
  );
  const model = useMemo(() => {
    if (panel.source.profile === "aula") return aulaTerraceLayout(panel, data);
    return {
      boxes: schoolEntranceDetails(westEntrance(panel, data)),
      rails: [],
      umbrellas: [],
    };
  }, [panel, data]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(panel.tangent, panel.normal),
    [panel],
  );
  return (
    <group
      name={
        panel.source.profile === "aula"
          ? "Aula elevated terrace and south-side access stair"
          : "Marked west corridor entrance"
      }
      position={panel.origin}
      quaternion={quaternion}
    >
      <FacadeBatch boxes={model.boxes} />
      <SchoolDoorPulls entries={entries} />
      {model.umbrellas.length ? (
        <AulaParasols positions={model.umbrellas} />
      ) : null}
      {model.rails.map((rail, i) => (
        <FacadeRail key={i} {...rail} color="#6e7c77" />
      ))}
    </group>
  );
};

export const SchoolWestFacades = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => westPanels(data), [data]);
  return (
    <group name="Halle Atrium west-facing facades; west hall is the Aula">
      {panels.map((panel) => (
        <group key={panel.source.sourceWallIndex}>
          <SchoolFacadePanel
            panel={panel}
            name={`West ${panel.source.profile}, source wall ${panel.source.sourceWallIndex}`}
            frameColor={panel.source.profile === "aula" ? "#557c9c" : undefined}
            wallDepth={panel.source.profile === "link-entry" ? 0.34 : 0.18}
          />
          {["aula", "link-entry"].includes(panel.source.profile) ? (
            <WestDetails panel={panel} data={data} />
          ) : null}
        </group>
      ))}
    </group>
  );
};
