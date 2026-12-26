import { earthGravity } from "./earthPhysics.ts";

type Vec3 = [number, number, number];
type Body = {
  id: string;
  radius: number;
  mass: number;
  color: string;
  position: Vec3;
  velocity: Vec3;
};
export type Impact = { time: number; position: Vec3; strength: number };
export type PhysicsSettings = {
  gravity: number;
  restitution: number;
  friction: number;
};
export type Simulation = { frames: Body[][]; impacts: Impact[] };

const STARTING_BODIES: Body[] = [
  {
    id: "copper",
    radius: 0.62,
    mass: 2.4,
    color: "#e7a679",
    position: [-1.65, 4.3, -0.7],
    velocity: [0.95, 0, 0.28],
  },
  {
    id: "ice",
    radius: 0.46,
    mass: 1.1,
    color: "#8fe8ff",
    position: [0.25, 5.1, 0.5],
    velocity: [-0.42, 0, -0.38],
  },
  {
    id: "gold",
    radius: 0.54,
    mass: 1.8,
    color: "#ffd58a",
    position: [1.65, 5.8, -0.45],
    velocity: [-1.05, 0, 0.35],
  },
  {
    id: "pearl",
    radius: 0.38,
    mass: 0.7,
    color: "#e7e6ff",
    position: [-0.1, 6.6, 1.2],
    velocity: [0.3, 0, -0.64],
  },
];

const ARENA_RADIUS = 4.35;
const STEPS_PER_SECOND = 120;
const copyBodies = (bodies: Body[]): Body[] =>
  bodies.map((body) => ({
    ...body,
    position: [...body.position],
    velocity: [...body.velocity],
  }));

/** Fixed-step simulation. Every frame is reproducible regardless of render order. */
export const simulate = (
  fps: number,
  durationInFrames: number,
  settings: PhysicsSettings,
): Simulation => {
  const bodies = copyBodies(STARTING_BODIES);
  const fixedFrames: Body[][] = [copyBodies(bodies)];
  const impacts: Impact[] = [];
  const dt = 1 / STEPS_PER_SECOND;
  const totalSteps = Math.ceil(
    ((durationInFrames - 1) / fps) * STEPS_PER_SECOND,
  );

  for (let step = 0; step < totalSteps; step++) {
    for (const body of bodies) {
      const [p, v] = [body.position, body.velocity];
      v[1] -= earthGravity(Math.max(0, p[1]), settings.gravity) * dt;
      p[0] += v[0] * dt;
      p[1] += v[1] * dt;
      p[2] += v[2] * dt;

      if (p[1] < body.radius) {
        const impactSpeed = -v[1];
        p[1] = body.radius;
        if (impactSpeed > 0) {
          v[1] = impactSpeed < 0.3 ? 0 : impactSpeed * settings.restitution;
          if (impactSpeed > 1.1)
            impacts.push({
              time: (step + 1) * dt,
              position: [p[0], 0.03, p[2]],
              strength: Math.min(impactSpeed / 8, 1),
            });
        }
        const drag = Math.max(0, 1 - settings.friction * dt);
        v[0] *= drag;
        v[2] *= drag;
      }

      const distance = Math.hypot(p[0], p[2]);
      const maxDistance = ARENA_RADIUS - body.radius;
      if (distance > maxDistance) {
        const nx = p[0] / distance;
        const nz = p[2] / distance;
        p[0] = nx * maxDistance;
        p[2] = nz * maxDistance;
        const outwardSpeed = v[0] * nx + v[2] * nz;
        if (outwardSpeed > 0) {
          v[0] -= (1 + settings.restitution) * outwardSpeed * nx;
          v[2] -= (1 + settings.restitution) * outwardSpeed * nz;
        }
      }
    }

    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const delta: Vec3 = [
          b.position[0] - a.position[0],
          b.position[1] - a.position[1],
          b.position[2] - a.position[2],
        ];
        const distance = Math.hypot(...delta);
        const minimum = a.radius + b.radius;
        if (distance >= minimum || distance < 1e-8) continue;

        const normal: Vec3 = delta.map(
          (component) => component / distance,
        ) as Vec3;
        const inverseMassA = 1 / a.mass;
        const inverseMassB = 1 / b.mass;
        const correction = (minimum - distance) / (inverseMassA + inverseMassB);
        for (let axis = 0; axis < 3; axis++) {
          a.position[axis] -= normal[axis] * correction * inverseMassA;
          b.position[axis] += normal[axis] * correction * inverseMassB;
        }
        const relativeSpeed = normal.reduce(
          (sum, component, axis) =>
            sum + component * (b.velocity[axis] - a.velocity[axis]),
          0,
        );
        if (relativeSpeed >= 0) continue;
        const impulse =
          (-(1 + settings.restitution) * relativeSpeed) /
          (inverseMassA + inverseMassB);
        for (let axis = 0; axis < 3; axis++) {
          a.velocity[axis] -= impulse * inverseMassA * normal[axis];
          b.velocity[axis] += impulse * inverseMassB * normal[axis];
        }
      }
    }
    fixedFrames.push(copyBodies(bodies));
  }

  // Sample the fixed trajectory at the exact timestamp of each video frame.
  // Interpolation gives distinct, smooth positions even when output FPS exceeds 120.
  const frames: Body[][] = Array.from(
    { length: durationInFrames },
    (_, frame) => {
      const position = (frame / fps) * STEPS_PER_SECOND;
      const lower = Math.floor(position);
      const upper = Math.min(lower + 1, totalSteps);
      const alpha = position - lower;
      return fixedFrames[lower].map((body, index) => ({
        ...body,
        position: body.position.map(
          (value, axis) =>
            value + (fixedFrames[upper][index].position[axis] - value) * alpha,
        ) as Vec3,
        velocity: body.velocity.map(
          (value, axis) =>
            value + (fixedFrames[upper][index].velocity[axis] - value) * alpha,
        ) as Vec3,
      }));
    },
  );
  return { frames, impacts };
};
