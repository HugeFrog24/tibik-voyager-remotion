import { horizontalBasisRotation } from "./sceneGeometry";
import { populateInstances } from "./sceneGeometry";
import { appendBox } from "./boxLayout";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  FrontSide,
  ExtrudeGeometry,
  InstancedMesh,
  Path,
  Shape,
  ShapeGeometry,
  Texture,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  courtyardEntrance,
  courtyardPanels,
  facadeBaseSegments,
} from "./schoolCourtyardLayout";
import type { FacadePanel } from "./facadeTypes.ts";
import { schoolWindowJoinery } from "./schoolWindowLayout";
import {
  schoolEntranceDetails,
  schoolEntranceJoinery,
} from "./schoolEntranceLayout";
import { SchoolDoorPulls } from "./SchoolDoorPulls";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { FacadeBox } from "./sceneTypes.ts";
import { GLASS_MATERIAL, glassTint } from "./glassMaterials";
import { themePathStrip } from "./schoolPathTheme";

type PanelBox = FacadeBox & { rotationZ?: number; rotationY?: number };
export const FacadeBatch = ({
  boxes,
  glass = false,
  surfaceMap,
  metalness = 0.04,
  roughness = 0.82,
}: {
  boxes: PanelBox[];
  glass?: boolean;
  surfaceMap?: Texture;
  metalness?: number;
  roughness?: number;
}) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstances(ref.current, boxes, (object, box) => {
      object.position.set(...box.position);
      object.scale.set(...box.scale);
      object.rotation.set(0, box.rotationY ?? 0, box.rotationZ ?? 0);
      return glass ? glassTint(box.color) : new Color(box.color);
    });
  }, [boxes, glass]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, boxes.length]}
      castShadow={!glass}
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
      {glass ? (
        <meshPhysicalMaterial {...GLASS_MATERIAL} />
      ) : (
        <meshStandardMaterial
          color="white"
          map={surfaceMap}
          roughness={roughness}
          metalness={metalness}
        />
      )}
    </instancedMesh>
  );
};

export const SchoolFacadePanel = ({
  panel,
  color = "#dadcd2",
  name,
  wallDepth = 0.18,
  frameColor,
  twoSided = false,
}: {
  panel: FacadePanel;
  color?: string;
  name: string;
  wallDepth?: number;
  frameColor?: string;
  twoSided?: boolean;
}) => {
  const model = useMemo(() => {
    const shape = new Shape();
    panel.polygon.forEach(([x, y], i) =>
      i ? shape.lineTo(x, y) : shape.moveTo(x, y),
    );
    shape.closePath();
    const frames: PanelBox[] = [],
      glass: PanelBox[] = [],
      details: PanelBox[] = [];
    const shapedGlass: ShapeGeometry[] = [];
    const add = appendBox;
    panel.openings.forEach((opening, index) => {
      const { x, y, width: w, height: h, panes } = opening;
      const recess = opening.recess ?? 0.095;
      const hole = new Path();
      if (opening.outline) {
        // A real sloped opening below the central block's raked roof, rather than glass over an opaque wall.
        const outline = opening.outline;
        [...outline]
          .reverse()
          .forEach(([px, py], i) =>
            i ? hole.lineTo(px, py) : hole.moveTo(px, py),
          );
        hole.closePath();
        shape.holes.push(hole);
        const glazing = new Shape();
        outline.forEach(([px, py], i) =>
          i ? glazing.lineTo(px, py) : glazing.moveTo(px, py),
        );
        glazing.closePath();
        shapedGlass.push(new ShapeGeometry(glazing));
        outline.forEach(([ax, ay], i) => {
          const [bx, by] = outline[(i + 1) % outline.length];
          frames.push({
            position: [(ax + bx) / 2, (ay + by) / 2, -0.003],
            scale: [Math.hypot(bx - ax, by - ay), 0.065, 0.15],
            color: "#dce1dc",
            rotationZ: Math.atan2(by - ay, bx - ax),
          });
        });
        const topAt = (px: number) =>
          outline[3][1] +
          ((outline[2][1] - outline[3][1]) * (px - outline[3][0])) /
            (outline[2][0] - outline[3][0]);
        for (let pane = 1; pane < panes; pane++) {
          const px = x - w / 2 + (pane * w) / panes,
            top = topAt(px);
          add(
            frames,
            px,
            (top + outline[0][1]) / 2,
            -0.005,
            0.06,
            top - outline[0][1],
            0.14,
            "#dce1dc",
          );
        }
        return;
      }
      hole.moveTo(x - w / 2, y - h / 2);
      hole.lineTo(x - w / 2, y + h / 2);
      hole.lineTo(x + w / 2, y + h / 2);
      hole.lineTo(x + w / 2, y - h / 2);
      hole.closePath();
      shape.holes.push(hole);
      if (opening.layout === "entrance-three-over-four") {
        const joinery = schoolEntranceJoinery({
          center: x,
          floor: y - h / 2,
          width: w,
          height: h,
          recess,
        });
        frames.push(...joinery.frames);
        glass.push(...joinery.glass);
        return;
      }
      const joinery = schoolWindowJoinery(
        opening,
        index,
        panel.source.sourceWallIndex,
      );
      frames.push(...joinery.frames);
      glass.push(...joinery.glass);
      details.push(...joinery.details);
    });
    // Thin foundation band follows this source panel's own floor elevation.
    for (const [left, right] of facadeBaseSegments(panel)) {
      add(
        details,
        (left + right) / 2,
        panel.bounds.bottom + 0.15,
        0.005,
        right - left,
        0.26,
        0.045,
        "#b0b7ad",
      );
    }
    const wall = new ExtrudeGeometry(shape, {
      depth: wallDepth,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 1,
    });
    wall.translate(0, 0, -wallDepth);
    return {
      wall,
      frames: frameColor
        ? frames.map((frame) => ({ ...frame, color: frameColor }))
        : frames,
      glass,
      details,
      shapedGlass,
    };
  }, [panel, wallDepth, frameColor]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(panel.tangent, panel.normal),
    [panel],
  );
  useEffect(
    () => () => {
      model.wall.dispose();
      model.shapedGlass.forEach((geometry) => geometry.dispose());
    },
    [model],
  );
  return (
    <group name={name} position={panel.origin} quaternion={quaternion}>
      <mesh geometry={model.wall} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.92}
          side={twoSided ? DoubleSide : FrontSide}
        />
      </mesh>
      <FacadeBatch boxes={model.frames} />
      <FacadeBatch boxes={model.glass} glass />
      <FacadeBatch boxes={model.details} />
      {model.shapedGlass.map((geometry, i) => (
        <mesh
          key={i}
          geometry={geometry}
          position={[0, 0, -0.095]}
          receiveShadow
        >
          <meshPhysicalMaterial {...GLASS_MATERIAL} />
        </mesh>
      ))}
    </group>
  );
};

export const SchoolCourtyardFacades = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const panels = useMemo(
    () => courtyardPanels(data.schoolCourtyardFacades, data),
    [data],
  );
  return (
    <group name="Halle Atrium courtyard-facing facade reconstruction">
      {panels.map((panel) => (
        <group key={panel.source.sourceWallIndex}>
          <SchoolFacadePanel
            panel={panel}
            name={`Courtyard ${panel.source.courtyard}, source wall ${panel.source.sourceWallIndex}`}
            color={
              panel.source.profile.startsWith("link") ? "#d4d7cc" : "#dadcd2"
            }
            twoSided={[77, 64, 97, 118, 121].includes(
              panel.source.sourceWallIndex,
            )}
          />
          {courtyardEntrance(panel, data) ? (
            <CourtyardDoor panel={panel} data={data} />
          ) : null}
        </group>
      ))}
    </group>
  );
};

const CourtyardDoor = ({
  panel,
  data,
}: {
  panel: FacadePanel;
  data: NeighborhoodData;
}) => {
  const model = useMemo(() => {
    const entry = courtyardEntrance(panel, data)!;
    const point = (u: number, out: number) => {
      const a = panel.origin
        .clone()
        .addScaledVector(panel.tangent, u)
        .addScaledVector(panel.normal, out);
      return [a.x, a.z] as [number, number];
    };
    const half = entry.width / 2 + 0.12;
    return {
      entries: [entry],
      boxes: schoolEntranceDetails(entry),
      paving: groundSurfaceGeometry(
        data,
        themePathStrip(
          [
            point(entry.center - half, -entry.recess),
            point(entry.center + half, -entry.recess),
            point(entry.center + half, 1.8),
            point(entry.center - half, 1.8),
          ],
          0,
        ),
        0.003,
      ),
    };
  }, [panel, data]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(panel.tangent, panel.normal),
    [panel],
  );
  useEffect(() => () => model.paving.dispose(), [model]);
  return (
    <group name="Flush courtyard double leaves and large fixed sidelights">
      <mesh geometry={model.paving} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <group position={panel.origin} quaternion={quaternion}>
        <FacadeBatch boxes={model.boxes} />
        <SchoolDoorPulls entries={model.entries} />
      </group>
    </group>
  );
};
