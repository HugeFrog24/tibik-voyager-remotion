import type { CourtyardOpening, FacadePanel } from "./facadeTypes.ts";
import { Vector3 } from "three";
import type {
  NeighborhoodData,
  SchoolCourtyardFacade,
  SchoolFacadeSource,
} from "./neighborhoodData";
import {
  groundLevelEntrance,
  schoolEntranceOpening,
} from "./schoolEntranceLayout.ts";
import { SCHOOL_MAIN_FLOOR } from "./schoolInteriorDatum.ts";
export type CourtyardPanel = FacadePanel & { source: SchoolCourtyardFacade };

/** User's west/south/east sketch: four upper lights over two wide lower lights. */
export const fourOverTwoLights = (opening: CourtyardOpening) => {
  const bottom = opening.y - opening.height / 2,
    split = bottom + opening.height * 0.34;
  const lights: {
    x: number;
    y: number;
    width: number;
    height: number;
    row: "upper" | "lower";
  }[] = [];
  for (const [row, count, a, b] of [
    ["upper", 4, split, bottom + opening.height],
    ["lower", 2, bottom, split],
  ] as const) {
    for (let i = 0; i < count; i++)
      lights.push({
        x: opening.x - opening.width / 2 + ((i + 0.5) * opening.width) / count,
        y: (a + b) / 2,
        width: opening.width / count,
        height: b - a,
        row,
      });
  }
  return { lights, split };
};

/** Foundation strips must not bridge across a ground-level doorway. */
export const facadeBaseSegments = (panel: FacadePanel): [number, number][] => {
  const gaps = panel.openings
    .filter(
      (o) =>
        o.y - o.height / 2 < panel.bounds.bottom + 0.28 &&
        o.y + o.height / 2 > panel.bounds.bottom + 0.02,
    )
    .map((o) => [o.x - o.width / 2, o.x + o.width / 2])
    .sort((a, b) => a[0] - b[0]);
  const segments: [number, number][] = [];
  let start = panel.bounds.left;
  for (const [left, right] of gaps) {
    if (left > start)
      segments.push([start, Math.min(left, panel.bounds.right)]);
    start = Math.max(start, right);
  }
  if (start < panel.bounds.right) segments.push([start, panel.bounds.right]);
  return segments;
};

export const insideCourtyardPolygon = (
  x: number,
  y: number,
  polygon: [number, number][],
) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i],
      [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
};

export const facadePanel = (source: SchoolFacadeSource): FacadePanel => {
  const points = source.points.map((p) => new Vector3(...p));
  const origin = new Vector3(points[0].x, 0, points[0].z),
    normal = new Vector3();
  points.forEach((p, i) => {
    const a = p.clone().sub(points[0]),
      b = points[(i + 1) % points.length].clone().sub(points[0]);
    normal.add(a.cross(b));
  });
  normal.y = 0;
  normal.normalize();
  const tangent = new Vector3(normal.z, 0, -normal.x);
  const polygon: [number, number][] = points.map((p) => [
    p.clone().sub(origin).dot(tangent),
    p.y,
  ]);
  const bounds = {
    left: Math.min(...polygon.map((p) => p[0])),
    right: Math.max(...polygon.map((p) => p[0])),
    bottom: Math.min(...polygon.map((p) => p[1])),
    top: Math.max(...polygon.map((p) => p[1])),
  };
  return { source, origin, tangent, normal, polygon, bounds, openings: [] };
};

/** One entrance on each opposing corridor face; split source returns stay separate. */
const COURTYARD_DOOR_AXES: Partial<Record<number, number>> = {
  64: -10.9,
  99: -11.2,
  100: -11.3,
  75: -11.7,
  3: 13.0,
  5: 12.58,
  4: 12.47,
  108: 12.09,
};
export const courtyardEntrance = (
  panel: FacadePanel,
  data: NeighborhoodData,
) => {
  const z = COURTYARD_DOOR_AXES[panel.source.sourceWallIndex];
  if (z === undefined) return null;
  const center = (z - panel.origin.z) / panel.tangent.z;
  return groundLevelEntrance(panel, data, center, 3.24);
};
export const courtyardPanels = (
  facades: SchoolCourtyardFacade[],
  data?: NeighborhoodData,
): CourtyardPanel[] =>
  facades.map((source) => {
    const panel = facadePanel(source);
    const { bounds, polygon } = panel;
    if (source.profile === "stair-end") {
      const upper = polygon
        .filter((p) => p[1] > bounds.bottom + 5)
        .sort((a, b) => a[0] - b[0]);
      const topAt = (u: number) =>
        upper[0][1] +
        ((upper[1][1] - upper[0][1]) * (u - upper[0][0])) /
          (upper[1][0] - upper[0][0]);
      const l = bounds.left + 0.18,
        r = bounds.right - 0.18;
      for (let row = 0; row < 4; row++) {
        const bottom = bounds.bottom + 0.32 + row * 1.98;
        const tl = row === 3 ? topAt(l) - 0.17 : bottom + 1.85,
          tr = row === 3 ? topAt(r) - 0.17 : bottom + 1.85;
        panel.openings.push({
          x: (l + r) / 2,
          y: (bottom + Math.max(tl, tr)) / 2,
          width: r - l,
          height: Math.max(tl, tr) - bottom,
          panes: 2,
          transoms: [],
          sill: false,
          ...(row === 3
            ? {
                outline: [
                  [l, bottom],
                  [r, bottom],
                  [r, tr],
                  [l, tl],
                ] as [number, number][],
              }
            : {}),
        });
      }
      return { ...panel, source };
    }
    const rows: [number, number][] =
      source.profile === "teaching-two"
        ? [
            [0.82, 1.72],
            [4.12, 1.75],
          ]
        : // Southern block's inward faces have lower windows and a solid upper wall.
          // The left/middle block retains its existing three rows.
          source.profile === "teaching-one-low"
          ? [[0.62, 1.65]]
          : source.profile === "teaching-three"
            ? [
                [0.62, 1.8],
                [3.68, 1.8],
                [6.74, 1.7],
              ]
            : source.profile === "teaching-three-low"
              ? [
                  [0.6, 1.66],
                  [3.28, 1.66],
                  [5.96, 1.62],
                ]
              : source.profile === "link-north"
                ? [
                    [0.95, 1.65],
                    [4.9, 0.9],
                  ]
                : source.profile === "link-south"
                  ? [
                      [0.62, 1.58],
                      [3.9, 0.86],
                    ]
                  : [
                      [0.95, 1.65],
                      [4.35, 1.3],
                      [6.75, 0.9],
                    ];
    const span = bounds.right - bounds.left;
    // Counts interpret the type-plan bay rhythm; widths fit the actual source wall.
    const bays = Math.max(1, Math.round(span / 3.6));
    const pitch = (span - 0.5) / bays;
    const openings: CourtyardOpening[] = [];
    for (const [bottom, height] of rows) {
      for (let i = 0; i < bays; i++) {
        const width = pitch - 0.22;
        const x = bounds.left + 0.25 + (i + 0.5) * pitch,
          y = bounds.bottom + bottom + height / 2;
        const fits = [-1, 1].every((sx) =>
          [-1, 1].every((sy) =>
            insideCourtyardPolygon(
              x + sx * (width / 2 + 0.09),
              y + sy * (height / 2 + 0.12),
              polygon,
            ),
          ),
        );
        if (fits) openings.push({ x, y, width, height, panes: 4 });
      }
    }
    const entry = data ? courtyardEntrance(panel, data) : null;
    if (entry) {
      const door = schoolEntranceOpening(entry);
      for (let i = openings.length - 1; i >= 0; i--) {
        const o = openings[i];
        if (
          Math.abs(o.x - door.x) < (o.width + door.width) / 2 &&
          Math.abs(o.y - door.y) < (o.height + door.height) / 2
        )
          openings.splice(i, 1);
      }
      openings.push(door);
    }
    // User's west-hall sketch resolves the main-level courtyard window band.
    // Keep the older lower-level openings and high lights; use this same new row
    // from inside and outside, within the measured west corridor wall outline.
    if (source.sourceWallIndex === 64)
      for (let i = 0; i < bays; i++)
        openings.push({
          x: bounds.left + 0.25 + (i + 0.5) * pitch,
          y: SCHOOL_MAIN_FLOOR + 1.55,
          width: pitch - 0.22,
          height: 1.7,
          panes: 4,
        });
    if ([118, 121].includes(source.sourceWallIndex))
      for (const o of openings)
        if (o.y > bounds.bottom + 3) {
          o.y = SCHOOL_MAIN_FLOOR + 1.55;
          o.height = 1.7;
        }
    return { ...panel, source, openings };
  });

/** Offsets refer to the unchanged school wall triangle array from the same import. */
export const isDetailedCourtyardTriangle = (
  p: number[],
  offset: number,
  panels: FacadePanel[],
) => {
  const a = new Vector3(p[offset], p[offset + 1], p[offset + 2]);
  const b = new Vector3(p[offset + 3], p[offset + 4], p[offset + 5]);
  const c = new Vector3(p[offset + 6], p[offset + 7], p[offset + 8]);
  const center = a
    .clone()
    .add(b)
    .add(c)
    .multiplyScalar(1 / 3);
  return panels.some(
    (panel) =>
      panel.source.sourceTriangleOffsets.includes(offset) &&
      [a, b, c].every(
        (v) => Math.abs(v.clone().sub(panel.origin).dot(panel.normal)) < 0.025,
      ) &&
      insideCourtyardPolygon(
        center.clone().sub(panel.origin).dot(panel.tangent),
        center.y,
        panel.polygon,
      ),
  );
};
