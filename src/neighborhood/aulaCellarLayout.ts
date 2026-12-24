import { Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import type { FacadeRailSegment } from "./FacadeRail.tsx";
import { aulaStairGroundU } from "./schoolWestLayout.ts";

/** Local Aula axes: U goes south, Out goes west; next to the outer terrace stairs. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const AULA_CELLAR = {
  wallU: 0.15,
  landingEndU: 1.35,
  outMin: 3.55,
  outMax: 4.95,
  drop: 2.5,
  steps: 13,
};
const aulaCellarFrame = (data: NeighborhoodData) =>
  facadePanel(data.schoolWestFacades.find((p) => p.profile === "aula")!);
export const aulaCellarBounds = (data: NeighborhoodData) => ({
  ...AULA_CELLAR,
  topU: aulaStairGroundU(aulaCellarFrame(data)),
});
export const cellarPoint = (
  data: NeighborhoodData,
  u: number,
  y: number,
  out: number,
) => {
  const p = aulaCellarFrame(data);
  return p.origin
    .clone()
    .addScaledVector(p.tangent, u)
    .addScaledVector(p.normal, out)
    .add(new Vector3(0, y, 0));
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const aulaCellarContains = (
  data: NeighborhoodData,
  x: number,
  z: number,
) => {
  const p = aulaCellarFrame(data),
    v = new Vector3(x, 0, z).sub(p.origin),
    u = v.dot(p.tangent),
    out = v.dot(p.normal),
    c = aulaCellarBounds(data);
  return u > c.wallU && u < c.topU && out > c.outMin && out < c.outMax;
};
type GroundShader = {
  vertexShader: string;
  fragmentShader: string;
  uniforms: Record<string, { value: unknown }>;
};
export const applyAulaCellarCut = (
  shader: GroundShader,
  data: NeighborhoodData,
) => {
  const p = aulaCellarFrame(data),
    c = aulaCellarBounds(data);
  shader.uniforms.cellarOrigin = { value: p.origin };
  shader.uniforms.cellarU = { value: p.tangent };
  shader.uniforms.cellarOut = { value: p.normal };
  shader.vertexShader =
    "varying vec3 vCellarWorld;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvCellarWorld=(modelMatrix*vec4(transformed,1.0)).xyz;",
    );
  shader.fragmentShader =
    "varying vec3 vCellarWorld;\nuniform vec3 cellarOrigin;\nuniform vec3 cellarU;\nuniform vec3 cellarOut;\n" +
    shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
    vec3 cellarDelta=vCellarWorld-cellarOrigin;
    float cellarAlong=dot(cellarDelta,cellarU),cellarAcross=dot(cellarDelta,cellarOut);
    if(cellarAlong>${c.wallU.toFixed(3)} && cellarAlong<${c.topU.toFixed(3)} && cellarAcross>${c.outMin.toFixed(3)} && cellarAcross<${c.outMax.toFixed(3)}) discard;`,
    );
};
export const aulaCellarLayout = (data: NeighborhoodData) => {
  const c = aulaCellarBounds(data),
    p = aulaCellarFrame(data),
    center = (c.outMin + c.outMax) / 2,
    width = c.outMax - c.outMin;
  const groundAt = (u: number, out: number) => {
    const v = p.origin
      .clone()
      .addScaledVector(p.tangent, u)
      .addScaledVector(p.normal, out);
    return terrainSurfaceHeight(data, v.x, v.z);
  };
  const top = groundAt(c.topU, center) + 0.003,
    floor = top - c.drop,
    rise = c.drop / c.steps,
    tread = (c.topU - c.landingEndU) / c.steps;
  const boxes: FacadeBox[] = [],
    rails: FacadeRailSegment[] = [],
    steps: { u: number; y: number }[] = [];
  const box = (
    position: [number, number, number],
    scale: [number, number, number],
    color: string,
  ) => boxes.push({ position, scale, color });
  for (let i = 0; i < c.steps; i++) {
    const u = c.topU - (i + 0.5) * tread,
      y = top - (i + 1) * rise,
      bottom = floor - 0.16;
    box(
      [u, (bottom + y) / 2, center],
      [tread + 0.003, y - bottom, width],
      "#9c9f92",
    );
    box(
      [u + tread / 2 - 0.035, y + 0.004, center],
      [0.055, 0.012, width - 0.025],
      "#c3c4b5",
    );
    steps.push({ u, y });
  }
  box(
    [(c.wallU + c.landingEndU) / 2, floor - 0.07, center],
    [c.landingEndU - c.wallU, 0.14, width],
    "#a3a698",
  );
  for (const out of [c.outMin - 0.09, c.outMax + 0.09]) {
    for (let i = 0; i < 24; i++) {
      const u = c.wallU + ((i + 0.5) * (c.topU - c.wallU)) / 24,
        cap = groundAt(u, out) + 0.15,
        bottom = floor - 0.18;
      box(
        [u, (bottom + cap) / 2, out],
        [(c.topU - c.wallU) / 24 + 0.003, cap - bottom, 0.18],
        "#b7b9ac",
      );
    }
    const a = groundAt(c.wallU, out),
      b = groundAt(c.topU, out);
    for (const h of [0.55, 1.0])
      rails.push({ a: [c.wallU, a + h, out], b: [c.topU, b + h, out] });
    for (let i = 0; i <= 6; i++) {
      const u = c.wallU + ((c.topU - c.wallU) * i) / 6,
        y = groundAt(u, out);
      rails.push({ a: [u, y + 0.14, out], b: [u, y + 1.0, out] });
    }
  }
  const doorWidth = 0.95,
    doorHeight = 2.02,
    wallTop = groundAt(c.wallU, center) + 0.03;
  for (const side of [-1, 1]) {
    const a = side < 0 ? c.outMin : center + doorWidth / 2,
      b = side < 0 ? center - doorWidth / 2 : c.outMax;
    box(
      [c.wallU - 0.09, (floor + wallTop) / 2, (a + b) / 2],
      [0.18, wallTop - floor, b - a],
      "#babcb0",
    );
    box(
      [
        c.wallU + 0.017,
        floor + doorHeight / 2,
        center + side * (doorWidth / 2 - 0.025),
      ],
      [0.08, doorHeight, 0.05],
      "#c7c9bc",
    );
  }
  box(
    [c.wallU - 0.09, (floor + doorHeight + wallTop) / 2, center],
    [0.18, wallTop - floor - doorHeight, width],
    "#babcb0",
  );
  box(
    [c.wallU + 0.018, floor + doorHeight - 0.027, center],
    [0.08, 0.055, doorWidth],
    "#c7c9bc",
  );
  box(
    [c.wallU + 0.01, floor + doorHeight / 2, center],
    [0.05, doorHeight - 0.09, doorWidth - 0.1],
    "#707b72",
  );
  // Looking north from the stairs, left is west (+Out).
  box(
    [c.wallU + 0.052, floor + 1.02, center + 0.33],
    [0.018, 0.16, 0.045],
    "#4d5751",
  );
  box(
    [c.wallU + 0.085, floor + 1.03, center + 0.275],
    [0.035, 0.025, 0.14],
    "#abb3a9",
  );
  return {
    panel: p,
    boxes,
    rails,
    steps,
    floor,
    top,
    topU: c.topU,
    rise,
    tread,
    door: {
      u: c.wallU + 0.01,
      out: center,
      width: doorWidth,
      height: doorHeight,
      solid: true,
      leftHandleOut: center + 0.33,
    },
    groundAt,
  };
};
