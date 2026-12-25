import type { GroundPoint } from "./sceneTypes.ts";

/** DOP20-fitted two-lane loop; all dimensions are image estimates, not norms.
 * X/Z anchors are retained separately in references/running-track-registration.json. */
export const RUNNING_TRACK = {
  center: [84.1, 1.65] as GroundPoint,
  angle: -0.0274,
  centerlineWidth: 43.1,
  centerlineLength: 63.5,
  northRadius: 5.1,
  southRadius: 4.2,
  width: 3.2,
  dividerWidth: 0.065,
  crossMarkWidth: 0.075,
  red: "#9b4b4d",
  aqua: "#73ad9d",
  white: "#e5e4d6",
} as const;

export type TrackPart =
  | { id: string; kind: "straight"; a: GroundPoint; b: GroundPoint }
  | {
      id: string;
      kind: "corner";
      center: GroundPoint;
      radius: number;
      start: number;
      end: number;
    };

const trackWorld = ([x, z]: GroundPoint): GroundPoint => {
  const c = RUNNING_TRACK,
    a = Math.cos(c.angle),
    b = Math.sin(c.angle);
  return [c.center[0] + x * a - z * b, c.center[1] + x * b + z * a];
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const trackParts = (
  southRadius: number = RUNNING_TRACK.southRadius,
): TrackPart[] => {
  const {
      centerlineWidth: w,
      centerlineLength: l,
      northRadius: n,
    } = RUNNING_TRACK,
    s = southRadius;
  return [
    {
      id: "north straight",
      kind: "straight",
      a: [-w / 2 + n, -l / 2],
      b: [w / 2 - n, -l / 2],
    },
    {
      id: "north-east bend",
      kind: "corner",
      center: [w / 2 - n, -l / 2 + n],
      radius: n,
      start: -Math.PI / 2,
      end: 0,
    },
    {
      id: "east straight",
      kind: "straight",
      a: [w / 2, -l / 2 + n],
      b: [w / 2, l / 2 - s],
    },
    {
      id: "south-east bend",
      kind: "corner",
      center: [w / 2 - s, l / 2 - s],
      radius: s,
      start: 0,
      end: Math.PI / 2,
    },
    {
      id: "south straight",
      kind: "straight",
      a: [w / 2 - s, l / 2],
      b: [-w / 2 + s, l / 2],
    },
    {
      id: "south-west bend",
      kind: "corner",
      center: [-w / 2 + s, l / 2 - s],
      radius: s,
      start: Math.PI / 2,
      end: Math.PI,
    },
    {
      id: "west straight",
      kind: "straight",
      a: [-w / 2, l / 2 - s],
      b: [-w / 2, -l / 2 + n],
    },
    {
      id: "north-west bend",
      kind: "corner",
      center: [-w / 2 + n, -l / 2 + n],
      radius: n,
      start: Math.PI,
      end: Math.PI * 1.5,
    },
  ];
};

/** Clearance for introduced low understorey; surveyed tree locations are not moved. */
export const blocksRunningTrack = (x: number, z: number, radius = 0) => {
  const c = RUNNING_TRACK,
    dx = x - c.center[0],
    dz = z - c.center[1],
    a = Math.cos(c.angle),
    b = Math.sin(c.angle);
  const u = dx * a + dz * b,
    v = -dx * b + dz * a,
    r = v < 0 ? c.northRadius : c.southRadius;
  const qx = Math.abs(u) - (c.centerlineWidth / 2 - r),
    qz = Math.abs(v) - (c.centerlineLength / 2 - r);
  const signed =
    Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) +
    Math.min(Math.max(qx, qz), 0) -
    r;
  return Math.abs(signed) < c.width / 2 + radius;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const trackSample = (
  part: TrackPart,
  t: number,
  offset = 0,
): GroundPoint => {
  if (part.kind === "corner") {
    const a = part.start + (part.end - part.start) * t;
    return trackWorld([
      part.center[0] + Math.cos(a) * (part.radius + offset),
      part.center[1] + Math.sin(a) * (part.radius + offset),
    ]);
  }
  const dx = part.b[0] - part.a[0],
    dz = part.b[1] - part.a[1],
    length = Math.hypot(dx, dz);
  return trackWorld([
    part.a[0] + dx * t + (dz / length) * offset,
    part.a[1] + dz * t - (dx / length) * offset,
  ]);
};

const linePatch = (
  a: GroundPoint,
  b: GroundPoint,
  width: number,
): GroundPoint[] => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dx, dz),
    nx = ((-dz / l) * width) / 2,
    nz = ((dx / l) * width) / 2;
  return [
    [a[0] + nx, a[1] + nz],
    [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz],
    [a[0] - nx, a[1] - nz],
  ];
};

/** Fit a frontage connector to the same outer edge as the west straight. */
export const westTrackEdgeAtZ = (z: number): GroundPoint => {
  const part = trackParts().find(p => p.id === "west straight")!;
  const a = trackSample(part, 0, RUNNING_TRACK.width / 2);
  const b = trackSample(part, 1, RUNNING_TRACK.width / 2);
  return [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z];
};

export const runningTrackLayout = () => {
  const c = RUNNING_TRACK,
    parts = trackParts();
  const surfaces: {
    part: string;
    kind: "straight" | "corner";
    polygon: GroundPoint[];
    color: string;
  }[] = [];
  const paint: {
    part: string;
    kind: "divider" | "corner-boundary" | "corner-middle";
    polygon: GroundPoint[];
  }[] = [];
  const centerline: GroundPoint[] = [];
  for (const part of parts) {
    const length =
      part.kind === "corner"
        ? (part.end - part.start) * part.radius
        : Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]);
    const count = Math.ceil(length / 0.35);
    for (let i = 0; i < count; i++) {
      const a = i / count,
        b = (i + 1) / count;
      const band = (half: number) => [
        trackSample(part, a, half),
        trackSample(part, b, half),
        trackSample(part, b, -half),
        trackSample(part, a, -half),
      ];
      surfaces.push({
        part: part.id,
        kind: part.kind,
        polygon: band(c.width / 2),
        color: part.kind === "corner" ? c.aqua : c.red,
      });
      paint.push({
        part: part.id,
        kind: "divider",
        polygon: band(c.dividerWidth / 2),
      });
      centerline.push(trackSample(part, a));
    }
    if (part.kind === "corner")
      for (const t of [0, 0.5, 1])
        paint.push({
          part: part.id,
          kind: t === 0.5 ? "corner-middle" : "corner-boundary",
          polygon: linePatch(
            trackSample(part, t, -c.width / 2),
            trackSample(part, t, c.width / 2),
            c.crossMarkWidth,
          ),
        });
  }
  centerline.push(centerline[0]);
  return { surfaces, paint, centerline, parts };
};
