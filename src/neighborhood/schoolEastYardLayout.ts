import type { NeighborhoodData } from "./neighborhoodData.ts";
import { eastConnectorEntrance, eastPanels } from "./schoolEastLayout.ts";
import { SCHOOL_PATH_THEME } from "./schoolPathTheme.ts";
import type { GroundPoint } from "./sceneTypes.ts";

/** DOP20-interpreted hardstanding; wall edges retain the source LoD2 registration. */
export const schoolEastYardLayout = (data: NeighborhoodData) => {
  const panel = eastPanels(data).find(p => p.source.profile === "link-south")!;
  const entry = eastConnectorEntrance(panel, data);
  const point = (u: number, out: number): GroundPoint => [
    panel.origin.x + panel.tangent.x * u + panel.normal.x * out,
    panel.origin.z + panel.tangent.z * u + panel.normal.z * out,
  ];
  const south = entry.center - 1.42, north = entry.center + 1.42;
  const connection = { northZ: 9.85, southZ: 12.05 };
  // The roof shadow in the southwest corner is not an edge of the paving.
  // The southeast lawn bay and narrow outer grass strip remain unpaved.
  const polygon: GroundPoint[] = [
    [38.825, 6.247], [46.242, 6.099], [51.173, 5.897],
    [52.15, 6.5], [52.3, connection.northZ], [53.498, connection.northZ],
    [53.498, connection.southZ], [52.35, connection.southZ], [51.7, 13.25],
    [46.42, 13.25], [46.536, 17.475], [39.144, 17.684],
    point(south, .005), point(south, -entry.recess),
    point(north, -entry.recess), point(north, .005),
  ];
  const grassEdges = new Set([2, 3, 4, 6, 7, 8, 9]);
  // Offset only exposed lawn edges. Walls, doorway and the adjoining path have
  // uninterrupted gray slabs rather than a brick line crossing the entrance.
  const edges = polygon.map((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    const inset = grassEdges.has(i) ? SCHOOL_PATH_THEME.border : 0;
    return { a: [a[0] - dz / length * inset, a[1] + dx / length * inset] as GroundPoint, dx, dz };
  });
  const field = edges.map((edge, i): GroundPoint => {
    const previous = edges[(i + edges.length - 1) % edges.length];
    const det = previous.dx * edge.dz - previous.dz * edge.dx;
    if (Math.abs(det) < 1e-10) return edge.a;
    const dx = edge.a[0] - previous.a[0], dz = edge.a[1] - previous.a[1];
    const t = (dx * edge.dz - dz * edge.dx) / det;
    return [previous.a[0] + previous.dx * t, previous.a[1] + previous.dz * t];
  });
  const gridYaw = Math.atan2(-panel.normal.z, panel.normal.x);
  const gridOrigin = point(entry.center, 0);
  const patches = [{
    polygon: field, color: SCHOOL_PATH_THEME.center,
    pitch: [.45, .45] as const, gap: .006, gridYaw, gridOrigin,
  }, ...[...grassEdges].map(i => ({
    polygon: [polygon[i], polygon[(i + 1) % polygon.length], field[(i + 1) % polygon.length], field[i]],
    color: SCHOOL_PATH_THEME.edge, pitch: [.2, .1] as const,
    gap: .004, gridYaw, gridOrigin,
  }))];
  return { polygon, field, connection, patches, backing: [{
    polygon, color: "#62675d", pitch: [1, 1] as const, gap: 0,
  }] };
};
