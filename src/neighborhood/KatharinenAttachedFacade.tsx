import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  Quaternion,
} from "three";
import type { BufferGeometry } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { terrainSurfaceHeight } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { boxAdder } from "./boxLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { horizontalBasisRotation } from "./sceneGeometry";
import { groundNoise } from "./groundSurfaceGeometry";
import {
  attachedScreenGeometry,
  attachedWallGeometry,
  katharinenAttachedPanels,
  type AttachedPanel,
} from "./katharinenAttachedLayout";

export const katharinenTileTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f3f4f0";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#bdc3c4";
  ctx.fillRect(0, 0, 1.1, 64);
  ctx.fillRect(0, 0, 64, 1.1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / 0.35, 1 / 0.35);
  texture.anisotropy = 8;
  return texture;
};
type Box = FacadeBox & { rotationZ?: number };
type Rail = { a: [number, number, number]; b: [number, number, number] };
export const KatharinenRailBeam = ({ rail }: { rail: Rail }) => {
  const a = new Vector3(...rail.a),
    b = new Vector3(...rail.b),
    direction = b.clone().sub(a);
  return (
    <mesh
      position={a.add(b).multiplyScalar(0.5)}
      quaternion={new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        direction.clone().normalize(),
      )}
      castShadow
    >
      <cylinderGeometry args={[0.023, 0.023, direction.length(), 8]} />
      <meshStandardMaterial color="#b4bfbb" metalness={0.6} roughness={0.42} />
    </mesh>
  );
};

const AttachedFace = ({
  p,
  data,
  screen,
  tiles,
}: {
  p: AttachedPanel;
  data: NeighborhoodData;
  screen: BufferGeometry;
  tiles: CanvasTexture;
}) => {
  const m = useMemo(() => {
    const wall = attachedWallGeometry(p),
      frames: Box[] = [],
      glass: Box[] = [],
      details: Box[] = [],
      inside: Box[] = [],
      metal: Box[] = [],
      rails: Rail[] = [];
    const f = boxAdder(frames),
      g = boxAdder(glass),
      d = boxAdder(details),
      i = boxAdder(inside),
      s = boxAdder(metal);
    const { left, right, bottom, top } = p.bounds;
    const blue = p.finish === "blue",
      porch = p.finish === "porch";
    const plinthTop = blue
      ? 10.65
      : porch || p.finish === "passage"
        ? bottom
        : 12.15;
    const plinth =
      plinthTop > bottom
        ? attachedWallGeometry({
            ...p,
            bounds: { ...p.bounds, top: plinthTop },
            apertures: p.apertures.filter(
              (o) => o.y - o.height / 2 < plinthTop,
            ),
          })
        : null;
    for (const o of p.apertures) {
      if (o.display === false) continue;
      const { x, y, width: w, height: h } = o;
      if (o.kind === "portal") {
        if (!porch) continue; // The two broad connector mouths are assembled once below.
        const floor = y - h / 2,
          depth = 6.2;
        d(x, floor - 0.06, -depth / 2, w, 0.12, depth, "#a6aaa2");
        d(x, y + h / 2 - 0.025, -depth / 2, w, 0.05, depth, "#e4e0ce");
        for (const sign of [-1, 1])
          d(
            x + sign * (w / 2 + 0.03),
            y,
            -depth / 2,
            0.06,
            h,
            depth,
            "#e0dfd3",
          );
        const ground = terrainSurfaceHeight(
          data,
          p.origin.x + p.normal.x * 2.7,
          p.origin.z + p.tangent.z * x + p.normal.z * 2.7,
        );
        for (let n = 0; n < 8; n++) {
          const height = ((floor - ground) * (8 - n)) / 8;
          d(
            x,
            ground + height / 2,
            0.15 + (n + 0.5) * 0.3,
            w,
            height,
            0.3,
            "#a5aba5",
          );
        }
        for (const sign of [-1, 1]) {
          const u = x + sign * (w / 2 - 0.13);
          rails.push({ a: [u, floor + 1, 0.05], b: [u, ground + 1, 2.55] });
          for (let n = 0; n < 4; n++) {
            const out = n * 0.8,
              foot = floor + ((ground - floor) * out) / 2.5;
            s(u, foot + 0.48, out, 0.035, 0.96, 0.035, "#adb8b4");
          }
        }
        continue;
      }
      if (o.kind === "vent") {
        i(x, y, -0.13, w, h, 0.025, "#4e5e67");
        for (let n = 0; n < 5; n++)
          s(
            x,
            y - h / 2 + ((n + 0.5) * h) / 5,
            -0.015,
            w,
            0.016,
            0.06,
            "#9aa7ad",
          );
        continue;
      }
      const screened = o.kind === "screen",
        door = o.kind === "door",
        recess = screened ? -0.38 : -0.065;
      const frame = door ? "#68766d" : "#ebeee7";
      for (const sign of [-1, 1]) {
        f(x + sign * (w / 2 - 0.035), y, recess, 0.07, h, 0.11, frame);
        f(x, y + sign * (h / 2 - 0.035), recess, w, 0.07, 0.11, frame);
      }
      if (!screened)
        d(x, y + h / 2 + 0.035, -0.01, w + 0.04, 0.07, 0.09, "#73818a");
      for (let pane = 0; pane < o.panes; pane++) {
        const px = x - w / 2 + ((pane + 0.5) * w) / o.panes;
        g(px, y, recess - 0.03, w / o.panes - 0.075, h - 0.1, 0.02, "#a4b8bc");
        if (pane)
          f(
            x - w / 2 + (pane * w) / o.panes,
            y,
            recess,
            0.045,
            h - 0.08,
            0.09,
            frame,
          );
      }
      i(x, y, -1.25, w, h, 0.03, "#414b48");
      if (door) {
        for (const sign of [-1, 1])
          s(x + sign * 0.09, y - 0.1, 0.015, 0.025, 0.42, 0.04, "#b7bdb5");
      } else {
        const seed = groundNoise(o.column + 31, o.row + 8);
        if (seed < 0.34)
          i(
            x - w * 0.18,
            y,
            recess - 0.09,
            w * 0.55,
            h - 0.1,
            0.015,
            "#d1d6c9",
          );
        if (seed > 0.72 && !screened) {
          const fraction = seed > 0.94 ? 0.92 : 0.46;
          d(
            x,
            y + h / 2 - (h * fraction) / 2,
            recess + 0.035,
            w - 0.11,
            h * fraction,
            0.018,
            "#dce0d5",
          );
          for (let n = 0; n < (h * fraction) / 0.045; n++)
            d(
              x,
              y + h / 2 - 0.025 - n * 0.045,
              recess + 0.047,
              w - 0.12,
              0.009,
              0.005,
              "#aeb9af",
            );
        }
      }
      d(x, y - h / 2 - 0.025, 0.025, w + 0.12, 0.045, 0.18, "#d5dbd1");
    }
    d(
      (left + right) / 2,
      top - 0.045,
      0.035,
      right - left,
      0.09,
      0.16,
      "#8a969a",
    );
    return {
      wall,
      plinth,
      frames,
      glass,
      details,
      inside,
      metal,
      rails,
      rotation: horizontalBasisRotation(p.tangent, p.normal),
    };
  }, [p, data]);
  useEffect(
    () => () => {
      m.wall.dispose();
      m.plinth?.dispose();
    },
    [m],
  );
  const blue = p.finish === "blue",
    porch = p.finish === "porch";
  const porchColor = p.buildingId.endsWith("S") ? "#c6cbb7" : "#7c909c";
  return (
    <group
      position={p.origin}
      quaternion={m.rotation}
      name={`Katharinen attached ${p.buildingId.slice(-1)} source ${p.source.sourceWallIndex}`}
    >
      <mesh geometry={m.wall} castShadow receiveShadow>
        <meshStandardMaterial
          color={
            blue || p.finish === "passage"
              ? "#a6b0bd"
              : porch
                ? porchColor
                : "#d9ddd5"
          }
          map={blue || porch || p.finish === "passage" ? tiles : null}
          roughness={0.86}
        />
      </mesh>
      {m.plinth && (
        <mesh geometry={m.plinth} position={[0, 0, 0.006]} receiveShadow>
          <meshStandardMaterial
            color={blue ? "#d9ddd5" : "#aab5bc"}
            map={blue ? null : tiles}
            roughness={0.9}
          />
        </mesh>
      )}
      <FacadeBatch boxes={m.frames} />
      <FacadeBatch boxes={m.glass} glass />
      <FacadeBatch boxes={m.inside} />
      <FacadeBatch boxes={m.details} />
      <FacadeBatch boxes={m.metal} metalness={0.45} />
      {porch && p.normal.x > 0.9 && (
        <pointLight
          position={[(p.bounds.left + p.bounds.right) / 2, 11.9, -2.8]}
          color="#fff0c8"
          intensity={55}
          distance={7}
          decay={2}
        />
      )}
      {p.apertures
        .filter((o) => o.kind === "screen" && o.display !== false)
        .map((o) => (
          <mesh
            key={`${o.row}:${o.column}`}
            geometry={screen}
            position={[o.x, o.y, 0.08]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#e4e8dd" roughness={0.86} />
          </mesh>
        ))}
      {m.rails.map((rail, n) => (
        <KatharinenRailBeam key={n} rail={rail} />
      ))}
    </group>
  );
};

const ConnectorEntrance = ({
  data,
  z,
}: {
  data: NeighborhoodData;
  z: number;
}) => {
  const m = useMemo(() => {
    const panels = katharinenAttachedPanels(data).filter(
      (p) => p.finish === "blue" && Math.abs(p.origin.z - z) < 12,
    );
    const p = panels.find((p) => p.apertures.some((o) => o.kind === "portal"))!;
    const u = (z - p.origin.z) / p.tangent.z;
    const ground = terrainSurfaceHeight(data, p.origin.x + p.normal.x * 2.6, z);
    const floor = ground + 1.18,
      ceiling = 13.25,
      width = 4.4,
      boxes: Box[] = [],
      rails: Rail[] = [];
    const b = boxAdder(boxes);
    b(0, floor - 0.06, -3, width, 0.12, 6, "#aeb0a4");
    b(0, ceiling - 0.04, -3, width, 0.08, 6, "#e5e0cb");
    for (const sign of [-1, 1])
      b(
        sign * (width / 2 + 0.02),
        (floor + ceiling) / 2,
        -3,
        0.05,
        ceiling - floor,
        6,
        "#e2dfd0",
      );
    for (let n = 0; n < 7; n++) {
      const height = ((floor - ground) * (7 - n)) / 7;
      b(
        0,
        ground + height / 2,
        (n + 0.5) * 0.33,
        width,
        height,
        0.33,
        "#a6aaa3",
      );
    }
    // Recessed doors on the side walls leave the central entrance passage clear.
    for (const sign of [-1, 1]) {
      b(
        sign * (width / 2 - 0.025),
        floor + 1.15,
        -3,
        0.06,
        2.3,
        0.96,
        "#71827a",
      );
      b(
        sign * (width / 2 - 0.07),
        floor + 1.15,
        -3,
        0.025,
        2.12,
        0.8,
        "#8fa6a0",
      );
      rails.push({
        a: [sign * 2.05, floor + 0.95, 0],
        b: [sign * 2.05, ground + 0.95, 2.35],
      });
      for (let n = 0; n < 4; n++)
        b(
          sign * 2.05,
          floor + ((ground - floor) * n) / 3 + 0.46,
          n * 0.78,
          0.035,
          0.92,
          0.035,
          "#b6bfbb",
        );
    }
    return {
      boxes,
      rails,
      rotation: horizontalBasisRotation(p.tangent, p.normal),
      position: p.origin.clone().addScaledVector(p.tangent, u),
    };
  }, [data, z]);
  return (
    <group
      position={m.position}
      quaternion={m.rotation}
      name="Recessed tiled entrance passage"
    >
      <FacadeBatch boxes={m.boxes} />
      {m.rails.map((rail, n) => (
        <KatharinenRailBeam rail={rail} key={n} />
      ))}
      <pointLight
        position={[0, 12.5, -2.5]}
        color="#fff0c8"
        intensity={85}
        distance={8}
        decay={2}
      />
    </group>
  );
};

export const KatharinenAttachedFacade = ({
  data,
  excludeSourceFaces = [],
}: {
  data: NeighborhoodData;
  excludeSourceFaces?: readonly string[];
}) => {
  const m = useMemo(
    () => ({
      panels: katharinenAttachedPanels(data),
      screen: attachedScreenGeometry(),
      tiles: katharinenTileTexture(),
    }),
    [data],
  );
  useEffect(
    () => () => {
      m.screen.dispose();
      m.tiles.dispose();
    },
    [m],
  );
  return (
    <group name="Katharinen attached sections R–V, retained scene extent">
      {m.panels.filter(p=>!excludeSourceFaces.includes(`${p.buildingId}:${p.source.sourceWallIndex}`)).map((p) => (
        <AttachedFace
          key={`${p.buildingId}:${p.source.sourceWallIndex}`}
          p={p}
          data={data}
          screen={m.screen}
          tiles={m.tiles}
        />
      ))}
      <ConnectorEntrance data={data} z={-112.57} />
      <ConnectorEntrance data={data} z={-237.02} />
    </group>
  );
};
