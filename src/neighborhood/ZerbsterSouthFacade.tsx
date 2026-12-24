import { horizontalBasisRotation } from "./sceneGeometry";
import { appendBox } from "./boxLayout";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DataTexture,
  InstancedMesh,
  LinearFilter,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  RGBAFormat,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes.ts";
import {
  ZERBSTER_SCREEN as C,
  zerbsterLayout,
  zerbsterScreenGeometry,
  zerbsterSurroundGeometry,
  type ZerbsterLayout,
} from "./zerbsterLayout";

const renderGrain = () => {
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const n = 110 + ((Math.imul(i + 17, 2654435761) >>> 24) % 100);
    pixels.set([n, n, n, 255], i * 4);
  }
  const t = new DataTexture(pixels, 64, 64, RGBAFormat);
  t.colorSpace = NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
};

const ScreenGrid = ({ layout: m }: { layout: ZerbsterLayout }) => {
  const ref = useRef<InstancedMesh>(null);
  const model = useMemo(() => {
    const screens = zerbsterScreenGeometry(m.width, m.height),
      surround = zerbsterSurroundGeometry(m),
      grain = renderGrain();
    const frames: FacadeBox[] = [],
      glass: FacadeBox[] = [],
      recess: FacadeBox[] = [],
      plinth: FacadeBox[] = [];
    const add = appendBox;
    for (const cell of m.cells) {
      const { x, y, level, column } = cell,
        w = m.width,
        h = m.height,
        z = -C.glazingRecess;
      // A real recessed frame behind the perforated concrete, including the
      // horizontal sash bar visible through the central diamond apertures.
      for (const sign of [-1, 1]) {
        add(
          frames,
          x + sign * (w / 2 - 0.055),
          y,
          z,
          0.055,
          h - 0.1,
          0.075,
          "#b9c3bc",
        );
        add(
          frames,
          x,
          y + sign * (h / 2 - 0.055),
          z,
          w - 0.1,
          0.055,
          0.075,
          "#b9c3bc",
        );
        add(frames, x + (sign * w) / 4, y, z, 0.035, h - 0.12, 0.06, "#879b94");
      }
      add(frames, x, y, z, w - 0.1, 0.04, 0.06, "#899b95");
      for (let pane = 0; pane < 4; pane++)
        add(
          glass,
          x - w / 2 + ((pane + 0.5) * w) / 4,
          y,
          z - 0.045,
          w / 4 - 0.045,
          h - 0.13,
          0.022,
          (level + column + pane) % 5 === 0 ? "#a7bbb6" : "#78958e",
        );
      // Conservative dark room volume, well behind the glazing, not a solid
      // skin in the holes. No undocumented apartment detail is invented.
      add(recess, x, y, -2.05, w, h, 0.1, "#34403d");
      add(recess, x, y - h / 2 + 0.04, -1.18, w, 0.08, 1.75, "#636d62");
      if ((level * 5 + column) % 13 === 4)
        add(
          recess,
          x + w * 0.375,
          y + h * 0.23,
          z - 0.12,
          w * 0.22,
          h * 0.45,
          0.025,
          "#b4b8aa",
        );
      // Slim inset panel perimeter catches light without a painted window texture.
      for (const sign of [-1, 1]) {
        add(
          frames,
          x + sign * (w / 2 - 0.025),
          y,
          0.017,
          0.024,
          h - 0.024,
          0.018,
          "#e0e1d8",
        );
        add(
          frames,
          x,
          y + sign * (h / 2 - 0.025),
          0.017,
          w - 0.024,
          0.024,
          0.018,
          "#e0e1d8",
        );
      }
    }
    const b = m.panel.bounds;
    add(
      plinth,
      (b.left + b.right) / 2,
      b.bottom + 0.36,
      0.015,
      b.right - b.left,
      0.72,
      0.035,
      "#93988e",
    );
    const rotation = horizontalBasisRotation(m.panel.tangent, m.panel.normal);
    return {
      screens,
      surround,
      grain,
      frames,
      glass,
      recess,
      plinth,
      rotation,
    };
  }, [m]);
  useLayoutEffect(() => {
    const object = new Object3D();
    m.cells.forEach((cell, i) => {
      object.position.set(cell.x, cell.y, 0);
      object.updateMatrix();
      ref.current!.setMatrixAt(i, object.matrix);
      ref.current!.setColorAt(
        i,
        new Color((cell.level + cell.column) % 4 === 0 ? "#dbded5" : "#e4e6df"),
      );
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor)
      ref.current!.instanceColor.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [m]);
  useEffect(
    () => () => {
      model.screens.dispose();
      model.surround.dispose();
      model.grain.dispose();
    },
    [model],
  );
  return (
    <group
      name="Zerbster Straße south gable, 10 levels by 5 perforated panels"
      position={m.panel.origin}
      quaternion={model.rotation}
    >
      <mesh geometry={model.surround} castShadow receiveShadow>
        <meshStandardMaterial
          color="#e0e2d9"
          roughness={0.96}
          bumpMap={model.grain}
          bumpScale={0.0018}
        />
      </mesh>
      <FacadeBatch boxes={model.recess} />
      <FacadeBatch boxes={model.glass} glass />
      <instancedMesh
        ref={ref}
        args={[model.screens, undefined, m.cells.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="white"
          roughness={0.92}
          bumpMap={model.grain}
          bumpScale={0.0018}
        />
      </instancedMesh>
      <FacadeBatch boxes={model.frames} />
      <FacadeBatch boxes={model.plinth} />
    </group>
  );
};

export const ZerbsterSouthFacade = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => zerbsterLayout(data), [data]);
  return layout ? <ScreenGrid layout={layout} /> : null;
};
