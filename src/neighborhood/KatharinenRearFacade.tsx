import { useEffect, useMemo } from "react";
import type { CanvasTexture } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { terrainSurfaceHeight } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { boxAdder } from "./boxLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { horizontalBasisRotation } from "./sceneGeometry";
import { groundNoise } from "./groundSurfaceGeometry";
import {
  attachedWallGeometry,
  katharinenAttachedPanels,
} from "./katharinenAttachedLayout";
import {
  katharinenTileTexture,
  KatharinenRailBeam,
} from "./KatharinenAttachedFacade";
import {
  katharinenRearLoggias,
  katharinenRearPanels,
  type RearPanel,
  type Loggia,
} from "./katharinenRearLayout";

type Box = FacadeBox & { rotationZ?: number };
const RearSkin = ({ p, tiles }: { p: RearPanel; tiles: CanvasTexture }) => {
  const m = useMemo(() => {
    const wall = attachedWallGeometry(p),
      frames: Box[] = [],
      glass: Box[] = [],
      details: Box[] = [],
      metal: Box[] = [],
      interiors: Box[] = [];
    const f = boxAdder(frames),
      g = boxAdder(glass),
      d = boxAdder(details),
      s = boxAdder(metal),
      i = boxAdder(interiors);
    const { left, right, bottom, top } = p.bounds;
    const plinth =
      p.profile === "paired"
        ? attachedWallGeometry({
            ...p,
            bounds: { ...p.bounds, top: bottom + 0.76 },
            apertures: p.apertures.filter((o) => o.kind === "vent"),
          })
        : null;
    for (const o of p.apertures) {
      if (o.display === false || p.profile === "outer" || o.kind === "portal")
        continue;
      const { x, y, width: w, height: h } = o;
      if (o.kind === "vent") {
        i(x, y, -0.15, w, h, 0.03, "#414c4b");
        for (let n = 0; n < 4; n++)
          s(
            x,
            y - h / 2 + ((n + 0.5) * h) / 4,
            -0.01,
            w,
            0.017,
            0.05,
            "#a2aaa3",
          );
        continue;
      }
      for (const sign of [-1, 1]) {
        f(x + sign * (w / 2 - 0.032), y, -0.055, 0.064, h, 0.11, "#edf0e7");
        f(x, y + sign * (h / 2 - 0.032), -0.055, w, 0.064, 0.11, "#edf0e7");
      }
      for (let pane = 0; pane < o.panes; pane++) {
        g(
          x - w / 2 + ((pane + 0.5) * w) / o.panes,
          y,
          -0.087,
          w / o.panes - 0.075,
          h - 0.1,
          0.02,
          "#a8b9b8",
        );
        if (pane)
          f(
            x - w / 2 + (pane * w) / o.panes,
            y,
            -0.05,
            0.044,
            h - 0.08,
            0.09,
            "#e9eee5",
          );
      }
      i(x, y, -0.9, w, h, 0.03, "#414d48");
      if (o.kind === "door")
        s(x + w * 0.3, y - 0.06, 0.005, 0.024, 0.2, 0.04, "#b1b8ae");
      else {
        d(x, y - h / 2 - 0.025, 0.025, w + 0.12, 0.045, 0.18, "#d1d7cd");
        const seed = groundNoise(o.column + 43, o.row + 17);
        if (seed < 0.25)
          i(x - w * 0.18, y, -0.14, w * 0.58, h - 0.1, 0.012, "#d3d8ca");
        if (seed > 0.78 && p.profile !== "back") {
          const fraction = seed > 0.96 ? 0.94 : 0.4;
          d(
            x,
            y + h / 2 - (h * fraction) / 2,
            -0.035,
            w - 0.11,
            h * fraction,
            0.025,
            "#d0d6ca",
          );
          for (let n = 0; n < (h * fraction) / 0.045; n++)
            d(
              x,
              y + h / 2 - 0.025 - n * 0.045,
              -0.02,
              w - 0.12,
              0.009,
              0.006,
              "#a8b3a5",
            );
        }
      }
    }
    if (p.profile === "paired") {
      const pitch = (right - left - 1.8) / 16;
      for (let bay = 0; bay < 16; bay++)
        for (let row = 0; row < 10; row++) {
          const x = left + 0.9 + (bay + 0.5) * pitch + (row % 2 ? 0.65 : -0.65),
            sill = bottom + 2.15 + (row * (top - bottom - 3.3)) / 9 - 0.74;
          for (const y of [sill - 0.49, sill + 0.23]) {
            s(x, y, 0.35, 1.08, 0.025, 0.025, "#b8c2b9");
            for (const sign of [-1, 1])
              s(x + sign * 0.53, y, 0.18, 0.025, 0.025, 0.35, "#b8c2b9");
          }
          for (let n = 0; n < 9; n++)
            s(
              x - 0.51 + n * 0.1275,
              sill - 0.13,
              0.35,
              0.013,
              0.72,
              0.014,
              "#b8c2b9",
            );
          d(x, sill - 0.035, 0.26, 0.87, 0.17, 0.19, "#cbd2c4");
          if (groundNoise(bay + 9, row + 3) > 0.7) {
            d(x, sill + 0.07, 0.27, 0.76, 0.1, 0.13, "#587745");
            for (let n = 0; n < 5; n++)
              d(
                x - 0.3 + n * 0.15,
                sill + 0.14,
                0.3,
                0.055,
                0.04,
                0.055,
                (bay + row + n) % 3 ? "#bd5968" : "#e5e3d6",
              );
          }
        }
    }
    d(
      (left + right) / 2,
      top - 0.045,
      0.035,
      right - left,
      0.09,
      0.16,
      "#8b9895",
    );
    return {
      wall,
      plinth,
      frames,
      glass,
      details,
      metal,
      interiors,
      rotation: horizontalBasisRotation(p.tangent, p.normal),
    };
  }, [p]);
  useEffect(
    () => () => {
      m.wall.dispose();
      m.plinth?.dispose();
    },
    [m],
  );
  return (
    <group
      position={p.origin}
      quaternion={m.rotation}
      name={`Katharinen rear ${p.profile} ${p.buildingId.slice(-1)} source ${p.source.sourceWallIndex}`}
    >
      <mesh geometry={m.wall} castShadow receiveShadow>
        <meshStandardMaterial
          color={p.profile === "connector" ? "#a2adb5" : "#dce0d4"}
          map={p.profile === "connector" ? tiles : null}
          roughness={0.9}
        />
      </mesh>
      {m.plinth && (
        <mesh geometry={m.plinth} position={[0, 0, 0.006]} receiveShadow>
          <meshStandardMaterial color="#9da59b" roughness={0.94} />
        </mesh>
      )}
      <FacadeBatch boxes={m.frames} />
      <FacadeBatch boxes={m.glass} glass />
      <FacadeBatch boxes={m.interiors} />
      <FacadeBatch boxes={m.details} />
      <FacadeBatch boxes={m.metal} metalness={0.32} roughness={0.5} />
    </group>
  );
};

const LoggiaDetails = ({
  p,
  back,
  units,
}: {
  p: RearPanel;
  back: RearPanel;
  units: Loggia[];
}) => {
  const m = useMemo(() => {
    const structure: Box[] = [],
      guards: Box[] = [],
      metal: Box[] = [],
      props: Box[] = [];
    const d = boxAdder(structure),
      g = boxAdder(guards),
      s = boxAdder(metal),
      f = boxAdder(props);
    for (const o of p.apertures.filter((o) => o.display !== false)) {
      const u = units[o.column],
        x = o.x,
        w = u.width,
        floor = u.floor;
      const rear = back.origin
        .clone()
        .addScaledVector(back.tangent, (u.z - back.origin.z) / back.tangent.z);
      const front = p.origin.clone().addScaledVector(p.tangent, x);
      const depth = Math.abs(rear.sub(front).dot(p.normal));
      d(x, floor + 0.075, -depth / 2, w, 0.15, depth, "#c9d0c3");
      d(x, floor + u.height + 0.15, -depth / 2, w, 0.13, depth, "#d8ddcf");
      for (const sign of [-1, 1])
        d(
          x + sign * (w / 2 + 0.025),
          floor + u.height / 2 + 0.15,
          -depth / 2,
          0.095,
          u.height,
          depth,
          "#e0e4d8",
        );
      g(x, floor + 0.54, 0.025, w - 0.1, 0.78, 0.075, "#d7d8c1");
      for (let n = 1; n < Math.ceil(w / 1.1); n++)
        g(
          x - w / 2 + (n * w) / Math.ceil(w / 1.1),
          floor + 0.54,
          0.066,
          0.012,
          0.76,
          0.006,
          "#b8c0af",
        );
      for (const y of [floor + 0.95, floor + 1.1])
        s(x, y, 0.045, w - 0.1, 0.024, 0.024, "#a9b5ad");
      for (let n = 0; n <= 4; n++)
        s(
          x - w / 2 + 0.08 + (n * (w - 0.16)) / 4,
          floor + 1.015,
          0.045,
          0.018,
          0.17,
          0.022,
          "#a9b5ad",
        );
      const seed = groundNoise(o.column + 5, u.row + 12);
      if (seed > 0.83 && !u.partial) {
        const colors =
          seed > 0.94
            ? ["#b98565", "#e5dec7"]
            : seed > 0.89
              ? ["#789177", "#e0dfcc"]
              : ["#d9cfb0", "#efe8d5"];
        for (let n = 0; n < 16; n++) {
          const px = x - w * 0.46 + ((n + 0.5) * w * 0.92) / 16;
          f(
            px,
            floor + u.height - 0.02,
            -depth * 0.45,
            (w * 0.92) / 16,
            0.04,
            depth * 0.94,
            colors[n % 2],
          );
          f(
            px,
            floor + u.height - 0.12,
            0.02,
            (w * 0.92) / 16,
            0.2,
            0.035,
            colors[n % 2],
          );
        }
      }
      if (seed < 0.23 && !u.partial) {
        f(x - w * 0.21, floor + 1.02, 0.08, 0.95, 0.18, 0.19, "#9ca68c");
        f(x - w * 0.21, floor + 1.16, 0.08, 0.87, 0.14, 0.17, "#567348");
        for (let n = 0; n < 6; n++)
          f(
            x - w * 0.21 - 0.36 + n * 0.14,
            floor + 1.25,
            0.13,
            0.06,
            0.05,
            0.06,
            (o.column + n) % 3 ? "#b7596a" : "#deded0",
          );
      }
    }
    return {
      structure,
      guards,
      metal,
      props,
      rotation: horizontalBasisRotation(p.tangent, p.normal),
    };
  }, [p, back, units]);
  return (
    <group
      position={p.origin}
      quaternion={m.rotation}
      name="Recessed rear loggias inside the source footprint"
    >
      <FacadeBatch boxes={m.structure} />
      <FacadeBatch boxes={m.guards} />
      <FacadeBatch boxes={m.metal} metalness={0.3} />
      <FacadeBatch boxes={m.props} />
    </group>
  );
};

const RearPassage = ({
  data,
  panels,
  z,
}: {
  data: NeighborhoodData;
  panels: RearPanel[];
  z: number;
}) => {
  const m = useMemo(() => {
    const p = panels.find(
      (p) =>
        p.profile === "connector" &&
        p.apertures.some(
          (o) =>
            o.kind === "portal" &&
            Math.abs(p.origin.z + p.tangent.z * o.x - z) < 0.1,
        ),
    )!;
    const x = (z - p.origin.z) / p.tangent.z,
      position = p.origin.clone().addScaledVector(p.tangent, x);
    const east = katharinenAttachedPanels(data).find(
      (p) =>
        p.finish === "blue" &&
        p.apertures.some(
          (o) =>
            o.kind === "portal" &&
            Math.abs(p.origin.z + p.tangent.z * o.x - z) < 0.1,
        ),
    )!;
    const floor =
      terrainSurfaceHeight(data, east.origin.x + east.normal.x * 2.6, z) + 1.18;
    const grade = terrainSurfaceHeight(data, position.x + p.normal.x * 2.6, z),
      boxes: Box[] = [],
      metal: Box[] = [],
      rails: { a: [number, number, number]; b: [number, number, number] }[] =
        [];
    const d = boxAdder(boxes),
      s = boxAdder(metal),
      width = 4.4,
      ceiling = 13.25;
    d(0, floor - 0.06, -1.7, width, 0.12, 3.4, "#aaafa1");
    d(0, ceiling - 0.04, -1.7, width, 0.08, 3.4, "#e4dfc9");
    for (const sign of [-1, 1])
      d(
        sign * (width / 2 + 0.025),
        (floor + ceiling) / 2,
        -1.7,
        0.05,
        ceiling - floor,
        3.4,
        "#e2dfce",
      );
    for (let n = 0; n < 7; n++) {
      const h = ((floor - grade) * (7 - n)) / 7;
      d(0, grade + h / 2, (n + 0.5) * 0.33, width, h, 0.33, "#a8ada4");
    }
    for (const sign of [-1, 1]) {
      rails.push({
        a: [sign * 2.05, floor + 0.98, 0],
        b: [sign * 2.05, grade + 0.98, 2.4],
      });
      for (let n = 0; n <= 3; n++) {
        const h = floor + ((grade - floor) * n) / 3;
        s(sign * 2.05, h + 0.48, n * 0.8, 0.033, 0.96, 0.033, "#b6c0b7");
      }
    }
    return {
      position,
      rotation: horizontalBasisRotation(p.tangent, p.normal),
      boxes,
      metal,
      rails,
    };
  }, [data, panels, z]);
  return (
    <group
      position={m.position}
      quaternion={m.rotation}
      name="Rear entrance passage and garden steps"
    >
      <FacadeBatch boxes={m.boxes} />
      <FacadeBatch boxes={m.metal} metalness={0.4} />
      {m.rails.map((rail, n) => (
        <KatharinenRailBeam key={n} rail={rail} />
      ))}
      <pointLight
        position={[0, 12.4, -1.4]}
        color="#fff0c8"
        intensity={45}
        distance={5}
        decay={2}
      />
    </group>
  );
};

export const KatharinenRearFacade = ({ data }: { data: NeighborhoodData }) => {
  const m = useMemo(
    () => ({
      panels: katharinenRearPanels(data),
      units: katharinenRearLoggias(),
      tiles: katharinenTileTexture(),
    }),
    [data],
  );
  useEffect(() => () => m.tiles.dispose(), [m]);
  return (
    <group name="Katharinen west rear facade, existing source sections only">
      {m.panels.map((p) => (
        <RearSkin
          key={`${p.buildingId}:${p.source.sourceWallIndex}`}
          p={p}
          tiles={m.tiles}
        />
      ))}
      {m.panels
        .filter((p) => p.profile === "outer")
        .map((p) => (
          <LoggiaDetails
            key={p.buildingId}
            p={p}
            back={
              m.panels.find(
                (b) => b.profile === "back" && b.buildingId === p.buildingId,
              )!
            }
            units={m.units}
          />
        ))}
      <RearPassage data={data} panels={m.panels} z={-112.57} />
      <RearPassage data={data} panels={m.panels} z={-237.02} />
    </group>
  );
};
