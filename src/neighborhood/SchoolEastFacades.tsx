import { horizontalBasisRotation } from "./sceneGeometry";
import { boxAdder } from "./boxLayout";
import { useEffect, useMemo } from "react";
import {} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch, SchoolFacadePanel } from "./SchoolCourtyardFacades";
import {
  eastConnectorEntrance,
  gymEntranceStairsLayout,
  GYM_ENTRANCE_RAIL_COLOR,
  eastPanels,
  type EastPanel,
} from "./schoolEastLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { themePathStrip } from "./schoolPathTheme";
import type { FacadeBox } from "./sceneTypes.ts";
import { FacadeRail } from "./FacadeRail";
import { SCHOOL_GLASS_DOOR_HANDLE_COLOR } from "./schoolDoorHardware";

const GymEntrance = ({
  panel,
  data,
}: {
  panel: EastPanel;
  data: NeighborhoodData;
}) => {
  const { boxes, rails } = useMemo(() => {
    const { boxes, rails, entry } = gymEntranceStairsLayout(panel, data);
    const { center, floor } = entry;
    const add = boxAdder(boxes);
    // Slim vertical piers and horizontal joints articulate the solid lower infill.
    const { left, right, bottom, top } = panel.bounds,
      pitch = (right - left) / 10;
    for (let bay = 0; bay <= 10; bay++) {
      const x = left + bay * pitch;
      if (Math.abs(x - center) > 1.3)
        add(x, (bottom + top) / 2, 0.035, 0.14, top - bottom, 0.14, "#dce0d7");
    }
    for (const y of [bottom + 1.1, bottom + 3.0])
      for (const sign of [-1, 1]) {
        const half = (right - left - 2.7) / 2;
        add(
          center + sign * (1.35 + half / 2),
          y,
          0.014,
          half,
          0.022,
          0.025,
          "#aeb6ae",
        );
      }
    // Visible door pulls, with the doorway itself recessed into the wall.
    for (const dx of [-0.12, 0.12])
      add(
        center + dx,
        floor + 1.02,
        0.06,
        0.026,
        0.46,
        0.045,
        SCHOOL_GLASS_DOOR_HANDLE_COLOR,
      );
    return { boxes, rails };
  }, [panel, data]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(panel.tangent, panel.normal),
    [panel],
  );
  return (
    <group
      name="Turnhalle east entrance, split stairs and infill detailing"
      position={panel.origin}
      quaternion={quaternion}
    >
      <FacadeBatch boxes={boxes} />
      {rails.map((rail, i) => (
        <FacadeRail key={i} {...rail} color={GYM_ENTRANCE_RAIL_COLOR} />
      ))}
    </group>
  );
};

export const SchoolEastFacades = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => eastPanels(data), [data]);
  return (
    <group name="Halle Atrium east-facing facades; east hall is the Turnhalle">
      {panels.map((panel) => (
        <group key={panel.source.sourceWallIndex}>
          <SchoolFacadePanel
            panel={panel}
            name={`East ${panel.source.profile}, source wall ${panel.source.sourceWallIndex}`}
            color={panel.source.profile === "gym-hall" ? "#d2d7ce" : "#dadcd2"}
          />
          {panel.source.profile === "gym-hall" ? (
            <GymEntrance panel={panel} data={data} />
          ) : null}
          {panel.source.profile === "link-south" ? (
            <ConnectorEntrance panel={panel} data={data} />
          ) : null}
        </group>
      ))}
    </group>
  );
};

const ConnectorEntrance = ({
  panel,
  data,
}: {
  panel: EastPanel;
  data: NeighborhoodData;
}) => {
  const model = useMemo(() => {
    const entry = eastConnectorEntrance(panel, data),
      boxes: FacadeBox[] = [];
    for (const sign of [-1, 1]) {
      boxes.push({
        position: [entry.center + sign * 0.12, entry.floor + 1.04, -0.035],
        scale: [0.025, 0.3, 0.05],
        color: SCHOOL_GLASS_DOOR_HANDLE_COLOR,
      });
      boxes.push({
        position: [
          entry.center + (sign * entry.width) / 4,
          entry.floor + 0.16,
          -0.075,
        ],
        scale: [entry.width / 2 - 0.07, 0.25, 0.025],
        color: "#d6ddd4",
      });
    }
    const point = (u: number, out: number) => {
      const p = panel.origin
        .clone()
        .addScaledVector(panel.tangent, u)
        .addScaledVector(panel.normal, out);
      return [p.x, p.z] as [number, number];
    };
    const path = groundSurfaceGeometry(
      data,
      themePathStrip(
        [
          point(entry.center - 1.42, -0.12),
          point(entry.center + 1.42, -0.12),
          point(entry.center + 1.42, 3.8),
          point(entry.center - 1.42, 3.8),
        ],
        0,
      ),
      0.003,
    );
    return { boxes, path };
  }, [panel, data]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(panel.tangent, panel.normal),
    [panel],
  );
  useEffect(() => () => model.path.dispose(), [model]);
  return (
    <group name="Marked eastern connector double-leaf entrance">
      <mesh geometry={model.path} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <group position={panel.origin} quaternion={quaternion}>
        <FacadeBatch boxes={model.boxes} />
      </group>
    </group>
  );
};
