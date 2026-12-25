import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  Color,
  Float32BufferAttribute,
} from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { boxAdder } from "./boxLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { facadeWallGeometry } from "./facadeGeometry";
import { horizontalBasisRotation } from "./sceneGeometry";
import { groundNoise } from "./groundSurfaceGeometry";
import { SEALED_ROW_PITCH } from "./zscherbenerSealedLayout";
import {
  sealedRearPanels,
  type RearPanel,
  type RearOpening,
} from "./zscherbenerRearLayout";

const rearWeatherTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!,
    pixels = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const smoothNoise = (xx: number, yy: number) => {
        const ix = Math.floor(xx),
          iy = Math.floor(yy),
          fx = xx - ix,
          fy = yy - iy;
        const u = fx * fx * (3 - 2 * fx),
          v = fy * fy * (3 - 2 * fy);
        const a = groundNoise(ix, iy) * (1 - u) + groundNoise(ix + 1, iy) * u;
        const b =
          groundNoise(ix, iy + 1) * (1 - u) + groundNoise(ix + 1, iy + 1) * u;
        return a * (1 - v) + b * v;
      };
      const coarse = smoothNoise(x / 54, y / 81),
        fine = smoothNoise(x / 11, y / 16);
      const value =
          241 + coarse * 7 + fine * 4 - smoothNoise(x / 14, y / 94) * 6,
        i = (y * 256 + x) * 4;
      pixels.data[i] = value;
      pixels.data[i + 1] = value + 2;
      pixels.data[i + 2] = value;
      pixels.data[i + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(0.27, 0.27);
  t.anisotropy = 8;
  return t;
};

const RearFace = ({ p, texture }: { p: RearPanel; texture: CanvasTexture }) => {
  const m = useMemo(() => {
    const solid: FacadeBox[] = [],
      frames: FacadeBox[] = [],
      glass: FacadeBox[] = [],
      metal: FacadeBox[] = [],
      infillParts: BufferGeometry[] = [],
      backParts: BufferGeometry[] = [],
      wearParts: BufferGeometry[] = [];
    const d = boxAdder(solid),
      f = boxAdder(frames),
      g = boxAdder(glass),
      rail = boxAdder(metal);
    const b = p.bounds,
      w = b.right - b.left,
      center = (b.left + b.right) / 2;
    const wall = facadeWallGeometry(
      p.polygon,
      p.apertures.filter((o) => !["cement", "shutter"].includes(o.kind)),
      0.24,
    );
    if (p.profile === "west") {
      const positions = wall.getAttribute("position"),
        colors: number[] = [];
      for (let i = 0; i < positions.count; i++) {
        const blend = Math.max(0, Math.min(1, (positions.getY(i) - 19) / 16));
        const color = new Color("#d0d5c9").lerp(new Color("#d5cda9"), blend);
        colors.push(color.r, color.g, color.b);
      }
      wall.setAttribute("color", new Float32BufferAttribute(colors, 3));
    }
    const window = (
      o: Pick<
        RearOpening,
        "x" | "y" | "width" | "height" | "panes" | "transom"
      >,
      z: number,
    ) => {
      const { x, y, width: ww, height: h, panes } = o;
      for (const sign of [-1, 1]) {
        f(x + sign * (ww / 2 - 0.034), y, z, 0.068, h, 0.1, "#e0e5df");
        f(x, y + sign * (h / 2 - 0.034), z, ww, 0.068, 0.1, "#e3e7e1");
      }
      for (let n = 1; n < panes; n++)
        f(x - ww / 2 + (n * ww) / panes, y, z, 0.045, h, 0.1, "#e7e9e1");
      if (o.transom) f(x, y - h * 0.27, z, ww, 0.043, 0.1, "#e8e9df");
      d(x, y - h / 2 - 0.036, z + 0.06, ww + 0.1, 0.065, 0.18, "#b9bdb0");
      g(x, y, z - 0.06, ww - 0.08, h - 0.08, 0.025, "#647d90");
      d(x, y, z - 0.37, ww, h, 0.025, "#303e44");
    };
    const seal = (o: RearOpening) => {
      const { x, y, width: ww, height: h } = o;
      d(x, y, 0.035, ww + 0.08, h + 0.08, 0.06, "#c5c6b7");
      d(
        x,
        y,
        0.075,
        ww,
        h,
        0.025,
        o.kind === "shutter" ? "#d9dccd" : "#bec5bb",
      );
      if (o.kind === "shutter")
        for (let n = 0; n < 24; n++)
          d(
            x,
            y - h / 2 + ((n + 0.5) * h) / 24,
            0.096,
            ww,
            0.009,
            0.012,
            "#b8c0b5",
          );
      else
        for (let n = 0; n < 10; n++) {
          const yy = y - h / 2 + ((n + 0.5) * h) / 10;
          for (const sign of [-1, 1])
            d(
              x + sign * (ww / 2 - 0.027),
              yy,
              0.102,
              0.05 + Math.abs(groundNoise(n, p.house)) * 0.07,
              h / 10 + 0.01,
              0.015,
              "#e0e2d5",
            );
        }
    };
    if (p.profile === "south") {
      for (let row = 0; row < 10; row++)
        for (const bay of p.bays) {
          const openings = p.apertures.filter(
              (o) => o.row === row && o.bay === bay.column,
            ),
            large = openings.find((o) => o.transom),
            y = b.top - 1.6 - (9 - row) * SEALED_ROW_PITCH;
          if (row === 0) continue;
          if ([1, 3, 5].includes(bay.column)) {
            const unit = openings[0];
            d(
              bay.x,
              unit.y - unit.height / 2 - 0.13,
              0.018,
              bay.width - 0.23,
              0.22,
              0.04,
              "#d3d4bd",
            );
            continue;
          }
          const rect = [
            [bay.x - bay.width / 2 + 0.13, y - 1.04],
            [bay.x + bay.width / 2 - 0.13, y - 1.04],
            [bay.x + bay.width / 2 - 0.13, y + 0.98],
            [bay.x - bay.width / 2 + 0.13, y + 0.98],
          ] as [number, number][];
          const part = facadeWallGeometry(rect, openings, 0.035);
          part.translate(0, 0, 0.022);
          infillParts.push(part);
          const count = Math.floor((bay.width - 0.3) / 0.085);
          for (let n = 0; n < count; n++) {
            const x = bay.x - bay.width / 2 + 0.17 + n * 0.085,
              unit = openings.find(
                (o) => Math.abs(x - o.x) < o.width / 2 + 0.012,
              );
            const spans = unit
              ? [
                  [y - 1.04, unit.y - unit.height / 2],
                  [unit.y + unit.height / 2, y + 0.98],
                ]
              : [[y - 1.04, y + 0.98]];
            for (const [a, c] of spans)
              if (c - a > 0.015)
                d(x, (a + c) / 2, 0.049, 0.022, c - a, 0.025, "#dbdcc3");
          }
          if (large)
            d(
              large.x,
              large.y - large.height / 2 - 0.07,
              0.048,
              large.width + 0.12,
              0.05,
              0.1,
              "#c3c6b7",
            );
        }
      for (let row = 0; row <= 10; row++)
        d(
          center,
          b.top - 0.17 - row * SEALED_ROW_PITCH,
          0.008,
          w,
          0.03,
          0.016,
          "#778482",
        );
      for (const bay of p.bays)
        d(
          bay.x - bay.width / 2,
          (b.top + b.bottom) / 2,
          0.008,
          0.025,
          b.top - b.bottom,
          0.015,
          "#76827f",
        );
      d(center, b.bottom + 0.36, 0.015, w, 0.72, 0.035, "#768175");
      for (const bay of p.bays.filter((b) => [1, 3, 5].includes(b.column))) {
        d(bay.x, b.bottom + 0.58, 0.05, 0.57, 0.34, 0.04, "#b8c1b6");
        for (let n = 0; n < 3; n++)
          d(
            bay.x - 0.18 + n * 0.18,
            b.bottom + 0.58,
            0.078,
            0.12,
            0.23,
            0.015,
            "#5e716b",
          );
      }
      // Narrow paired surface pipes at the observed house joins, separate from
      // the frames and panel seams. Dimensions remain photographic estimates.
      if (p.house !== 15)
        for (const x of [b.left + 0.11, b.left + 0.24]) {
          rail(
            x,
            (b.top + b.bottom) / 2,
            0.12,
            0.045,
            b.top - b.bottom - 0.35,
            0.055,
            "#d7d9bb",
          );
          rail(x + 0.05, b.bottom + 0.5, 0.12, 0.13, 0.04, 0.055, "#c5cbb4");
        }
    }
    for (const o of p.apertures) {
      if (o.kind === "window") window(o, -0.08);
      else if (o.kind === "cement" || o.kind === "shutter") seal(o);
      else if (o.kind === "vent")
        d(o.x, o.y, -0.32, o.width, o.height, 0.03, "#303f39");
      else if (o.kind === "loggia") {
        const depth = 1.6,
          x = o.x,
          y = o.y,
          ww = o.width,
          h = o.height,
          floor = y - h / 2;
        const backWindows = [
          {
            x: x - ww * 0.27,
            y: floor + 1.22,
            width: 1.04,
            height: 2.1,
            panes: 1,
            transom: false,
          },
          {
            x: x + ww * 0.25,
            y: y + 0.15,
            width: 1.37,
            height: 1.35,
            panes: 2,
            transom: false,
          },
        ];
        const back = facadeWallGeometry(
          [
            [x - ww / 2, y - h / 2],
            [x + ww / 2, y - h / 2],
            [x + ww / 2, y + h / 2],
            [x - ww / 2, y + h / 2],
          ],
          backWindows,
          0.14,
        );
        back.translate(0, 0, -depth);
        backParts.push(back);
        backWindows.forEach((o) => window(o, -depth + 0.025));
        d(x, floor + 0.055, -depth / 2, ww, 0.11, depth, "#929e90");
        d(x, y + h / 2 - 0.045, -depth / 2, ww, 0.09, depth, "#c5cbbd");
        for (const sign of [-1, 1])
          d(
            x + sign * (ww / 2 - 0.04),
            y,
            -depth / 2,
            0.08,
            h,
            depth,
            "#c9cebf",
          );
        const color = o.row === 6 ? "#a39179" : "#d5d7c6";
        d(x, floor + 0.49, 0.02, ww - 0.08, 0.78, 0.06, color);
        for (let n = 0; n < Math.floor(ww / 0.075); n++)
          d(
            x - ww / 2 + 0.08 + n * 0.075,
            floor + 0.49,
            0.061,
            0.018,
            0.77,
            0.018,
            o.row === 6 ? "#b0a087" : "#e2e3d3",
          );
        for (const yy of [floor + 0.12, floor + 0.96])
          rail(x, yy, 0.045, ww - 0.08, 0.028, 0.04, "#707c6f");
        for (let n = 0; n <= 12; n++)
          rail(
            x - ww / 2 + 0.1 + ((ww - 0.2) * n) / 12,
            floor + 0.55,
            0.07,
            0.018,
            0.84,
            0.026,
            "#879380",
          );
        // Quiet paint loss and runoff, without reproducing the source tags.
        for (let n = 0; n < 14; n++) {
          const height = 0.05 + Math.abs(groundNoise(n, o.row)) * 0.32;
          d(
            x - ww / 2 + 0.2 + (n * (ww - 0.4)) / 14,
            floor + 0.88 - height / 2,
            0.076,
            0.055,
            height,
            0.01,
            o.row === 6 ? "#7f8273" : "#afb9a7",
          );
        }
      }
    }
    if (p.profile === "west") {
      const loggia = p.apertures.find((o) => o.kind === "loggia")!,
        leftEnd = loggia.x - loggia.width / 2,
        rightStart = loggia.x + loggia.width / 2;
      for (let row = 0; row < 11; row++) {
        const y = b.top - 0.2 - row * SEALED_ROW_PITCH;
        for (const [a, c] of [
          [b.left, leftEnd],
          [rightStart, b.right],
        ])
          d((a + c) / 2, y, 0.017, c - a, 0.035, 0.025, "#d9dccd");
      }
      for (let row = 1; row < 10; row++) {
        const y = b.top - 0.2 - row * SEALED_ROW_PITCH,
          span = leftEnd - b.left;
        const left = b.left + 0.06,
          right = leftEnd - 0.06;
        const polygon: [number, number][] = [
          [left, y - 0.04],
          [right, y - 0.04],
        ];
        for (let n = 8; n >= 0; n--) {
          const x = left + ((right - left) * n) / 8;
          polygon.push([x, y + 0.055 + groundNoise(n, row) * 0.23]);
        }
        const patch = facadeWallGeometry(polygon, [], 0.003);
        patch.translate(0, 0, 0.009);
        wearParts.push(patch);
        if (row % 3 === 0) {
          const x = b.left + 0.11 + span * 0.07 * groundNoise(row, 2),
            height = 1 + groundNoise(row, 5) * 1.3;
          const streak = facadeWallGeometry(
            [
              [x, y + 0.05],
              [x + span * 0.12, y + 0.09],
              [x + span * 0.07, y - height],
              [x + 0.02, y - height * 0.8],
            ],
            [],
            0.003,
          );
          streak.translate(0, 0, 0.01);
          wearParts.push(streak);
        }
      }
      const seal = p.apertures.find((o) => o.kind === "cement")!;
      for (let n = 1; n < 6; n++)
        d(
          seal.x - seal.width / 2 + (n * seal.width) / 6,
          seal.y,
          0.11,
          0.07,
          seal.height,
          0.018,
          "#d8dccf",
        );
    }
    // The top strip is visibly patchy/peeling in both source dates. Generated
    // geometry supplies the wear; no panorama pixels or graffiti are copied.
    d(
      center,
      b.top - 0.27,
      0.018,
      w,
      0.43,
      0.045,
      p.profile === "west" ? "#c6c7ad" : "#adb3a7",
    );
    for (let n = 0; n < Math.ceil(w / 0.42); n++) {
      const noise = Math.abs(groundNoise(n, p.house));
      d(
        b.left + 0.2 + n * 0.42,
        b.top - 0.12 - noise * 0.25,
        0.048,
        0.12 + noise * 0.2,
        0.12 + noise * 0.23,
        0.013,
        "#d6d8c6",
      );
    }
    const infill = infillParts.length
      ? mergeGeometries(infillParts, false)
      : null;
    const backs = backParts.length ? mergeGeometries(backParts, false) : null;
    const wear = wearParts.length ? mergeGeometries(wearParts, false) : null;
    [...infillParts, ...backParts, ...wearParts].forEach((g) => g.dispose());
    return { wall, infill, backs, wear, solid, frames, glass, metal };
  }, [p]);
  useEffect(
    () => () => {
      m.wall.dispose();
      m.infill?.dispose();
      m.backs?.dispose();
      m.wear?.dispose();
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
          color={p.profile === "west" ? "white" : "#a9afa4"}
          vertexColors={p.profile === "west"}
          map={texture}
          roughness={0.96}
        />
      </mesh>
      {m.infill ? (
        <mesh geometry={m.infill} castShadow receiveShadow>
          <meshStandardMaterial color="#cdd0b8" roughness={0.91} />
        </mesh>
      ) : null}
      {m.backs ? (
        <mesh geometry={m.backs} castShadow receiveShadow>
          <meshStandardMaterial
            color="#c5cabb"
            map={texture}
            roughness={0.95}
          />
        </mesh>
      ) : null}
      {m.wear ? (
        <mesh geometry={m.wear} receiveShadow>
          <meshStandardMaterial
            color="#dee0ce"
            map={texture}
            roughness={0.98}
          />
        </mesh>
      ) : null}
      <FacadeBatch boxes={m.solid} />
      <FacadeBatch boxes={m.frames} />
      <FacadeBatch boxes={m.glass} glass />
      <FacadeBatch boxes={m.metal} metalness={0.38} roughness={0.61} />
    </group>
  );
};

export const ZscherbenerRearFacade = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => sealedRearPanels(data), [data]),
    texture = useMemo(rearWeatherTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group name="Zscherbener Strasse 12–15 — southern glazing and western loggias">
      {panels.map((p) => (
        <RearFace
          key={`${p.buildingId}-${p.profile}`}
          p={p}
          texture={texture}
        />
      ))}
    </group>
  );
};
