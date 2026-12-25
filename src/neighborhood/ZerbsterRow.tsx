import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { boxAdder } from "./boxLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { horizontalBasisRotation } from "./sceneGeometry";
import { zerbsterScreenGeometry } from "./zerbsterLayout";
import {
  zerbsterRowPanels,
  zerbsterRowWallGeometry,
  type ZerbsterRowPanel,
} from "./zerbsterRowLayout";

const numberTexture = (number: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e8e4d7";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#303433";
  ctx.font = "bold 88px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(number), 64, 69);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

type Box = FacadeBox & { rotationZ?: number };
const RowFacade = ({ panel: p }: { panel: ZerbsterRowPanel }) => {
  const m = useMemo(() => {
    const wall = zerbsterRowWallGeometry(p),
      screens = p.apertures.filter((o) => o.kind === "screen");
    const screen = screens.length
      ? zerbsterScreenGeometry(screens[0].width, screens[0].height)
      : null;
    const frames: Box[] = [],
      glass: Box[] = [],
      metal: Box[] = [],
      interiors: Box[] = [],
      details: Box[] = [];
    const f = boxAdder(frames),
      g = boxAdder(glass),
      i = boxAdder(interiors),
      d = boxAdder(details),
      s = boxAdder(metal);
    const { left, right, bottom, top } = p.bounds;
    // Skin-colored plinth pieces have the same real vent/door cutouts as the wall.
    const cuts = p.apertures.filter(
      (o) => o.kind === "vent" || o.kind === "entrance",
    );
    const ys = [
      ...new Set([
        bottom,
        bottom + 0.65,
        ...cuts.flatMap((o) => [
          Math.max(bottom, o.y - o.height / 2),
          Math.min(bottom + 0.65, o.y + o.height / 2),
        ]),
      ]),
    ].sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) {
      const low = ys[j],
        high = ys[j + 1],
        mid = (low + high) / 2;
      const gaps = cuts
        .filter((o) => Math.abs(mid - o.y) < o.height / 2)
        .map((o) => [o.x - o.width / 2, o.x + o.width / 2])
        .sort((a, b) => a[0] - b[0]);
      let start = left;
      for (const [a, b] of [...gaps, [right, right]]) {
        if (a > start)
          d(
            (start + a) / 2,
            mid,
            0.015,
            a - start,
            high - low,
            0.028,
            "#62646a",
          );
        start = Math.max(start, b);
      }
    }
    d(
      (left + right) / 2,
      top - 0.045,
      0.06,
      right - left,
      0.09,
      0.23,
      "#a7aaa5",
    );
    p.apertures.forEach((o) => {
      const { x, y, width: w, height: h, row, column, kind } = o;
      const screenCell = kind === "screen",
        entrance = kind === "entrance",
        balcony = kind === "balcony";
      if (kind === "vent") {
        i(x, y, -0.17, w, h, 0.04, "#242e31");
        for (let n = 0; n < 5; n++)
          s(
            x - w / 2 + ((n + 0.5) * w) / 5,
            y,
            0.02,
            0.016,
            h,
            0.04,
            "#757d7b",
          );
        return;
      }
      const recess = screenCell ? -0.34 : -0.055;
      const frame = entrance ? "#343b3c" : "#e8ece8";
      for (const sign of [-1, 1]) {
        if (kind === "window" && p.side === "north") {
          const color =
            (row + column + p.module) % 3 === 0 ? "#d8dcc7" : "#8eaf47";
          d(x + sign * (w / 2 + 0.055), y, -0.012, 0.11, h + 0.22, 0.13, color);
          d(x, y + sign * (h / 2 + 0.055), -0.012, w + 0.22, 0.11, 0.13, color);
        }
        f(x + sign * (w / 2 - 0.033), y, recess, 0.066, h, 0.1, frame);
        f(x, y + sign * (h / 2 - 0.033), recess, w, 0.066, 0.1, frame);
      }
      const panes = entrance ? 1 : w > 1.5 ? 3 : 1;
      for (let n = 0; n < panes; n++) {
        const px = x - w / 2 + ((n + 0.5) * w) / panes;
        g(
          px,
          y,
          recess - 0.035,
          w / panes - 0.065,
          h - 0.1,
          0.025,
          entrance ? "#b3bdb5" : "#9aaeb3",
        );
        if (n)
          f(
            x - w / 2 + (n * w) / panes,
            y,
            recess,
            0.045,
            h - 0.08,
            0.095,
            frame,
          );
      }
      i(x, y, -1.7, w, h, 0.035, "#3e4543");
      if (kind === "window" && (p.module + row + column) % 7 === 0)
        i(x - w * 0.26, y + 0.24, -0.22, w * 0.39, h * 0.64, 0.025, "#cfcec0");
      if (kind === "window")
        d(x, y - h / 2 - 0.04, 0.035, w + 0.15, 0.065, 0.24, "#d3d8d1");
      if (entrance) {
        for (let bar = 0; bar < 3; bar++)
          details.push({
            position: [x, y - 0.62 + bar * 0.6, 0.005],
            scale: [1.15, 0.075, 0.05],
            color: "#3d4240",
            rotationZ: 0.6,
          });
        s(x + w * 0.32, y - 0.06, 0.1, 0.025, 0.5, 0.035, "#c9cecb");
        d(x + w / 2 + 0.36, y + 0.18, 0.02, 0.4, 0.7, 0.07, "#424a48");
        for (let n = 0; n < 5; n++)
          s(
            x + w / 2 + 0.36,
            y + 0.41 - n * 0.09,
            0.065,
            0.27,
            0.025,
            0.018,
            "#b9bdb7",
          );
        const canopyWidth = 2.85;
        d(x + 0.2, bottom + 2.35, 0.61, canopyWidth, 0.08, 1.35, "#283a60");
        for (const sign of [-1, 1])
          s(
            x + 0.2 + sign * (canopyWidth / 2 - 0.065),
            bottom + 1.16,
            1.18,
            0.042,
            2.32,
            0.042,
            "#343e47",
          );
      }
      if (balcony) {
        const floor = y - h / 2 - 0.05,
          width = (right - left) * 0.245 - 0.03,
          depth = 1.48;
        d(x, floor - 0.075, depth / 2, width, 0.15, depth, "#c4c6bc");
        d(
          x,
          floor + 0.53,
          depth - 0.055,
          width - 0.045,
          0.78,
          0.045,
          "#7275b4",
        );
        for (const sign of [-1, 1]) {
          f(
            x + (sign * width) / 2,
            floor + p.pitch / 2,
            depth / 2,
            0.095,
            p.pitch - 0.15,
            depth,
            "#e0e5dd",
          );
          f(
            x + (sign * width) / 2,
            floor + 1.13,
            depth / 2,
            0.06,
            0.05,
            depth + 0.07,
            "#e9eee6",
          );
        }
        if (row === 4)
          d(
            x,
            floor + p.pitch - 0.075,
            depth / 2,
            width,
            0.15,
            depth,
            "#d2d5ca",
          );
        for (const height of [0.09, 0.96, 1.13])
          f(x, floor + height, depth, width + 0.08, 0.042, 0.05, "#e5e9e1");
        for (const fraction of [-0.25, 0, 0.25])
          f(
            x + width * fraction,
            floor + 0.57,
            depth,
            0.028,
            1.12,
            0.04,
            "#e0e5dd",
          );
        // A few observed types of awnings/blinds; exact obscured contents stay unmodeled.
        if ((p.module * 3 + row * 2 + column) % 17 === 2)
          d(x, y + h / 2 - 0.05, 0.6, width, 0.055, 1.3, "#c3b697");
      }
    });
    return {
      wall,
      screen,
      screens,
      frames,
      glass,
      metal,
      interiors,
      details,
      number: p.side === "north" ? numberTexture(p.entranceNumber) : null,
      rotation: horizontalBasisRotation(p.tangent, p.normal),
    };
  }, [p]);
  useEffect(
    () => () => {
      m.wall.dispose();
      m.screen?.dispose();
      m.number?.dispose();
    },
    [m],
  );
  const entrance = p.apertures.find((o) => o.kind === "entrance");
  return (
    <group
      name={`Zerbster ${p.entranceNumber} ${p.side}`}
      position={p.origin}
      quaternion={m.rotation}
    >
      <mesh geometry={m.wall} castShadow receiveShadow>
        <meshStandardMaterial color="#e0e0d5" roughness={0.96} />
      </mesh>
      <FacadeBatch boxes={m.interiors} />
      <FacadeBatch boxes={m.glass} glass />
      {m.screen &&
        m.screens.map((o, index) => (
          <mesh
            key={index}
            geometry={m.screen!}
            position={[o.x, o.y, 0.08]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#ecece2" roughness={0.94} />
          </mesh>
        ))}
      <FacadeBatch boxes={m.frames} />
      <FacadeBatch boxes={m.details} />
      <FacadeBatch boxes={m.metal} metalness={0.62} roughness={0.42} />
      {entrance && m.number && (
        <mesh position={[entrance.x + 0.91, entrance.y + 0.87, 0.075]}>
          <planeGeometry args={[0.27, 0.24]} />
          <meshStandardMaterial map={m.number} roughness={0.8} />
        </mesh>
      )}
    </group>
  );
};

export const ZerbsterRow = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => zerbsterRowPanels(data), [data]);
  return (
    <group name="Zerbster 1–23: surveyed five-storey row, Street View facade reconstruction">
      {panels.map((p) => (
        <RowFacade key={`${p.buildingId}:${p.side}`} panel={p} />
      ))}
    </group>
  );
};
