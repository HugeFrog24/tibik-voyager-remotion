import { ExtrudeGeometry, Path, Shape, Vector3 } from "three";
import type {
  NeighborhoodData,
  ResidentialFacadeSource,
} from "./neighborhoodData.ts";
import {
  facadePanel,
  insideCourtyardPolygon,
} from "./schoolCourtyardLayout.ts";
import type { FacadePanel } from "./facadeTypes.ts";

export const RESIDENTIAL_IDS = [
  "DEST_DESTLIKA0000SG17",
  "DEST_DESTLIKA0000SG19",
  "DEST_DESTLIKA0000SG1g",
  "DEST_DESTLIKA0000SG1j",
  "DEST_DESTLIKA0000SG1k",
  "DEST_DESTLIKA0003SCeX",
  "DEST_DESTLIKA0000SG1v",
];
export const RESIDENTIAL_STOREY_PITCH = 3.18;
type ResidentialOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  panes: number;
  kind: "window" | "vent" | "stair";
  shutter: number;
  row: number;
};
export type ResidentialPanel = Omit<FacadePanel, "source" | "openings"> & {
  source: ResidentialFacadeSource;
  openings: ResidentialOpening[];
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const residentialPoint = (
  panel: ResidentialPanel,
  u: number,
  y: number,
  out = 0,
) =>
  panel.origin
    .clone()
    .addScaledVector(panel.tangent, u)
    .add(new Vector3(0, y, 0))
    .addScaledVector(panel.normal, out);

/** Use the source outline with actual holes, including in the low foundation band. */
export const residentialWallGeometry = (panel: ResidentialPanel) => {
  const shape = new Shape(),
    foundation = new Shape();
  panel.polygon.forEach(([x, y], i) =>
    i ? shape.lineTo(x, y) : shape.moveTo(x, y),
  );
  shape.closePath();
  const { left, right, bottom } = panel.bounds;
  foundation.moveTo(left, bottom);
  foundation.lineTo(right, bottom);
  foundation.lineTo(right, bottom + 0.76);
  foundation.lineTo(left, bottom + 0.76);
  foundation.closePath();
  for (const o of panel.openings) {
    const hole = new Path(),
      l = o.x - o.width / 2,
      r = o.x + o.width / 2,
      b = o.y - o.height / 2,
      t = o.y + o.height / 2;
    hole.moveTo(l, b);
    hole.lineTo(l, t);
    hole.lineTo(r, t);
    hole.lineTo(r, b);
    hole.closePath();
    shape.holes.push(hole);
    if (o.kind === "vent") foundation.holes.push(hole.clone());
  }
  const wall = new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
  wall.translate(0, 0, -0.2);
  const base =
    panel.source.profile === "glass-stair"
      ? null
      : new ExtrudeGeometry(foundation, { depth: 0.02, bevelEnabled: false });
  return { wall, base };
};

export const residentialPanels = (data: NeighborhoodData): ResidentialPanel[] =>
  data.residentialFacades.map((source) => {
    const panel: ResidentialPanel = {
      ...facadePanel(source),
      source,
      openings: [],
    };
    const { left, right, bottom, top } = panel.bounds,
      span = right - left;
    const add = (o: ResidentialOpening) => {
      if (
        [-1, 1].every((sx) =>
          [-1, 1].every((sy) =>
            insideCourtyardPolygon(
              o.x + (sx * o.width) / 2,
              o.y + (sy * o.height) / 2,
              panel.polygon,
            ),
          ),
        )
      )
        panel.openings.push(o);
    };
    if (source.profile === "glass-stair") {
      add({
        x: (left + right) / 2,
        y: (bottom + top) / 2,
        width: span - 0.1,
        height: top - bottom - 0.14,
        panes: 1,
        kind: "stair",
        shutter: 0,
        row: 0,
      });
    } else {
      const count = Math.max(1, Math.round(span / 3.8)),
        pitch = span / count;
      for (let bay = 0; bay < count; bay++) {
        const x = left + (bay + 0.5) * pitch;
        for (let row = 0; row < 5; row++) {
          const wide = row === 0 || (source.sourceWallIndex + bay) % 4 === 1;
          const width = Math.min(pitch - 0.75, wide ? 1.98 : 1.7),
            height = 1.45;
          const shutter =
            source.buildingId === "DEST_DESTLIKA0000SG1v" &&
            source.sourceWallIndex === 5
              ? row === 2 && bay === 1
                ? 0.6
                : row === 3 && bay === 0
                  ? 0.4
                  : 0
              : row === 2 && (source.sourceWallIndex + bay) % 7 === 0
                ? 0.28
                : 0;
          add({
            x,
            y: bottom + 1.75 + row * RESIDENTIAL_STOREY_PITCH + height / 2,
            width,
            height,
            panes: wide ? 3 : 2,
            kind: "window",
            shutter,
            row,
          });
        }
        add({
          x,
          y: bottom + 0.34,
          width: 0.64,
          height: 0.32,
          panes: 1,
          kind: "vent",
          shutter: 0,
          row: -1,
        });
      }
    }
    return panel;
  });

export type ResidentialTower = {
  key: string;
  buildingId: string;
  apex: [number, number];
  center: [number, number];
  axis: [number, number];
  inward: [number, number];
  width: number;
  bottom: number;
  top: number;
  address?: string;
};
export const residentialTowers = (
  panels: ResidentialPanel[],
): ResidentialTower[] => {
  const grouped = new Map<string, ResidentialPanel[]>();
  for (const p of panels.filter((p) => p.source.profile === "glass-stair")) {
    const apex = p.source.points.reduce(
        (a, b) => (a[2] < b[2] ? a : b),
        p.source.points[0],
      ),
      key = `${p.source.buildingId}:${apex[0]}:${apex[2]}`;
    grouped.set(key, [...(grouped.get(key) ?? []), p]);
  }
  return [...grouped.entries()].map(([key, faces]) => {
    const pts = faces.flatMap((p) => p.source.points),
      apex = pts.reduce((a, b) => (a[2] < b[2] ? a : b), pts[0]);
    const ends = [
      ...new Map(
        pts
          .filter((p) => p[2] > apex[2] + 0.5)
          .map((p) => [`${p[0]},${p[2]}`, p]),
      ).values(),
    ].sort((a, b) => a[0] - b[0]);
    const a = ends[0],
      b = ends.at(-1)!,
      width = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const axis: [number, number] = [
      (b[0] - a[0]) / width,
      (b[2] - a[2]) / width,
    ];
    return {
      key,
      buildingId: faces[0].source.buildingId,
      apex: [apex[0], apex[2]],
      center: [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2],
      axis,
      inward: [-axis[1], axis[0]],
      width,
      bottom: Math.min(...pts.map((p) => p[1])),
      top: Math.max(...pts.map((p) => p[1])),
      address:
        faces[0].source.buildingId === "DEST_DESTLIKA0000SG1v"
          ? "Zscherbener Str. 3"
          : undefined,
    };
  });
};

export const residentialRetainedWalls = (
  data: NeighborhoodData,
  panels: ResidentialPanel[],
) =>
  data.buildings
    .filter((b) => RESIDENTIAL_IDS.includes(b.id))
    .flatMap((b) => {
      const offsets = new Set(
        panels
          .filter((p) => p.source.buildingId === b.id)
          .flatMap((p) => p.source.sourceTriangleOffsets),
      );
      return b.walls.filter((_, i) => !offsets.has(Math.floor(i / 9) * 9));
    });
