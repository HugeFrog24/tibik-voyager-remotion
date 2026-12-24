import { boxAdder } from "./boxLayout.ts";
import { Plane, Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import type { FacadeRailSegment } from "./FacadeRail";

/** Surveyed north end of the Aula; both routes run north-south into the building. */
export const SIDE_RAMPS = {
  lowLeft: -3.85,
  divider: -2.02,
  highRight: -0.16,
  length: 12,
  landing: 1.1,
  drop: 2.65,
};
export const sideAccessPanel = (data: NeighborhoodData) => {
  const p = facadePanel(data.schoolNorthSideAccessFacade);
  p.openings.push({
    x: -2.47,
    y: 10.05,
    width: 0.67,
    height: 0.9,
    panes: 1,
    transoms: [],
    recess: 0.11,
  });
  p.openings.push({
    x: -0.86,
    y: 8.5 + 1.05,
    width: 0.96,
    height: 2.1,
    panes: 1,
    transoms: [0.96],
    sill: false,
    recess: 0.1,
  });
  return p;
};
export const sideRampClippingPlanes = (data: NeighborhoodData) => {
  const p = sideAccessPanel(data),
    t = p.tangent,
    n = p.normal;
  const a = p.origin.dot(t),
    b = p.origin.dot(n);
  return [
    new Plane(t.clone().negate(), a + SIDE_RAMPS.lowLeft),
    new Plane(t.clone(), -a - SIDE_RAMPS.divider),
    new Plane(n.clone().negate(), b - 0.2),
    new Plane(n.clone(), -b - SIDE_RAMPS.length),
  ];
};
export const northSideAccessLayout = (data: NeighborhoodData) => {
  const panel = sideAccessPanel(data),
    boxes: FacadeBox[] = [],
    rails: FacadeRailSegment[] = [];
  const { lowLeft, divider, highRight, length, landing, drop } = SIDE_RAMPS;
  const world = (u: number, out: number) =>
    panel.origin
      .clone()
      .addScaledVector(panel.tangent, u)
      .addScaledVector(panel.normal, out);
  const at = world((lowLeft + highRight) / 2, length),
    start = terrainSurfaceHeight(data, at.x, at.z) + 0.035;
  const highFloor = 8.5,
    lowFloor = start - drop;
  const height = (low: boolean, out: number) =>
    low
      ? lowFloor +
        (start - lowFloor) *
          Math.max(0, Math.min(1, (out - landing) / (length - landing)))
      : highFloor + ((start - highFloor) * out) / length;
  const add = boxAdder(boxes);
  const rail = (a: [number, number, number], b: [number, number, number]) =>
    rails.push({ a, b });
  // Continuous divider retains the upper lane; the handrails separate both routes.
  for (let i = 0; i < 36; i++) {
    const out = ((i + 0.5) * length) / 36,
      lo = height(true, out),
      hi = height(false, out);
    add(
      divider,
      (lo + hi) / 2,
      out,
      0.16,
      Math.max(0.12, hi - lo + 0.08),
      length / 36 + 0.002,
      "#c4c6ba",
    );
  }
  for (const h of [0.48, 1.02])
    rail([divider, highFloor + h, 0], [divider, start + h, length]);
  for (let i = 0; i <= 8; i++) {
    const out = (i * length) / 8,
      y = height(false, out);
    rail([divider, y, out], [divider, y + 1.02, out]);
  }
  // Both outer borders have raised red-brick coping and stretcher-bond courses.
  for (const [u, low] of [
    [lowLeft - 0.13, true],
    [highRight + 0.13, false],
  ] as const) {
    for (let i = 0; i < 36; i++) {
      const out = ((i + 0.5) * length) / 36,
        p = world(u, out),
        top = terrainSurfaceHeight(data, p.x, p.z) + 0.39,
        bottom = height(low, out) - 0.12;
      // Behind the projecting north wing, the school wall replaces the brick border.
      if (low && out < 7.4) continue;
      add(
        u,
        (top + bottom) / 2,
        out,
        0.24,
        top - bottom,
        length / 36 + 0.003,
        "#a79682",
      );
      for (let y = bottom + 0.045, row = 0; y < top - 0.06; y += 0.075, row++) {
        const shift = row % 2 ? 0.12 : 0;
        // Joints remain in the brick faces rather than a painted red strip.
        add(
          u,
          y,
          out + shift * 0.2,
          0.25,
          0.064,
          length / 36 - 0.012,
          (i + row) % 4 === 0 ? "#a96a52" : "#95513f",
        );
      }
      add(u, top + 0.015, out, 0.29, 0.085, length / 36 - 0.008, "#a75e49");
    }
  }
  // Barred small window, left-hand door pull and the door's middle rail.
  for (let i = 0; i < 6; i++)
    add(-2.47 + (i - 2.5) * 0.1, 10.05, 0.045, 0.012, 0.78, 0.018, "#929a90");
  for (const y of [9.8, 10.23])
    add(-2.47, y, 0.047, 0.59, 0.012, 0.018, "#929a90");
  add(-0.86 - 0.33, highFloor + 1.01, 0.04, 0.16, 0.022, 0.035, "#8a6c58");
  const basement = {
    ...panel,
    polygon: [
      [lowLeft, lowFloor - 0.04],
      [divider, lowFloor - 0.04],
      [divider, panel.bounds.bottom],
      [lowLeft, panel.bounds.bottom],
    ] as [number, number][],
    bounds: {
      left: lowLeft,
      right: divider,
      bottom: lowFloor - 0.04,
      top: panel.bounds.bottom,
    },
    openings: [],
  };
  const sideOrigin = world(lowLeft - 0.03, 0),
    sideNormal = panel.tangent.clone();
  const sideBasement = {
    ...panel,
    origin: sideOrigin,
    normal: sideNormal,
    tangent: new Vector3(sideNormal.z, 0, -sideNormal.x),
    polygon: [
      [-12, lowFloor - 0.04],
      [0, lowFloor - 0.04],
      [0, panel.bounds.bottom],
      [-12, panel.bounds.bottom],
    ] as [number, number][],
    bounds: {
      left: -12,
      right: 0,
      bottom: lowFloor - 0.04,
      top: panel.bounds.bottom,
    },
    openings: [
      {
        x: -0.55,
        y: lowFloor + 1.01,
        width: 0.9,
        height: 2.02,
        panes: 1,
        transoms: [0.85],
        sill: false,
        recess: 0.1,
      },
    ],
  };
  return {
    panel,
    basement,
    sideBasement,
    boxes,
    rails,
    highFloor,
    lowFloor,
    start,
    height,
    world,
  };
};
