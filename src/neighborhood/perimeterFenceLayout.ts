import { Quaternion, Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { SOUTH_CAR_GATE } from "./schoolGateLayout.ts";

/** @internal Test/build inspection API; retained outside the render graph. */
export const PERIMETER_FENCE = {
  campusWayId: 178706076,
  grassFenceWayId: 203934727,
  targetPanelLength: 2.0,
  barsPerPanel: 15,
  topRail: 1.72,
  bottomRail: 0.14,
  railHeight: 0.045,
  spikeHeight: 0.065,
  spikePitch: 0.05,
  postHeight: 1.84,
  northOpeningX: [-23.2, 45] as const,
};
export type FenceInstance = {
  position: [number, number, number];
  scale: [number, number, number];
  quaternion: [number, number, number, number];
};
export const perimeterFenceRoutes = (data: NeighborhoodData) => {
  const c = PERIMETER_FENCE,
    campus = data.perimeterWays.find((w) => w.id === c.campusWayId)!.points,
    dog = data.perimeterWays.find((w) => w.id === c.grassFenceWayId)!.points;
  // Retained source traversal: the amenity=school polygon includes the eastern
  // field, whose actual barrier=fence way supplies the common divider.
  const nw = campus[0],
    joinNorth = dog[4],
    mid = dog[0],
    joinSouth = dog[1];
  const atX = (x: number): GroundPoint => [
    x,
    nw[1] + ((joinNorth[1] - nw[1]) * (x - nw[0])) / (joinNorth[0] - nw[0]),
  ];
  const schoolRing = [
    nw,
    joinNorth,
    mid,
    joinSouth,
    campus[5],
    campus[6],
    campus[7],
    nw,
  ];
  const southAtX = (x: number): GroundPoint => [
    x,
    campus[5][1] +
      ((campus[6][1] - campus[5][1]) * (x - campus[5][0])) /
        (campus[6][0] - campus[5][0]),
  ];
  const gateEast = southAtX(SOUTH_CAR_GATE.centerX + SOUTH_CAR_GATE.width / 2),
    gateWest = southAtX(SOUTH_CAR_GATE.centerX - SOUTH_CAR_GATE.width / 2);
  return {
    schoolRing,
    grassRing: dog,
    northOpening: [atX(c.northOpeningX[0]), atX(c.northOpeningX[1])],
    routes: [
      { id: "school northwest", points: [nw, atX(c.northOpeningX[0])] },
      { id: "school northeast", points: [atX(c.northOpeningX[1]), joinNorth] },
      {
        id: "shared school / grass-field divider",
        points: [joinNorth, mid, joinSouth],
      },
      {
        id: "school southeast",
        points: [joinSouth, campus[5], gateEast],
      },
      { id: "school south car gate", points: [gateEast, gateWest] },
      {
        id: "school southwest",
        points: [gateWest, campus[6], campus[7], nw],
      },
      {
        id: "grass-field north east south",
        points: [joinNorth, dog[3], dog[2], joinSouth],
      },
    ],
  };
};
export const perimeterFenceLayout = (data: NeighborhoodData) => {
  const c = PERIMETER_FENCE,
    r = perimeterFenceRoutes(data);
  const posts: FenceInstance[] = [],
    rails: FenceInstance[] = [],
    bars: FenceInstance[] = [],
    spikes: FenceInstance[] = [];
  const bays: {
    a: GroundPoint;
    b: GroundPoint;
    route: string;
    barStart: number;
    barCount: number;
  }[] = [];
  const seen = new Set<string>();
  const ground = (p: GroundPoint) => terrainSurfaceHeight(data, ...p);
  const pose = (
    position: FenceInstance["position"],
    scale: FenceInstance["scale"],
    q = new Quaternion(),
  ): FenceInstance => ({ position, scale, quaternion: q.toArray() });
  const post = (p: GroundPoint) => {
    const key = p.map((v) => v.toFixed(3)).join(":");
    if (seen.has(key)) return;
    seen.add(key);
    const y = ground(p);
    posts.push(
      pose(
        [p[0], y + c.postHeight / 2 - 0.025, p[1]],
        [0.06, c.postHeight + 0.05, 0.06],
      ),
    );
    posts.push(pose([p[0], y + c.postHeight, p[1]], [0.075, 0.022, 0.075]));
  };
  for (const route of r.routes)
    for (let edge = 1; edge < route.points.length; edge++) {
      const a = route.points[edge - 1],
        b = route.points[edge],
        length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(1, Math.round(length / c.targetPanelLength));
      const point = (t: number): GroundPoint => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ];
      for (let i = 0; i < count; i++) {
        const p = point(i / count),
          q = point((i + 1) / count),
          py = ground(p),
          qy = ground(q),
          width = length / count,
          angle = -Math.atan2(q[1] - p[1], q[0] - p[0]),
          yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle);
        post(p);
        post(q);
        const start = bars.length;
        for (let n = 0; n < c.barsPerPanel; n++) {
          const t = (n + 1) / (c.barsPerPanel + 1),
            v = point((i + t) / count),
            bottom = ground(v) + 0.1,
            top = py + (qy - py) * t + c.topRail;
          bars.push(
            pose(
              [v[0], (bottom + top) / 2, v[1]],
              [0.016, top - bottom, 0.016],
            ),
          );
        }
        for (const h of [c.bottomRail, c.topRail]) {
          const from = new Vector3(p[0], py + h, p[1]),
            to = new Vector3(q[0], qy + h, q[1]),
            delta = to.clone().sub(from);
          rails.push(
            pose(
              from.add(to).multiplyScalar(0.5).toArray(),
              [delta.length() - 0.05, c.railHeight, 0.03],
              new Quaternion().setFromUnitVectors(
                new Vector3(1, 0, 0),
                delta.normalize(),
              ),
            ),
          );
        }
        const teeth = Math.max(1, Math.floor((width - 0.08) / c.spikePitch));
        for (let n = 0; n < teeth; n++) {
          const t = (n + 0.5) / teeth,
            v = point((i + t) / count),
            y =
              py +
              (qy - py) * t +
              c.topRail +
              c.railHeight / 2 +
              c.spikeHeight / 2;
          spikes.push(
            pose([v[0], y, v[1]], [0.035, c.spikeHeight, 0.004], yaw),
          );
        }
        bays.push({
          a: p,
          b: q,
          route: route.id,
          barStart: start,
          barCount: bars.length - start,
        });
      }
    }
  return { ...r, posts, rails, bars, spikes, bays };
};
