import { Euler, Quaternion, Vector3 } from "three";
import {
  ANTENNA_BASE,
  ANTENNA_ELBOW,
  ANTENNA_TIP,
  DISH_STRUT_BASE,
  DISH_STRUT_ELBOW,
  PANEL_BANK_OFFSET,
  WING_COLUMNS,
  WING_ROWS,
  WING_SCALE,
  dishPosition,
  dishScale,
  wingColumnX,
  wingSparLength,
  wingSweep,
  type CraftVariant,
} from "./craftLayout.ts";
import {
  FLIGHT_DURATION,
  PASS_DURATION,
  PLANETS_BY_PASS,
  POV_PASS,
  STARS_BY_PASS,
  defaultCameraPosition,
  flightAttitude,
  flightDirection,
  flightPosition,
  passIndexAt,
  type PlanetSpec,
  type StarSpec,
} from "./flightPath.ts";
import { headRotationAt } from "./headMotion.ts";
import type { Point3 } from "./rigMath";
import {
  STUDIO_CAMERA_BOUND_RADIUS,
  STUDIO_CAMERA_CENTER,
} from "./studioCameraLayout.ts";

/** Conservative enclosing spheres for the soft body and each piece of hardware. */
type CollisionProxy = { name: string; center: Point3; radius: number };
type CelestialBody = PlanetSpec | StarSpec;
const bodiesForPass = (
  pass: number,
  planetsByPass: readonly (readonly PlanetSpec[])[],
) => [...(planetsByPass[pass] ?? []), ...(STARS_BY_PASS[pass] ?? [])];
export type Collision = {
  variant: CraftVariant;
  seconds: number;
  pass: number;
  planet: CelestialBody["kind"];
  component: string;
  clearance: number;
};

const SAFETY_MARGIN = 0.18;
const CAMERA_MARGIN = 0.35;
const vector = (point: Point3) => new Vector3(...point);
const tuple = (v: Vector3): Point3 => [v.x, v.y, v.z];

const proxiesFor = (variant: CraftVariant): CollisionProxy[] => {
  const proxies: CollisionProxy[] = [
    { name: "torso", center: [0, 0.19, -0.1], radius: 1.55 },
    { name: "left arm and hand", center: [-1.12, 0.61, 0.52], radius: 0.96 },
    { name: "right arm and hand", center: [1.12, 0.61, 0.52], radius: 0.96 },
    { name: "left leg and foot", center: [-0.92, -1.32, 0.46], radius: 1.23 },
    { name: "right leg and foot", center: [0.92, -1.32, 0.46], radius: 1.23 },
    { name: "left forward foot", center: [-0.93, -1.76, 1.1], radius: 0.85 },
    { name: "right forward foot", center: [0.93, -1.76, 1.1], radius: 0.85 },
    { name: "ribbon", center: [0.75, 0.55, 0.45], radius: 0.75 },
    {
      name: "dish",
      center: dishPosition(variant),
      radius: 1.04 * dishScale(variant),
    },
    { name: "dish support lower", center: [1.47, 1.02, -0.09], radius: 0.7 },
    { name: "dish support upper", center: [2.29, 1.7, 0.81], radius: 0.86 },
    { name: "antenna mast", center: [-1.84, 2.15, -0.48], radius: 1.55 },
    { name: "antenna tip", center: [-2.7, 3.77, -0.57], radius: 0.53 },
    { name: "instrument", center: [1.92, -0.35, -0.72], radius: 0.47 },
    {
      name: "studio camera",
      center: STUDIO_CAMERA_CENTER,
      radius: STUDIO_CAMERA_BOUND_RADIUS,
    },
    { name: "studio camera mount", center: [-1.45, 0.5, 0.7], radius: 0.9 },
  ];
  const sweep = wingSweep(variant);
  for (const side of [-1, 1] as const) {
    const rotation = new Euler(0, 0, side * sweep);
    for (let index = 0; index < WING_COLUMNS; index++) {
      const x = wingColumnX(variant, side, index);
      for (const bankZ of [-PANEL_BANK_OFFSET, PANEL_BANK_OFFSET]) {
        for (const [row, y] of WING_ROWS.entries()) {
          const local = new Vector3(
            x * WING_SCALE[0],
            y * WING_SCALE[1],
            bankZ,
          ).applyEuler(rotation);
          local.add(new Vector3(side * 1.03, 0.2, -0.39));
          proxies.push({
            name: `${side < 0 ? "left" : "right"} ${bankZ < 0 ? "rear" : "front"} panel ${index + 1} row ${row + 1}`,
            center: tuple(local),
            radius: Math.hypot(
              (0.77 * WING_SCALE[0]) / 2,
              (1.02 * WING_SCALE[1]) / 2,
              0.07,
            ),
          });
        }
        const supportZ = bankZ + (bankZ < 0 ? 0.05 : -0.05);
        const strut = new Vector3(x * WING_SCALE[0], 0, supportZ).applyEuler(
          rotation,
        );
        strut.add(new Vector3(side * 1.03, 0.2, -0.39));
        proxies.push({
          name: `${side < 0 ? "left" : "right"} ${bankZ < 0 ? "rear" : "front"} crossbar ${index + 1}`,
          center: tuple(strut),
          radius: 0.35,
        });
      }
    }
    // Sample the thin spar closely enough that each enclosing sphere overlaps.
    const sparEnd = wingSparLength(variant, side) * WING_SCALE[0];
    for (let x = 0; x <= sparEnd + 0.001; x += 0.38) {
      for (const bankZ of [-PANEL_BANK_OFFSET, PANEL_BANK_OFFSET]) {
        const supportZ = bankZ + (bankZ < 0 ? 0.05 : -0.05);
        const local = new Vector3(side * x, 0, supportZ).applyEuler(rotation);
        local.add(new Vector3(side * 1.03, 0.2, -0.39));
        proxies.push({
          name: `${side < 0 ? "left" : "right"} ${bankZ < 0 ? "rear" : "front"} spar`,
          center: tuple(local),
          radius: 0.26,
        });
      }
    }
  }
  return proxies;
};

const PROXIES: Record<CraftVariant, CollisionProxy[]> = {
  balanced: proxiesFor("balanced"),
  swept: proxiesFor("swept"),
  voyager: proxiesFor("voyager"),
};

const HEAD_PIVOT = new Vector3(0, 1.48, 0.02);
const HEAD_SURFACE_CENTER = new Vector3(0, 0.38, 0.28);
const HEAD_RADII = new Vector3(1.32, 0.9, 0.98);
const headTransform = (seconds: number) =>
  new Euler(...headRotationAt(seconds));
const movingHeadProxies = (seconds: number): CollisionProxy[] => {
  const rotation = headTransform(seconds);
  const place = (local: Point3) =>
    tuple(vector(local).applyEuler(rotation).add(HEAD_PIVOT));
  return [
    { name: "head", center: place([0, 0.38, 0.28]), radius: 1.55 },
    {
      name: "left eye socket",
      center: place([-0.84, 1.12, 0.43]),
      radius: 0.57,
    },
    {
      name: "right eye socket",
      center: place([0.84, 1.12, 0.43]),
      radius: 0.57,
    },
  ];
};
const proxiesAt = (variant: CraftVariant, seconds: number) => [
  ...PROXIES[variant],
  ...movingHeadProxies(seconds),
];

/** Minimum gap from the moving head surface to nearby fixed antenna and dish hardware. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const headRigClearanceAt = (seconds: number, variant: CraftVariant) => {
  const headRotation = headTransform(seconds);
  const inverse = new Quaternion().setFromEuler(headRotation).invert();
  const eyeCenters = ([-1, 1] as const).map((side) =>
    new Vector3(side * 0.84, 1.12, 0.43)
      .applyEuler(headRotation)
      .add(HEAD_PIVOT),
  );
  const headGap = (point: Vector3) => {
    const local = point
      .clone()
      .sub(HEAD_PIVOT)
      .applyQuaternion(inverse)
      .sub(HEAD_SURFACE_CENTER);
    const normalized = Math.hypot(
      local.x / HEAD_RADII.x,
      local.y / HEAD_RADII.y,
      local.z / HEAD_RADII.z,
    );
    return Math.min(
      (normalized - 1) * Math.min(HEAD_RADII.x, HEAD_RADII.y, HEAD_RADII.z),
      ...eyeCenters.map((eye) => eye.distanceTo(point) - 0.55),
    );
  };
  let minimum = Infinity;
  const rods: { from: Point3; to: Point3; radius: number }[] = [
    { from: ANTENNA_BASE, to: ANTENNA_ELBOW, radius: 0.028 },
    { from: ANTENNA_ELBOW, to: ANTENNA_TIP, radius: 0.14 },
    { from: DISH_STRUT_BASE, to: DISH_STRUT_ELBOW, radius: 0.065 },
    {
      from: DISH_STRUT_ELBOW,
      to: [
        dishPosition(variant)[0],
        dishPosition(variant)[1],
        dishPosition(variant)[2] - 0.24,
      ],
      radius: 0.045,
    },
  ];
  for (const rod of rods) {
    const from = vector(rod.from);
    const to = vector(rod.to);
    for (let sample = 0; sample <= 36; sample++) {
      const point = from.clone().lerp(to, sample / 36);
      minimum = Math.min(minimum, headGap(point) - rod.radius);
    }
  }
  const dish = dishPosition(variant);
  const scale = dishScale(variant);
  for (let sample = 0; sample < 72; sample++) {
    const angle = (sample / 72) * Math.PI * 2;
    const rim = new Vector3(
      dish[0] + Math.cos(angle) * 0.77 * scale,
      dish[1] + Math.sin(angle) * 0.77 * scale,
      dish[2] + 0.19 * scale,
    );
    minimum = Math.min(minimum, headGap(rim) - 0.026 * scale);
  }
  return minimum;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const findFirstHeadRigCollision = (sampleHz = 120, margin = 0.05) => {
  for (let frame = 0; frame <= FLIGHT_DURATION * sampleHz; frame++) {
    const seconds = Math.min(FLIGHT_DURATION - 1e-6, frame / sampleHz);
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      const clearance = headRigClearanceAt(seconds, variant);
      if (clearance < margin) return { seconds, variant, clearance };
    }
  }
  return null;
};

const ringClearance = (
  center: Vector3,
  radius: number,
  planet: CelestialBody,
) => {
  const ring = "ring" in planet ? planet.ring : undefined;
  if (!ring) return Infinity;
  const orientation = "orientation" in planet ? planet.orientation : undefined;
  const inverse = new Quaternion()
    .setFromEuler(new Euler(...(orientation ?? [0, 0, 0])))
    .multiply(new Quaternion().setFromEuler(new Euler(...ring.rotation)))
    .invert();
  const point = center
    .clone()
    .sub(vector(planet.center))
    .applyQuaternion(inverse);
  const radial = Math.hypot(point.x, point.y);
  const radialGap =
    radial < ring.innerRadius
      ? ring.innerRadius - radial
      : radial > ring.outerRadius
        ? radial - ring.outerRadius
        : 0;
  return Math.hypot(radialGap, point.z) - radius;
};

const planetClearance = (
  center: Vector3,
  radius: number,
  planet: CelestialBody,
) =>
  Math.min(
    center.distanceTo(vector(planet.center)) - radius - planet.radius,
    ringClearance(center, radius, planet),
  );

export type CourseIntersection = {
  seconds: number;
  pass: number;
  planet: CelestialBody["kind"];
  direction: "ahead" | "behind";
  clearance: number;
  variant: CraftVariant;
  component: string;
};

/** Clearance of parallel unbounded course rays through every craft component. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const courseClearanceAt = (
  passSeconds: number,
  planet: CelestialBody,
  variant?: CraftVariant,
  seconds = passSeconds,
) => {
  const origin = vector(flightPosition(passSeconds));
  const direction = vector(flightDirection(passSeconds)).normalize();
  const along = vector(planet.center).sub(origin).dot(direction);
  const proxies = variant
    ? proxiesAt(variant, seconds)
    : [{ name: "centerline", center: [0, 0, 0] as Point3, radius: 0 }];
  const attitude = new Euler(...flightAttitude(seconds));
  let clearance = Infinity;
  let component = "centerline";
  for (const proxy of proxies) {
    const center = vector(proxy.center).applyEuler(attitude).add(origin);
    const toPlanet = vector(planet.center).sub(center);
    const distance = toPlanet
      .addScaledVector(direction, -toPlanet.dot(direction))
      .length();
    const gap = distance - planet.radius - proxy.radius;
    if (gap < clearance) {
      clearance = gap;
      component = proxy.name;
    }
  }
  return {
    clearance,
    component,
    direction: along >= 0 ? ("ahead" as const) : ("behind" as const),
  };
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const findFirstCourseIntersection = (
  planetsByPass: readonly (readonly PlanetSpec[])[] = PLANETS_BY_PASS,
  sampleHz = 120,
  margin = 2,
): CourseIntersection | null => {
  for (let pass = 0; pass < planetsByPass.length; pass++) {
    for (let sample = 0; sample <= PASS_DURATION * sampleHz; sample++) {
      const passSeconds = Math.min(PASS_DURATION - 1e-6, sample / sampleHz);
      const seconds = pass * PASS_DURATION + passSeconds;
      for (const planet of bodiesForPass(pass, planetsByPass)) {
        for (const variant of ["balanced", "swept", "voyager"] as const) {
          const { clearance, direction, component } = courseClearanceAt(
            passSeconds,
            planet,
            variant,
            seconds,
          );
          if (clearance < margin)
            return {
              seconds,
              pass,
              planet: planet.kind,
              direction,
              clearance,
              variant,
              component,
            };
        }
      }
    }
  }
  return null;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const minimumPlanetClearanceAt = (
  seconds: number,
  variant: CraftVariant,
  planetsByPass: readonly (readonly PlanetSpec[])[] = PLANETS_BY_PASS,
) => {
  const pass = passIndexAt(seconds);
  const position = vector(flightPosition(seconds % PASS_DURATION));
  const attitude = new Euler(...flightAttitude(seconds));
  let minimum = Infinity;
  for (const proxy of proxiesAt(variant, seconds)) {
    const center = vector(proxy.center).applyEuler(attitude).add(position);
    for (const planet of bodiesForPass(pass, planetsByPass)) {
      minimum = Math.min(
        minimum,
        planetClearance(center, proxy.radius, planet),
      );
    }
  }
  return minimum;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const collisionsAt = (
  seconds: number,
  variant: CraftVariant,
  planetsByPass: readonly (readonly PlanetSpec[])[] = PLANETS_BY_PASS,
): Collision[] => {
  const pass = passIndexAt(seconds);
  const planets = bodiesForPass(pass, planetsByPass);
  const position = vector(flightPosition(seconds % PASS_DURATION));
  const attitude = new Euler(...flightAttitude(seconds));
  const collisions: Collision[] = [];
  for (const proxy of proxiesAt(variant, seconds)) {
    const center = vector(proxy.center).applyEuler(attitude).add(position);
    for (const planet of planets) {
      const clearance = planetClearance(center, proxy.radius, planet);
      if (clearance < SAFETY_MARGIN)
        collisions.push({
          variant,
          seconds,
          pass,
          planet: planet.kind,
          component: proxy.name,
          clearance,
        });
    }
  }
  return collisions;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const findFirstCollision = (
  planetsByPass: readonly (readonly PlanetSpec[])[] = PLANETS_BY_PASS,
  sampleHz = 120,
): Collision | null => {
  for (let frame = 0; frame <= FLIGHT_DURATION * sampleHz; frame++) {
    const seconds = Math.min(FLIGHT_DURATION - 1e-6, frame / sampleHz);
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      const collision = collisionsAt(seconds, variant, planetsByPass)[0];
      if (collision) return collision;
    }
  }
  return null;
};

export type CameraCollision = {
  variant: CraftVariant;
  seconds: number;
  pass: number;
  obstacle: string;
  clearance: number;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const cameraCollisionsAt = (
  cameraPoint: Point3,
  seconds: number,
  variant: CraftVariant,
  planetsByPass: readonly (readonly PlanetSpec[])[] = PLANETS_BY_PASS,
  atOwnLens = false,
): CameraCollision[] => {
  const pass = passIndexAt(seconds);
  const point = vector(cameraPoint);
  const position = vector(flightPosition(seconds % PASS_DURATION));
  const attitude = new Euler(...flightAttitude(seconds));
  const hits: CameraCollision[] = [];
  for (const proxy of proxiesAt(variant, seconds)) {
    if (atOwnLens && proxy.name === "studio camera") continue;
    const center = vector(proxy.center).applyEuler(attitude).add(position);
    const clearance = point.distanceTo(center) - proxy.radius;
    if (clearance < CAMERA_MARGIN)
      hits.push({ variant, seconds, pass, obstacle: proxy.name, clearance });
  }
  for (const planet of bodiesForPass(pass, planetsByPass)) {
    const surface = point.distanceTo(vector(planet.center)) - planet.radius;
    const ring = ringClearance(point, 0, planet);
    const clearance = Math.min(surface, ring);
    if (clearance < CAMERA_MARGIN)
      hits.push({ variant, seconds, pass, obstacle: planet.kind, clearance });
  }
  return hits;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const findFirstCameraCollision = (
  planetsByPass: readonly (readonly PlanetSpec[])[] = PLANETS_BY_PASS,
  sampleHz = 120,
): CameraCollision | null => {
  for (let frame = 0; frame <= FLIGHT_DURATION * sampleHz; frame++) {
    const seconds = Math.min(FLIGHT_DURATION - 1e-6, frame / sampleHz);
    const camera = defaultCameraPosition(seconds);
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      const collision = cameraCollisionsAt(
        camera,
        seconds,
        variant,
        planetsByPass,
        passIndexAt(seconds) === POV_PASS,
      )[0];
      if (collision) return collision;
    }
  }
  return null;
};

export const assertCameraClearanceAt = (
  camera: Point3,
  seconds: number,
  variant: CraftVariant,
  atOwnLens = false,
) => {
  const collision = cameraCollisionsAt(
    camera,
    seconds,
    variant,
    PLANETS_BY_PASS,
    atOwnLens,
  )[0];
  if (collision) {
    throw new Error(
      `Camera collision at ${seconds.toFixed(3)}s (pass ${collision.pass + 1}, ${variant} vs ${collision.obstacle}, clearance ${collision.clearance.toFixed(3)})`,
    );
  }
};

/** Called before the scene renders so an unsafe choreography cannot ship. */
export const assertFlightClearance = () => {
  const headRig = findFirstHeadRigCollision();
  if (headRig) {
    throw new Error(
      `Head clips fixed antenna or dish hardware at ${headRig.seconds.toFixed(3)}s (${headRig.variant}, clearance ${headRig.clearance.toFixed(3)})`,
    );
  }
  const course = findFirstCourseIntersection();
  if (course) {
    throw new Error(
      `Flight course intersects ${course.planet} ${course.direction} of the craft at ${course.seconds.toFixed(3)}s (pass ${course.pass + 1}, ${course.variant} ${course.component}, clearance ${course.clearance.toFixed(3)})`,
    );
  }
  const collision = findFirstCollision();
  if (collision) {
    throw new Error(
      `Planet collision at ${collision.seconds.toFixed(3)}s (pass ${collision.pass + 1}, ${collision.variant} ${collision.component} vs ${collision.planet}, clearance ${collision.clearance.toFixed(3)})`,
    );
  }
  const camera = findFirstCameraCollision();
  if (camera) {
    throw new Error(
      `Camera collision at ${camera.seconds.toFixed(3)}s (pass ${camera.pass + 1}, ${camera.variant} vs ${camera.obstacle}, clearance ${camera.clearance.toFixed(3)})`,
    );
  }
};
