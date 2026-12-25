import { useEffect, useMemo } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { boxAdder } from "./boxLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { horizontalBasisRotation } from "./sceneGeometry";
import { facadeWallGeometry } from "./facadeGeometry";
import { groundSurfaceGeometry, groundNoise } from "./groundSurfaceGeometry";
import {
  sealedCellarWells,
  sealedDiamondScreen,
  sealedRowPanels,
  SEALED_ROW_PITCH,
  type SealedPanel,
} from "./zscherbenerSealedLayout";

const concreteTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const coarse = groundNoise(Math.floor(x / 17), Math.floor(y / 29));
      const shade = 224 + groundNoise(x, y) * 20 + coarse * 9;
      const i = (y * 256 + x) * 4;
      pixels.data[i] = shade;
      pixels.data[i + 1] = shade + 1;
      pixels.data[i + 2] = shade + 2;
      pixels.data[i + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(0.25, 0.25);
  texture.anisotropy = 8;
  return texture;
};

const SealedFace = ({
  p,
  texture,
}: {
  p: SealedPanel;
  texture: CanvasTexture;
}) => {
  const m = useMemo(() => {
    const frame: FacadeBox[] = [],
      glass: FacadeBox[] = [],
      solid: FacadeBox[] = [],
      metal: FacadeBox[] = [];
    const f = boxAdder(frame),
      g = boxAdder(glass),
      d = boxAdder(solid),
      s = boxAdder(metal);
    const b = p.bounds;
    const wall = facadeWallGeometry(
      p.polygon,
      p.apertures.filter((o) => !["cement", "shutter"].includes(o.kind)),
      0.24,
    );
    const screens = p.apertures
      .filter((o) => o.kind === "screen")
      .map((o) => ({ o, ...sealedDiamondScreen(o) }));
    const joinery = (
      x: number,
      y: number,
      w: number,
      h: number,
      panes: number,
      z = -0.08,
    ) => {
      for (const sign of [-1, 1]) {
        f(x + sign * (w / 2 - 0.032), y, z, 0.064, h, 0.11, "#e3e7e4");
        f(x, y + sign * (h / 2 - 0.032), z, w, 0.064, 0.11, "#e5e8e4");
      }
      for (let n = 1; n < panes; n++)
        f(x - w / 2 + (w * n) / panes, y, z, 0.046, h, 0.1, "#e9e9df");
      d(x, y - h / 2 - 0.035, z + 0.07, w + 0.12, 0.065, 0.21, "#aeb4ac");
      g(x, y, z - 0.058, w - 0.08, h - 0.08, 0.025, "#65798b");
      d(x, y, z - 0.35, w, h, 0.02, "#27333c");
    };
    const ribs = (
      x: number,
      y: number,
      w: number,
      h: number,
      z: number,
      color = "#d2d0b4",
    ) => {
      d(x, y, z, w, h, 0.045, color);
      const count = Math.max(1, Math.floor(w / 0.085));
      for (let n = 0; n < count; n++)
        d(
          x - w / 2 + ((n + 0.5) * w) / count,
          y,
          z + 0.033,
          0.025,
          h,
          0.035,
          "#e0dfc8",
        );
    };
    const roughSeal = (
      x: number,
      y: number,
      w: number,
      h: number,
      z: number,
      seed: number,
    ) => {
      d(x, y, z, w + 0.1, h + 0.1, 0.045, "#c9ccc5");
      d(x, y, z + 0.025, w, h, 0.035, "#747c7a");
      // Uneven pale mortar margins, rather than a clean new window surround.
      for (let n = 0; n < 12; n++) {
        const noise = groundNoise(seed + n, seed * 7) * 0.065;
        for (const sign of [-1, 1])
          d(
            x + sign * (w / 2 - 0.035) + noise,
            y - h / 2 + ((n + 0.5) * h) / 12,
            z + 0.05,
            0.09 + noise,
            h / 12 + 0.01,
            0.018,
            "#c7cac3",
          );
      }
      for (const sign of [-1, 1])
        d(x, y + sign * (h / 2 - 0.03), z + 0.05, w, 0.08, 0.018, "#bfc4bd");
    };
    if (p.profile === "north") {
      const top = b.top;
      // Recessed concrete panel joints. No invented fresh facade cladding.
      for (let row = 0; row < 11; row++)
        d(
          (b.left + b.right) / 2,
          top - 0.2 - row * SEALED_ROW_PITCH,
          0.008,
          b.right - b.left,
          0.028,
          0.012,
          "#717c7c",
        );
      for (const bay of p.bays)
        d(
          bay.x - bay.width / 2,
          b.bottom + (top - b.bottom) / 2,
          0.007,
          0.024,
          top - b.bottom,
          0.014,
          "#6f7a7b",
        );
      for (let row = 0; row < 10; row++)
        for (let column = 0; column < p.bays.length; column++) {
          if ([2, 5, 8].includes(row) && column >= 2 && column <= 4) continue;
          if (row === 0) continue;
          const bay = p.bays[column],
            units = p.apertures.filter(
              (o) => o.row === row && o.bay === column,
            ),
            y = units[0].y;
          ribs(bay.x, y - 0.79, bay.width - 0.2, 0.19, 0.025);
          if (units.length === 2) {
            const a = units[0],
              c = units[1],
              l = a.x + a.width / 2,
              r = c.x - c.width / 2;
            if (r - l > 0.08) ribs((l + r) / 2, y, r - l - 0.02, 1.48, 0.023);
          }
        }
      // Dark foundation strip and small locked basement vents.
      d(
        (b.left + b.right) / 2,
        b.bottom + 0.38,
        0.025,
        b.right - b.left,
        0.72,
        0.055,
        "#5c6866",
      );
      for (const bay of p.bays) {
        d(bay.x, b.bottom + 0.64, 0.07, 0.64, 0.38, 0.035, "#a9b5b1");
        d(bay.x, b.bottom + 0.64, 0.092, 0.53, 0.28, 0.025, "#596663");
        for (let n = 0; n < 5; n++)
          s(
            bay.x - 0.22 + n * 0.11,
            b.bottom + 0.64,
            0.12,
            0.025,
            0.29,
            0.03,
            "#9aa9a5",
          );
      }
      // A restrained streaked parapet, with no speculative roof equipment.
      d(
        (b.left + b.right) / 2,
        top - 0.29,
        0.015,
        b.right - b.left,
        0.42,
        0.04,
        "#a1a7a3",
      );
      for (let n = 0; n < Math.floor(b.right / 0.8); n++) {
        const height = 0.1 + Math.abs(groundNoise(n, p.house)) * 0.22;
        d(
          0.4 + n * 0.8,
          top - height / 2,
          0.04,
          0.25,
          height,
          0.015,
          "#b9bdb4",
        );
      }
    }
    for (const o of p.apertures) {
      const { x, y, width: w, height: h } = o;
      if (o.kind === "screen") {
        d(x, y, -0.48, w, h, 0.035, "#36464b");
        const screen = screens.find((t) => t.o === o)!;
        if (o.panes)
          joinery(x + screen.windowX, y + 0.16, 0.96, 1.32, 1, 0.025);
      } else if (o.kind === "window") joinery(x, y, w, h, o.panes);
      else if (o.kind === "cement")
        roughSeal(x, y, w, h, 0.025, o.bay + p.house * 9);
      else if (o.kind === "shutter") {
        d(x, y, 0.032, w + 0.1, h + 0.1, 0.045, "#aab2a8");
        d(x, y, 0.065, w, h, 0.03, "#d3d5c9");
        for (let n = 0; n < 23; n++)
          d(
            x,
            y - h / 2 + ((n + 0.5) * h) / 23,
            0.085,
            w,
            0.009,
            0.02,
            "#aeb6ac",
          );
      } else if (o.kind === "loggia") {
        const depth = 1.38,
          floor = y - h / 2;
        d(x, y, -depth, w, h, 0.15, "#c2c6b7");
        d(x, floor + 0.06, -depth / 2, w, 0.12, depth, "#929c96");
        for (const sign of [-1, 1])
          d(
            x + sign * (w / 2 - 0.04),
            y,
            -depth / 2,
            0.08,
            h,
            depth,
            "#b5beb6",
          );
        joinery(x - w * 0.28, floor + 1.21, 1.08, 2.1, 1, -depth + 0.24);
        joinery(x + w * 0.25, y + 0.17, 1.38, 1.35, 2, -depth + 0.24);
        ribs(x, floor + 0.52, w - 0.12, 0.8, 0.03, "#c7c7ad");
        for (const yy of [floor + 0.17, floor + 1.04])
          s(x, yy, 0.03, w - 0.08, 0.027, 0.035, "#4e5e5c");
        for (let n = 0; n <= 9; n++)
          s(
            x - w / 2 + 0.1 + ((w - 0.2) * n) / 9,
            floor + 0.59,
            0.055,
            0.019,
            0.88,
            0.027,
            "#5a6660",
          );
      } else if (o.kind === "portal" && p.profile === "north") {
        roughSeal(x, y, 1.75, 2.05, -0.26, p.house);
        s(x + 0.66, y, -0.21, 0.05, 0.2, 0.045, "#3e4d4d");
      }
    }
    if (p.profile === "porch") {
      const w = b.right - b.left,
        h = b.top - b.bottom,
        center = (b.left + b.right) / 2;
      for (let n = 0; n < Math.floor(w / 0.115); n++) {
        const x = b.left + 0.055 + n * 0.115;
        if (p.apertures.some((o) => Math.abs(x - o.x) < o.width / 2 + 0.03))
          continue;
        d(x, b.bottom + h / 2, 0.025, 0.045, h - 0.3, 0.055, "#cbd0c8");
        d(x, b.top - 0.48, 0.062, 0.045, 0.45, 0.022, "#364544");
      }
      d(center, b.top - 0.13, 0.08, w + 0.03, 0.21, 0.19, "#919b96");
      d(center, b.bottom + 0.27, 0.03, w, 0.54, 0.1, "#717e76");
      const front = Math.abs(p.normal.z) > 0.9;
      if (
        front &&
        !p.apertures.length &&
        p.buildingId !== "DEST_DESTLIKA0000SG0E"
      ) {
        roughSeal(center, b.bottom + 1.77, 2.45, 2.65, 0.1, p.house);
        d(center, b.bottom + 1.77, 0.17, 0.06, 2.65, 0.025, "#bac3b9");
      }
      const portal = p.apertures[0];
      if (portal) {
        const floor = b.bottom + 1.08,
          depth = 6.25,
          stepCount = 8;
        for (let n = 0; n < stepCount; n++) {
          const rise = ((floor - b.bottom) * (n + 1)) / stepCount;
          d(
            portal.x,
            b.bottom + rise / 2,
            -0.18 - (n + 0.5) * 0.31,
            portal.width - 0.1,
            rise,
            0.31,
            "#949b90",
          );
        }
        d(
          portal.x,
          floor - 0.065,
          -(depth + stepCount * 0.31) / 2,
          portal.width,
          0.13,
          depth - stepCount * 0.31,
          "#8d988e",
        );
        for (const sign of [-1, 1])
          d(
            portal.x + sign * (portal.width / 2 + 0.04),
            b.bottom + 1.9,
            -depth / 2,
            0.08,
            3.8,
            depth,
            "#c2c7ba",
          );
      }
    }
    if (p.profile === "east") {
      // The ground loggia is sealed across its full opening; the nine upper
      // loggias stay genuinely recessed, bounded by the original gable plane.
      const opening = p.apertures[0];
      roughSeal(opening.x, b.bottom + 2.2, opening.width, 2.85, 0.025, 77);
      for (let n = 1; n < 6; n++)
        d(
          opening.x - opening.width / 2 + (n * opening.width) / 6,
          b.bottom + 2.2,
          0.095,
          0.075,
          2.85,
          0.015,
          "#c4c9bf",
        );
      for (let row = 0; row < 11; row++)
        d(
          (b.left + b.right) / 2,
          b.top - 0.2 - row * SEALED_ROW_PITCH,
          0.008,
          b.right - b.left,
          0.03,
          0.018,
          "#7d8886",
        );
    }
    return { wall, screens, frame, glass, solid, metal };
  }, [p]);
  useEffect(
    () => () => {
      m.wall.dispose();
      m.screens.forEach((s) => s.geometry.dispose());
    },
    [m],
  );
  return (
    <group
      position={p.origin}
      quaternion={horizontalBasisRotation(p.tangent, p.normal)}
    >
      <mesh geometry={m.wall} castShadow receiveShadow>
        <meshStandardMaterial
          color={
            p.profile === "porch"
              ? "#bdc4bb"
              : p.profile === "east"
                ? "#b3bbb3"
                : "#8d9898"
          }
          roughness={0.96}
          map={texture}
        />
      </mesh>
      {m.screens.map(({ o, geometry }) => (
        <mesh
          key={`${o.row}-${o.bay}`}
          geometry={geometry}
          position={[o.x, o.y, 0.025]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#e4e6dc" roughness={0.87} />
        </mesh>
      ))}
      <FacadeBatch boxes={m.frame} />
      <FacadeBatch boxes={m.glass} glass />
      <FacadeBatch boxes={m.solid} />
      <FacadeBatch boxes={m.metal} metalness={0.5} />
    </group>
  );
};

const CellarWells = ({ data }: { data: NeighborhoodData }) => {
  const wells = useMemo(() => sealedCellarWells(data), [data]);
  return (
    <group name="North cellar stairwells cut into the original terrain">
      {wells.map((w) => {
        const boxes: FacadeBox[] = [],
          metal: FacadeBox[] = [],
          d = boxAdder(boxes),
          s = boxAdder(metal);
        const x = w.center,
          depth = w.depth,
          mid = (w.grade + w.floor) / 2;
        d(x, w.floor - 0.09, depth / 2, w.width, 0.18, depth, "#626f68");
        for (const sign of [-1, 1]) {
          const side = x + sign * (w.width / 2 + 0.1);
          d(
            side,
            mid + 0.1,
            depth / 2,
            0.2,
            w.grade - w.floor + 0.2,
            depth + 0.2,
            "#9da99c",
          );
          d(side, w.grade + 0.1, depth / 2, 0.26, 0.12, depth + 0.2, "#bec5b6");
          s(side, w.grade + 0.94, depth / 2, 0.035, 0.035, depth, "#354440");
          for (let n = 0; n < 16; n++)
            s(
              side,
              w.grade + 0.5,
              (depth * n) / 15,
              0.025,
              0.85,
              0.025,
              "#3b4943",
            );
        }
        // A complete front guard and short-end returns surround the broad
        // lightwell. Only the far, building-side stair-top access stays open.
        for (const [v, from, to] of [
          [0, 0, w.width],
          [depth, w.width / 2, w.width],
        ]) {
          s(
            (from + to) / 2,
            w.grade + 0.94,
            v,
            to - from,
            0.035,
            0.035,
            "#3d5148",
          );
          for (let n = 0; n <= Math.ceil((to - from) / 0.28); n++) {
            const xx = from + ((to - from) * n) / Math.ceil((to - from) / 0.28);
            s(xx, w.grade + 0.5, v, 0.025, 0.85, 0.025, "#3d5148");
          }
        }
        const flight = w.flight;
        for (let n = 0; n < flight.risers; n++) {
          const h = ((w.grade - w.floor - 0.035) * (n + 1)) / flight.risers;
          const run = (flight.end - flight.start) / flight.risers;
          d(
            flight.x,
            w.floor + h / 2,
            flight.start + (n + 0.5) * run,
            flight.width - 0.06,
            h,
            run,
            "#919b8e",
          );
        }
        for (const side of [0.12, flight.width - 0.12]) {
          for (let n = 0; n < 4; n++) {
            const fraction = n / 3,
              foot = w.floor + (w.grade - w.floor) * fraction;
            s(
              side,
              foot + 0.46,
              flight.start + (flight.end - flight.start) * fraction,
              0.025,
              0.92,
              0.025,
              "#3d5148",
            );
          }
        }
        d(x, mid, 0.035, w.width + 0.2, w.grade - w.floor, 0.12, "#7d8c80");
        d(x, w.floor + 0.86, 0.12, 1.05, 1.72, 0.055, "#394d4b");
        s(x + 0.38, w.floor + 0.85, 0.17, 0.04, 0.18, 0.045, "#9ca8a1");
        d(x, w.floor + 0.014, 0.6, 0.34, 0.025, 0.22, "#334641");
        return (
          <group
            key={w.house}
            position={w.p.origin}
            quaternion={horizontalBasisRotation(w.p.tangent, w.p.normal)}
          >
            <FacadeBatch boxes={boxes} />
            <FacadeBatch boxes={metal} metalness={0.5} />
            {[0.12, flight.width - 0.12].map((side) => (
              <mesh
                key={side}
                position={[
                  side,
                  (w.floor + w.grade) / 2 + 0.92,
                  (flight.start + flight.end) / 2,
                ]}
                rotation={[
                  Math.atan2(flight.end - flight.start, w.grade - w.floor),
                  0,
                  0,
                ]}
                castShadow
              >
                <cylinderGeometry
                  args={[
                    0.022,
                    0.022,
                    Math.hypot(flight.end - flight.start, w.grade - w.floor),
                    8,
                  ]}
                />
                <meshStandardMaterial
                  color="#3d5148"
                  roughness={0.65}
                  metalness={0.45}
                />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

export const ZscherbenerSealedFacade = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const panels = useMemo(() => sealedRowPanels(data), [data]),
    texture = useMemo(concreteTexture, []);
  const paving = useMemo(() => {
    const patches = panels
      .filter((p) => p.profile === "north")
      .map((p) => {
        const polygon = [
          [p.bounds.left, 6.4],
          [p.bounds.right, 6.4],
          [p.bounds.right, 10.5],
          [p.bounds.left, 10.5],
        ].map(([u, v]) => {
          const q = p.origin
            .clone()
            .addScaledVector(p.tangent, u)
            .addScaledVector(p.normal, v);
          return [q.x, q.z] as [number, number];
        });
        return {
          polygon,
          color: "#b7bbae",
          pitch: [0.5, 0.5] as [number, number],
          gap: 0.012,
          gridYaw: Math.atan2(-p.tangent.z, p.tangent.x),
        };
      });
    for (const w of sealedCellarWells(data)) {
      const polygon = [
        [0, w.depth + 0.12],
        [6.4 - 0.18, w.depth + 0.12],
        [6.4 - 0.18, w.depth + 1.25],
        [0, w.depth + 1.25],
      ].map(([u, v]) => {
        const q = w.world(u, v);
        return [q.x, q.z] as [number, number];
      });
      patches.push({
        polygon,
        color: "#b7bbae",
        pitch: [0.5, 0.5],
        gap: 0.012,
        gridYaw: Math.atan2(-w.p.tangent.z, w.p.tangent.x),
      });
    }
    return {
      base: groundSurfaceGeometry(
        data,
        patches.map((p) => ({ ...p, gap: 0, color: "#7b857c" })),
        0.003,
      ),
      tiles: groundSurfaceGeometry(data, patches, 0.006),
    };
  }, [panels, data]);
  useEffect(
    () => () => {
      texture.dispose();
      paving.base.dispose();
      paving.tiles.dispose();
    },
    [texture, paving],
  );
  return (
    <group name="Zscherbener Strasse 12–15 — sealed north facade and east loggias">
      {panels.map((p, i) => (
        <SealedFace key={i} p={p} texture={texture} />
      ))}
      <CellarWells data={data} />
      <mesh geometry={paving.base} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <mesh geometry={paving.tiles} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.93} />
      </mesh>
    </group>
  );
};
