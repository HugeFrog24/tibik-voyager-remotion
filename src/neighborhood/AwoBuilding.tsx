import { horizontalBasisRotation } from "./sceneGeometry";
import { boxAdder, appendBox } from "./boxLayout";
import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { terrainSurfaceHeight } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import type { FacadeBox } from "./sceneTypes.ts";
import {
  AWO_BUILDING_IDS,
  awoCladding,
  awoEntrance,
  awoPanels,
  awoPoint,
  awoRetainedWalls,
  type AwoPanel,
} from "./awoLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";

const geometryFromPositions = (positions: number[], colors?: number[]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  if (colors)
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
};
const panelRotation = (panel: AwoPanel) =>
  horizontalBasisRotation(panel.tangent, panel.normal);

const AwoFacade = ({ panel }: { panel: AwoPanel }) => {
  const model = useMemo(() => {
    const shape = new Shape(),
      frames: FacadeBox[] = [],
      glass: FacadeBox[] = [],
      details: FacadeBox[] = [];
    const add = appendBox;
    panel.polygon.forEach(([x, y], i) =>
      i ? shape.lineTo(x, y) : shape.moveTo(x, y),
    );
    shape.closePath();
    panel.openings.forEach((opening, index) => {
      const { x, y, width: w, height: h, panes } = opening;
      const hole = new Path();
      hole.moveTo(x - w / 2, y - h / 2);
      hole.lineTo(x - w / 2, y + h / 2);
      hole.lineTo(x + w / 2, y + h / 2);
      hole.lineTo(x + w / 2, y - h / 2);
      hole.closePath();
      shape.holes.push(hole);
      const frame = "#303b3c",
        depth = 0.13;
      for (const sign of [-1, 1]) {
        add(
          frames,
          x + sign * (w / 2 - 0.034),
          y,
          -0.035,
          0.068,
          h,
          depth,
          frame,
        );
        add(
          frames,
          x,
          y + sign * (h / 2 - 0.034),
          -0.035,
          w,
          0.068,
          depth,
          frame,
        );
      }
      for (let pane = 0; pane < panes; pane++) {
        const px = x - w / 2 + ((pane + 0.5) * w) / panes,
          pw = w / panes;
        add(
          glass,
          px,
          y,
          -0.13,
          pw - 0.075,
          h - 0.075,
          0.035,
          (index + pane) % 4 === 0
            ? "#60777c"
            : (index + pane) % 4 === 1
              ? "#405a65"
              : "#344953",
        );
        if (pane)
          add(frames, x - w / 2 + pane * pw, y, -0.025, 0.052, h, depth, frame);
        if (!opening.door) {
          // Separate operable leaf bead, rather than a school-style four-over-two unit.
          for (const sign of [-1, 1])
            add(
              frames,
              px + sign * (pw / 2 - 0.065),
              y,
              0.01,
              0.022,
              h - 0.12,
              0.035,
              "#435052",
            );
        }
      }
      if (opening.door) {
        add(frames, x, y + h / 2 - 0.52, -0.02, w, 0.062, depth, frame);
        for (const sign of [-1, 1])
          add(
            details,
            x + sign * 0.13,
            y - 0.15,
            0.055,
            0.025,
            0.66,
            0.04,
            "#a2aaa4",
          );
      } else {
        add(
          details,
          x,
          y - h / 2 - 0.02,
          0.045,
          w + 0.08,
          0.05,
          0.22,
          "#434e4d",
        );
      }
      if (opening.tall)
        for (let row = 1; row < 3; row++)
          add(
            frames,
            x,
            y - h / 2 + (row * h) / 3,
            -0.02,
            w,
            0.08,
            depth,
            frame,
          );
    });
    const wall = new ExtrudeGeometry(shape, {
      depth: 0.19,
      bevelEnabled: false,
      steps: 1,
    });
    wall.translate(0, 0, -0.19);
    const tilePositions: number[] = [],
      colors: number[] = [];
    for (const tile of awoCladding(panel)) {
      const { left: l, right: r, bottom: b, top: t } = tile,
        color = new Color(tile.color);
      tilePositions.push(
        l,
        b,
        0.008,
        r,
        b,
        0.008,
        r,
        t,
        0.008,
        l,
        b,
        0.008,
        r,
        t,
        0.008,
        l,
        t,
        0.008,
      );
      for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
    }
    const { left, right, bottom, top } = panel.bounds;
    // Narrow dark plinth and pale roof coping continue across the measured facets.
    if (panel.source.profile !== "pavilion") {
      add(
        details,
        (left + right) / 2,
        top - 0.035,
        0.025,
        right - left,
        0.07,
        0.22,
        "#9ba6a2",
      );
      if (bottom < 10)
        add(
          details,
          (left + right) / 2,
          bottom + 0.15,
          0.016,
          right - left,
          0.29,
          0.05,
          "#344140",
        );
    } else
      add(
        details,
        (left + right) / 2,
        top - 0.035,
        0.025,
        right - left,
        0.1,
        0.3,
        "#46575d",
      );
    return {
      wall,
      tiles: geometryFromPositions(tilePositions, colors),
      frames,
      glass,
      details,
    };
  }, [panel]);
  useEffect(
    () => () => {
      model.wall.dispose();
      model.tiles.dispose();
    },
    [model],
  );
  const rotation = useMemo(() => panelRotation(panel), [panel]);
  return (
    <group
      name={`AWO ${panel.source.profile}, survey wall ${panel.source.sourceWallIndex}`}
      position={panel.origin}
      quaternion={rotation}
    >
      <mesh geometry={model.wall} castShadow receiveShadow>
        <meshStandardMaterial
          color={
            panel.source.profile === "green-curve"
              ? "#4e8d40"
              : panel.source.profile === "pavilion"
                ? "#303d42"
                : "#dedfd8"
          }
          roughness={0.85}
        />
      </mesh>
      <mesh geometry={model.tiles} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.67} metalness={0.06} />
      </mesh>
      <FacadeBatch boxes={model.frames} />
      <FacadeBatch boxes={model.glass} glass />
      <FacadeBatch boxes={model.details} />
    </group>
  );
};

const AwoEntrance = ({
  panel,
  data,
}: {
  panel: AwoPanel;
  data: NeighborhoodData;
}) => {
  const model = useMemo(() => {
    const entry = awoEntrance(panel, data),
      c = entry.center,
      f = entry.floor;
    const heart = new Shape();
    heart.moveTo(0, -0.24);
    heart.bezierCurveTo(-0.65, 0.1, -0.52, 0.67, -0.18, 0.48);
    heart.bezierCurveTo(-0.08, 0.43, -0.03, 0.36, 0, 0.32);
    heart.bezierCurveTo(0.03, 0.36, 0.08, 0.43, 0.18, 0.48);
    heart.bezierCurveTo(0.52, 0.67, 0.65, 0.1, 0, -0.24);
    heart.closePath();
    const inner = new Path();
    heart
      .getPoints(20)
      .reverse()
      .forEach((p, i) =>
        i
          ? inner.lineTo(p.x * 0.85, p.y * 0.85 + 0.015)
          : inner.moveTo(p.x * 0.85, p.y * 0.85 + 0.015),
      );
    inner.closePath();
    heart.holes.push(inner);
    const heartGeometry = new ExtrudeGeometry(heart, {
      depth: 0.018,
      bevelEnabled: false,
    });
    const boxes: FacadeBox[] = [],
      rails: { a: [number, number, number]; b: [number, number, number] }[] =
        [];
    const add = boxAdder(boxes);
    const groundAt = (u: number, out: number) => {
      const p = awoPoint(panel, u, 0, out);
      return terrainSurfaceHeight(data, p.x, p.z);
    };
    const apron = groundSurfaceGeometry(
      data,
      [
        {
          polygon: [
            [c - 4.8, 2.4],
            [c + 18.1, 2.4],
            [c + 18.1, 7.5],
            [c - 4.8, 7.5],
          ].map(([u, out]) => {
            const p = awoPoint(panel, u, 0, out);
            return [p.x, p.z] as [number, number];
          }),
          color: "#aeb4ac",
          pitch: [0.5, 0.5],
          gap: 0.006,
        },
      ],
      0.003,
    );
    const foundation = (
      u: number,
      out: number,
      width: number,
      depth: number,
      top: number,
      color: string,
    ) => {
      const bottom =
        Math.min(
          ...[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) =>
              groundAt(u + (sx * width) / 2, out + (sz * depth) / 2),
            ),
          ),
        ) - 0.04;
      add(u, (top + bottom) / 2, out, width, top - bottom, depth, color);
    };
    foundation(c, 1.18, 8.6, 2.35, f, "#c1c3ba");
    add(c, f - 0.035, 1.18, 8.65, 0.07, 2.38, "#d2d3c8");
    for (let step = 0; step < entry.steps; step++) {
      const out = entry.landingDepth + ((step + 0.5) * entry.run) / entry.steps;
      const top = f - ((step + 1) * (f - entry.ground)) / entry.steps;
      foundation(
        c,
        out,
        entry.stairWidth,
        entry.run / entry.steps + 0.005,
        top,
        "#b0b4ae",
      );
      add(
        c,
        top + 0.009,
        out,
        entry.stairWidth + 0.02,
        0.028,
        entry.run / entry.steps,
        "#c9ccc4",
      );
    }
    const rampStart = c + 4.3,
      rampEnd = rampStart + entry.rampLength;
    const rampGround = groundAt(rampEnd, 1.2) + 0.015;
    const ramp: number[] = [],
      count = 40;
    for (let i = 0; i < count; i++) {
      const u0 = rampStart + (i / count) * entry.rampLength,
        u1 = rampStart + ((i + 1) / count) * entry.rampLength;
      const y0 = f + (i / count) * (rampGround - f),
        y1 = f + ((i + 1) / count) * (rampGround - f);
      ramp.push(
        u0,
        y0,
        0.45,
        u1,
        y1,
        0.45,
        u1,
        y1,
        1.95,
        u0,
        y0,
        0.45,
        u1,
        y1,
        1.95,
        u0,
        y0,
        1.95,
      );
      foundation(
        (u0 + u1) / 2,
        1.2,
        u1 - u0 + 0.005,
        1.5,
        (y0 + y1) / 2 - 0.015,
        "#aeb4ac",
      );
    }
    const rail = (a: [number, number, number], b: [number, number, number]) =>
      rails.push({ a, b });
    for (const side of [-1, 1]) {
      const x = c + side * (entry.stairWidth / 2 + 0.08);
      for (const height of [0.55, 0.95])
        rail(
          [x, f + height, 2.0],
          [x, entry.ground + height, entry.landingDepth + entry.run + 0.15],
        );
      for (let i = 0; i <= 4; i++) {
        const t = i / 4,
          out = 2.0 + t * (entry.landingDepth + entry.run - 2.0),
          y = f + t * (entry.ground - f);
        rail([x, y, out], [x, y + 0.95, out]);
      }
    }
    for (const out of [0.4, 2.0]) {
      for (const h of [0.55, 0.95])
        rail([rampStart, f + h, out], [rampEnd, rampGround + h, out]);
      for (let i = 0; i <= 10; i++) {
        const t = i / 10,
          u = rampStart + t * entry.rampLength,
          y = f + t * (rampGround - f);
        rail([u, y, out], [u, y + 0.95, out]);
      }
    }
    for (const side of [-1, 1]) {
      rail([c + side * 4.2, f + 0.95, 2.35], [c + side * 1.72, f + 0.95, 2.35]);
      for (const x of [c + side * 4.2, c + side * 2.6])
        rail([x, f, 2.35], [x, f + 0.95, 2.35]);
    }
    // A low concrete planter beside the steps, with a restrained shrub mass.
    const planterX = c + 4.8,
      planterOut = 3.25,
      base = groundAt(planterX, planterOut);
    add(planterX, base + 0.35, planterOut, 5.2, 0.7, 1.65, "#c2c5bc");
    add(planterX, base + 0.72, planterOut, 4.95, 0.06, 1.38, "#555140");
    for (let i = 0; i < 12; i++)
      add(
        planterX - 2.2 + i * 0.4,
        base + 0.87 + (i % 3) * 0.03,
        planterOut,
        0.48,
        0.27,
        1.1,
        i % 2 ? "#7b8251" : "#858358",
      );
    return {
      boxes,
      rails,
      ramp: geometryFromPositions(ramp),
      apron,
      heartGeometry,
      heartPosition: [c + 3.45, f + 2.1, 0.05] as [number, number, number],
    };
  }, [panel, data]);
  useEffect(
    () => () => {
      model.ramp.dispose();
      model.apron.dispose();
      model.heartGeometry.dispose();
    },
    [model],
  );
  const rotation = useMemo(() => panelRotation(panel), [panel]);
  return (
    <group name="AWO glazed entrance and paved approach">
      <mesh geometry={model.apron} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <group
        name="Six-riser approach, ramp and rails"
        position={panel.origin}
        quaternion={rotation}
      >
        <FacadeBatch boxes={model.boxes} />
        <mesh geometry={model.heartGeometry} position={model.heartPosition}>
          <meshStandardMaterial color="#b33d42" roughness={0.65} />
        </mesh>
        <mesh geometry={model.ramp} receiveShadow>
          <meshStandardMaterial
            color="#bfc5bc"
            roughness={0.9}
            side={DoubleSide}
          />
        </mesh>
        {model.rails.map((rail, i) => (
          <FacadeRail key={i} {...rail} color="#9ba5a0" />
        ))}
      </group>
    </group>
  );
};

export const AwoBuilding = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => awoPanels(data), [data]);
  const shell = useMemo(
    () => ({
      walls: geometryFromPositions(awoRetainedWalls(data, panels)),
      roofs: geometryFromPositions(
        data.buildings
          .filter((b) => AWO_BUILDING_IDS.includes(b.id))
          .flatMap((b) => b.roofs),
      ),
    }),
    [data, panels],
  );
  useEffect(
    () => () => {
      shell.walls.dispose();
      shell.roofs.dispose();
    },
    [shell],
  );
  return (
    <group name="AWO measured leaf-shaped wing and photo-guided facades">
      <mesh geometry={shell.walls} castShadow receiveShadow>
        <meshStandardMaterial
          color="#dcddd5"
          roughness={0.9}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={shell.roofs} castShadow receiveShadow>
        <meshStandardMaterial
          color="#65716f"
          roughness={0.94}
          side={DoubleSide}
        />
      </mesh>
      {panels.map((panel) => (
        <AwoFacade
          key={`${panel.source.buildingId}-${panel.source.sourceWallIndex}`}
          panel={panel}
        />
      ))}
      {panels
        .filter(
          (panel) =>
            panel.source.profile === "pavilion" &&
            panel.source.sourceWallIndex === 116,
        )
        .map((panel) => (
          <AwoEntrance
            key={panel.source.sourceWallIndex}
            panel={panel}
            data={data}
          />
        ))}
    </group>
  );
};
