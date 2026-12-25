import { useEffect, useMemo } from "react";
import { smoothstep } from "../easing";
import {
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
} from "three";
import { FROG_COLORS, fleeceTexture } from "./fleece";
import { plushFinGeometry, plushFinShape } from "./plushFinGeometry";
import { blinkAmount } from "./blink";
import { headRotationAt } from "./headMotion";
import {
  FROG_ANATOMY,
  type Point3,
  solveTwoBone,
  springOffset,
} from "./rigMath";

export type FrogPose = "rest" | "wave" | "reach" | "spread";
export type FrogTargets = Partial<{
  leftHand: Point3;
  rightHand: Point3;
  leftAnkle: Point3;
  rightAnkle: Point3;
}>;
export type PlushFrogRigProps = {
  pose?: FrogPose;
  timeSeconds?: number;
  targets?: FrogTargets;
  /** Optional local foot orientations for grounded locomotion; Voyager defaults stay intact. */
  footRotations?: Partial<
    Record<"left" | "right", readonly [number, number, number, number]>
  >;
  settling?: boolean;
  showRibbon?: boolean;
  scale?: number;
};

const mix = (a: Point3, b: Point3, weight: number): Point3 => [
  a[0] + (b[0] - a[0]) * weight,
  a[1] + (b[1] - a[1]) * weight,
  a[2] + (b[2] - a[2]) * weight,
];
/** Joint positions in frog-local units. Hand and ankle targets may be edited
 * per shot; the solver preserves upper/lower limb lengths. */
const computeFrogJoints = (
  pose: FrogPose,
  timeSeconds: number,
  targets: FrogTargets = {},
) => {
  const t = Math.max(0, timeSeconds);
  const wave = pose === "wave" ? smoothstep(0.65, 1.6, t) : 0;
  const spread = pose === "spread";
  const waveInertia =
    pose === "wave" && t > 0.65
      ? springOffset(t - 0.65, 0.13, 30, 0.65, 0.3)
      : 0;
  const reach = pose === "reach" ? smoothstep(0.25, 1.1, t) : 0;
  const handLeft =
    targets.leftHand ??
    (spread
      ? ([-2.12, 0.85, 0.2] as Point3)
      : mix(
          mix([-1.13, 0.05, 0.72], [-0.52, 0.93, 1.04], reach),
          [-1.25, 2.03 + 0.15 * Math.sin(t * 5) + waveInertia, 0.53],
          wave,
        ));
  const handRight =
    targets.rightHand ??
    (spread
      ? ([2.12, 0.85, 0.2] as Point3)
      : mix([1.13, 0.05, 0.72], [0.52, 0.93, 1.04], reach));
  const leftShoulder: Point3 = [-FROG_ANATOMY.shoulderX, 1.28, 0.02];
  const rightShoulder: Point3 = [FROG_ANATOMY.shoulderX, 1.28, 0.02];
  const leftHip: Point3 = [-FROG_ANATOMY.hipX, -0.63, 0.01];
  const rightHip: Point3 = [FROG_ANATOMY.hipX, -0.63, 0.01];
  const leftAnkle =
    targets.leftAnkle ??
    (spread
      ? ([-1.4, -1.95, 0.25] as Point3)
      : ([-0.93, -1.97, 0.35] as Point3));
  const rightAnkle =
    targets.rightAnkle ??
    (spread ? ([1.4, -1.95, 0.25] as Point3) : ([0.93, -1.97, 0.35] as Point3));
  return {
    leftArm: {
      root: leftShoulder,
      ...solveTwoBone(
        leftShoulder,
        handLeft,
        FROG_ANATOMY.arm.upper,
        FROG_ANATOMY.arm.forearm,
        [-1.48, 0.68, 0.19],
      ),
    },
    rightArm: {
      root: rightShoulder,
      ...solveTwoBone(
        rightShoulder,
        handRight,
        FROG_ANATOMY.arm.upper,
        FROG_ANATOMY.arm.forearm,
        [1.48, 0.68, 0.19],
      ),
    },
    leftLeg: {
      root: leftHip,
      ...solveTwoBone(
        leftHip,
        leftAnkle,
        FROG_ANATOMY.leg.thigh,
        FROG_ANATOMY.leg.shin,
        [-1.46, -1.08, 0.07],
      ),
    },
    rightLeg: {
      root: rightHip,
      ...solveTwoBone(
        rightHip,
        rightAnkle,
        FROG_ANATOMY.leg.thigh,
        FROG_ANATOMY.leg.shin,
        [1.46, -1.08, 0.07],
      ),
    },
  };
};

const FurTufts = ({
  color,
  seed,
  count,
  pear = false,
  half,
}: {
  color: string;
  seed: number;
  count: number;
  pear?: boolean;
  half?: "front" | "back";
}) => {
  const tufts = useMemo(() => {
    const geometry = new ConeGeometry(0.0022, 0.03, 3);
    geometry.translate(0, 0.013, 0);
    const material = new MeshStandardMaterial({
      color: new Color(color).multiplyScalar(1.01),
      roughness: 1,
      side: DoubleSide,
    });
    const mesh = new InstancedMesh(geometry, material, count);
    const up = new Vector3(0, 1, 0);
    const transform = new Matrix4();
    const rotation = new Quaternion();
    const position = new Vector3();
    const scale = new Vector3();
    const tint = new Color();
    let state = seed >>> 0;
    const random = () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const y = random() * 2 - 1;
      const a = half
        ? 0.02 + random() * (Math.PI - 0.04) + (half === "back" ? Math.PI : 0)
        : random() * Math.PI * 2;
      const radius = Math.sqrt(1 - y * y);
      position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
      if (pear) {
        position.x *= 1 - 0.19 * y;
        position.z *= 1 - 0.1 * y;
      }
      const normal = position.clone().normalize();
      position.addScaledVector(normal, 0.004);
      const direction = normal
        .clone()
        .multiplyScalar(0.35)
        .add(
          new Vector3(
            (random() - 0.5) * 0.55,
            -0.65 - random() * 0.2,
            (random() - 0.5) * 0.55,
          ),
        )
        .normalize();
      rotation.setFromUnitVectors(up, direction);
      const length = 0.6 + random() * 1.05;
      scale.set(1, length, 1);
      transform.compose(position, rotation, scale);
      mesh.setMatrixAt(i, transform);
      tint.setScalar(0.96 + random() * 0.12);
      mesh.setColorAt(i, tint);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [color, seed, count, pear, half]);
  useEffect(
    () => () => {
      tufts.geometry.dispose();
      (tufts.material as MeshStandardMaterial).dispose();
    },
    [tufts],
  );
  return <primitive object={tufts} />;
};

const Fleece = ({
  color,
  seed,
  position,
  scale,
  rotation,
  fur = false,
  softShape = false,
  half,
}: {
  color: string;
  seed: number;
  position: Point3;
  scale: Point3;
  rotation?: Point3;
  fur?: boolean;
  softShape?: boolean;
  half?: "front" | "back";
}) => {
  const texture = useMemo(() => fleeceTexture(color, seed), [color, seed]);
  const geometry = useMemo(() => {
    const shape = new SphereGeometry(
      1,
      64,
      48,
      half === "back" ? Math.PI : 0,
      half ? Math.PI : Math.PI * 2,
    );
    if (softShape) {
      const points = shape.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i);
        const y = points.getY(i);
        const z = points.getZ(i);
        const wobble =
          1 +
          0.025 * Math.sin(6.5 * x + 3 * y) +
          0.018 * Math.sin(11 * y - 4 * z);
        points.setXYZ(
          i,
          x * wobble,
          y * (1 + 0.015 * Math.sin(5 * x)),
          z * wobble,
        );
      }
      points.needsUpdate = true;
      shape.computeVertexNormals();
    }
    return shape;
  }, [softShape, half]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={position} scale={scale} rotation={rotation}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={texture}
          bumpMap={texture}
          bumpScale={0.009}
          roughness={1}
        />
      </mesh>
      {fur ? (
        <FurTufts color={color} seed={seed + 300} count={3500} half={half} />
      ) : null}
    </group>
  );
};

const Torso = () => {
  const geometry = useMemo(() => {
    const shape = new SphereGeometry(1, 64, 48);
    const position = shape.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      position.setX(i, position.getX(i) * (1 - 0.19 * y));
      position.setZ(i, position.getZ(i) * (1 - 0.1 * y));
    }
    position.needsUpdate = true;
    shape.computeVertexNormals();
    return shape;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const texture = useMemo(() => fleeceTexture(FROG_COLORS.olive, 17), []);
  return (
    <group position={[0, 0.19, -0.1]} scale={[1.11, 1.29, 0.73]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={texture}
          bumpMap={texture}
          bumpScale={0.009}
          roughness={1}
        />
      </mesh>
      <FurTufts color={FROG_COLORS.olive} seed={813} count={4500} pear />
    </group>
  );
};

const CurvedLimb = ({
  root,
  joint,
  end,
  radius,
  seed,
}: {
  root: Point3;
  joint: Point3;
  end: Point3;
  radius: number;
  seed: number;
}) => {
  const curve = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(...root),
        new Vector3(...joint),
        new Vector3(...end),
      ]),
    [root, joint, end],
  );
  const geometry = useMemo(() => {
    const segments = 42;
    const sides = 16;
    const tube = new TubeGeometry(curve, segments, radius, sides, false);
    const positions = tube.attributes.position;
    const point = new Vector3();
    for (let ring = 0; ring <= segments; ring++) {
      const t = ring / segments;
      const center = curve.getPointAt(t);
      const taper = 1 - 0.63 * smoothstep(0.48, 1, t);
      for (let side = 0; side <= sides; side++) {
        const index = ring * (sides + 1) + side;
        point.fromBufferAttribute(positions, index);
        point.sub(center).multiplyScalar(taper).add(center);
        positions.setXYZ(index, point.x, point.y, point.z);
      }
    }
    positions.needsUpdate = true;
    tube.computeVertexNormals();
    return tube;
  }, [curve, radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const texture = useMemo(() => fleeceTexture(FROG_COLORS.olive, seed), [seed]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        map={texture}
        bumpMap={texture}
        bumpScale={0.009}
        roughness={1}
      />
    </mesh>
  );
};

/** One padded fabric piece, with three shallow scallops cut into its outline.
 * The digits share the same surface rather than sitting on a separate palm. */
const FanFin = ({ sole = false }: { sole?: boolean }) => {
  const outline = useMemo(plushFinShape, []);
  const geometry = useMemo(() => plushFinGeometry(outline), [outline]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const olive = useMemo(
    () => fleeceTexture(FROG_COLORS.olive, sole ? 41 : 17),
    [sole],
  );
  const cream = useMemo(() => fleeceTexture(FROG_COLORS.cream, 29), []);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={olive}
          bumpMap={olive}
          bumpScale={0.009}
          roughness={1}
        />
      </mesh>
      {sole ? (
        <mesh position={[0, -0.025, -0.212]} scale={[0.7, 0.78, 1]}>
          <shapeGeometry args={[outline, 14]} />
          <meshStandardMaterial
            map={cream}
            bumpMap={cream}
            bumpScale={0.006}
            side={DoubleSide}
            roughness={1}
          />
        </mesh>
      ) : null}
    </group>
  );
};

const Hand = ({
  position,
  elbow,
  orientation,
}: {
  position: Point3;
  elbow: Point3;
  orientation?: readonly [number, number, number, number];
}) => {
  // The fin grows along local -Y. Point that axis down the forearm so the
  // three joined tips continue the arm instead of cupping toward the torso.
  const forearm = new Vector3(
    position[0] - elbow[0],
    position[1] - elbow[1],
    position[2] - elbow[2],
  ).normalize();
  const rotation = new Quaternion().setFromUnitVectors(
    new Vector3(0, -1, 0),
    forearm,
  );
  return (
    <group
      position={position}
      quaternion={orientation ? new Quaternion(...orientation) : rotation}
    >
      <FanFin />
    </group>
  );
};

const Foot = ({
  position,
  side,
  rotation,
}: {
  position: Point3;
  side: -1 | 1;
  rotation?: readonly [number, number, number, number];
}) => (
  <group
    position={position}
    rotation={rotation ? undefined : [-1.9, side * 0.15, side * 0.06]}
    quaternion={rotation}
    scale={[0.86, 1.55, 1.12]}
  >
    <group position={[0, -0.3, 0]}>
      <FanFin sole />
    </group>
  </group>
);

const HeadSurface = () => {
  const geometry = useMemo(() => new SphereGeometry(1, 128, 96), []);
  const texture = useMemo(() => fleeceTexture("#ffffff", 17), []);
  const material = useMemo(() => {
    const green = new Color(FROG_COLORS.olive);
    const beige = new Color(FROG_COLORS.cream);
    const red = new Color(FROG_COLORS.mouth);
    const glsl = (color: Color) =>
      `vec3(${color.r.toFixed(7)}, ${color.g.toFixed(7)}, ${color.b.toFixed(7)})`;
    const headMaterial = new MeshStandardMaterial({
      map: texture,
      bumpMap: texture,
      bumpScale: 0.009,
      roughness: 1,
    });
    headMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vFrogHead;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvFrogHead = position;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vFrogHead;",
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float mouthX = abs(vFrogHead.x);
          float mouthY = -0.04 - 0.47 * (1.0 - exp(-3.2 * mouthX)) + 0.26 * pow(mouthX, 6.0)
            + 0.075 * smoothstep(0.08, 0.72, mouthX);
          float front = step(0.0, vFrogHead.z);
          float chin = front * step(vFrogHead.y, mouthY);
          diffuseColor.rgb *= mix(${glsl(green)}, ${glsl(beige)}, chin);
          float seam = front * (1.0 - smoothstep(0.006, 0.014, abs(vFrogHead.y - mouthY)));
          diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(red)}, seam);
        `,
        );
    };
    headMaterial.customProgramCacheKey = () => "frog-head-curved-smile-v3";
    return headMaterial;
  }, [texture]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      position={[0, 0.38, 0.28]}
      scale={[1.32, 0.9, 0.98]}
      geometry={geometry}
      material={material}
      castShadow
      receiveShadow
    />
  );
};

const EyeSurface = ({ blink }: { blink: number }) => {
  const geometry = useMemo(() => new SphereGeometry(1, 96, 64), []);
  const texture = useMemo(() => fleeceTexture("#ffffff", 29), []);
  const material = useMemo(() => {
    const irisColor = new Color(FROG_COLORS.iris);
    const pupilColor = new Color(FROG_COLORS.pupil);
    const glsl = (color: Color) =>
      `vec3(${color.r.toFixed(7)}, ${color.g.toFixed(7)}, ${color.b.toFixed(7)})`;
    const eyeMaterial = new MeshStandardMaterial({
      map: texture,
      bumpMap: texture,
      bumpScale: 0.003,
      roughness: 0.24,
    });
    eyeMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vFrogEye;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvFrogEye = position;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vFrogEye;",
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float eyeFront = step(0.0, vFrogEye.z);
          diffuseColor.rgb = ${glsl(irisColor)};
          float pupil = eyeFront * (1.0 - smoothstep(0.97, 1.02, length(vec2((vFrogEye.x - 0.04) / 0.58, (vFrogEye.y + 0.04) / 0.65))));
          diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(pupilColor)}, pupil);
          float glint = pupil * (1.0 - smoothstep(0.30, 0.75, length(vec2((vFrogEye.x + 0.13) / 0.13, (vFrogEye.y - 0.20) / 0.13))));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), glint * 0.9);
        `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.12, pupil);
        `,
        );
    };
    eyeMaterial.customProgramCacheKey = () => "frog-eye-iris-to-socket-v3";
    return eyeMaterial;
  }, [texture]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      scale={[0.35, 0.32 * (1 - 0.96 * blink), 0.28 * (1 - 0.75 * blink)]}
      castShadow
      receiveShadow
    />
  );
};

const Head = ({ timeSeconds }: { timeSeconds: number }) => {
  const blink = blinkAmount(timeSeconds);
  const eyelidCrease = useMemo(
    () =>
      new QuadraticBezierCurve3(
        new Vector3(-0.25, 0.03, 0.1),
        new Vector3(0, -0.02, 0.15),
        new Vector3(0.25, 0.03, 0.1),
      ),
    [],
  );
  return (
    <group position={[0, 1.48, 0.02]} rotation={headRotationAt(timeSeconds)}>
      <HeadSurface />
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 0.84, 1.05, 0.51]}>
          <Fleece
            color={FROG_COLORS.olive}
            seed={29}
            position={[0, 0.07, -0.08]}
            scale={[0.47, 0.44, 0.35]}
          />
          <group
            position={[side * 0.025, 0.01, 0.16]}
            rotation={[0, side * 0.27, 0]}
          >
            <EyeSurface blink={blink} />
            <mesh>
              <tubeGeometry args={[eyelidCrease, 24, 0.012, 8, false]} />
              <meshStandardMaterial
                color="#31491e"
                transparent
                opacity={blink}
                depthWrite={false}
                roughness={1}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

const RibbonStrip = ({
  points,
  width,
  color,
  opacity,
}: {
  points: Point3[];
  width: number;
  color: string;
  opacity: number;
}) => {
  const geometry = useMemo(() => {
    const shape = new BufferGeometry();
    const vertices: number[] = [];
    const indices: number[] = [];
    const sampled = new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
    ).getPoints((points.length - 1) * 6);
    sampled.forEach(({ x, y, z }, i) => {
      const prev = sampled[Math.max(0, i - 1)];
      const next = sampled[Math.min(sampled.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const length = Math.hypot(dx, dy) || 1;
      const nx = ((-dy / length) * width) / 2;
      const ny = ((dx / length) * width) / 2;
      vertices.push(x + nx, y + ny, z, x - nx, y - ny, z);
      if (i < sampled.length - 1) {
        const k = i * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    });
    shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    return shape;
  }, [points, width]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        side={DoubleSide}
        transparent
        opacity={opacity}
        roughness={0.85}
        depthWrite={false}
      />
    </mesh>
  );
};

/** Closed fabric sleeve around the entire neck, including the unseen rear. */
const CollarBand = () => {
  const geometry = useMemo(() => {
    const band = new BufferGeometry();
    const vertices: number[] = [];
    const indices: number[] = [];
    const segments = 72;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      const neckY = 1.27 - 0.34 * smoothstep(0, 1, z) + 0.01 * Math.max(0, -z);
      const lowerY = neckY - 0.035;
      const upperY = neckY + 0.035;
      // Follow the narrow neck/upper torso, including at the sides. Widening
      // toward the head would leave a loose strip draped over each shoulder.
      for (const y of [lowerY, upperY]) {
        const torsoY = (y - 0.19) / 1.29;
        const torsoCross = Math.sqrt(Math.max(0, 1 - torsoY ** 2));
        const torsoX = 1.11 * torsoCross * (1 - 0.19 * torsoY);
        const torsoZ = 0.73 * torsoCross * (1 - 0.1 * torsoY);
        vertices.push(x * torsoX * 1.025, y, -0.1 + z * torsoZ * 1.025);
      }
      if (i < segments) {
        const k = i * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    band.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    band.setIndex(indices);
    band.computeVertexNormals();
    return band;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#fffaf0"
        side={DoubleSide}
        transparent
        opacity={0.82}
        roughness={1}
        depthWrite={false}
      />
    </mesh>
  );
};

const Ribbon = () => {
  const redLoopLeft = useMemo<Point3[]>(
    () => [
      [0.76, 0.21, 0.13],
      [0.64, 0.39, 0.15],
      [0.43, 0.45, 0.11],
      [0.37, 0.35, 0.1],
      [0.51, 0.19, 0.14],
      [0.76, 0.21, 0.13],
    ],
    [],
  );
  const redLoopRight = useMemo<Point3[]>(
    () => [
      [0.76, 0.21, 0.13],
      [0.93, 0.37, 0.13],
      [1.13, 0.43, 0.04],
      [1.21, 0.31, 0.0],
      [1.08, 0.16, 0.08],
      [0.76, 0.21, 0.13],
    ],
    [],
  );
  const redTail = useMemo<Point3[]>(
    () => [
      [0.76, 0.19, 0.14],
      [0.79, -0.08, 0.16],
      [0.72, -0.42, 0.18],
      [0.81, -0.68, 0.12],
    ],
    [],
  );
  const creamTail = useMemo<Point3[]>(
    () => [
      [0.78, 0.17, 0.12],
      [0.98, -0.12, 0.1],
      [0.88, -0.39, 0.11],
      [1.02, -0.65, 0.06],
    ],
    [],
  );
  return (
    <group>
      <CollarBand />
      <group position={[-0.08, 0.86, 0.37]} scale={[0.86, 0.86, 1]}>
        <RibbonStrip
          points={redLoopLeft}
          width={0.095}
          color="#d9293d"
          opacity={0.7}
        />
        <RibbonStrip
          points={redLoopRight}
          width={0.1}
          color="#d9293d"
          opacity={0.7}
        />
        <RibbonStrip
          points={redTail}
          width={0.11}
          color="#d9293d"
          opacity={0.65}
        />
        <RibbonStrip
          points={creamTail}
          width={0.2}
          color="#fff4e8"
          opacity={0.43}
        />
      </group>
    </group>
  );
};

/** Shared limb-only facet for first-person shots; no head/torso meshes are mounted. */
export const PlushFrogArms = ({
  arms,
  handRotations,
}: {
  arms: Record<"left" | "right", { root: Point3; joint: Point3; end: Point3 }>;
  handRotations?: Partial<
    Record<"left" | "right", readonly [number, number, number, number]>
  >;
}) => (
  <>
    {([-1, 1] as const).map((side) => {
      const key = side === -1 ? "left" : "right";
      const arm = arms[key];
      return (
        <group key={`arm-${side}`}>
          <Fleece
            color={FROG_COLORS.olive}
            seed={17}
            position={arm.root}
            scale={[0.32, 0.35, 0.3]}
            softShape
          />
          <CurvedLimb
            root={arm.root}
            joint={arm.joint}
            end={arm.end}
            radius={0.255}
            seed={17}
          />
          <Hand
            position={arm.end}
            elbow={arm.joint}
            orientation={handRotations?.[key]}
          />
        </group>
      );
    })}
  </>
);

export const PlushFrogRig = ({
  pose = "rest",
  timeSeconds = 0,
  targets,
  footRotations,
  settling = true,
  showRibbon = true,
  scale = 1,
}: PlushFrogRigProps) => {
  const joints = computeFrogJoints(pose, timeSeconds, targets);
  const squash = settling
    ? springOffset(Math.max(0, timeSeconds), 0.025, 210, 1.7, 0.42)
    : 0;
  return (
    <group scale={scale} position={[0, -squash, 0]}>
      <Torso />
      {([-1, 1] as const).map((side) => {
        const leg = side === -1 ? joints.leftLeg : joints.rightLeg;
        return (
          <group key={`leg-${side}`}>
            <Fleece
              color={FROG_COLORS.olive}
              seed={41}
              position={[side * 0.79, -0.93, 0.01]}
              scale={[0.55, 0.64, 0.48]}
              softShape
              fur
            />
            <CurvedLimb
              root={leg.root}
              joint={leg.joint}
              end={leg.end}
              radius={0.29}
              seed={41}
            />
            <Fleece
              color={FROG_COLORS.olive}
              seed={41}
              position={[leg.end[0], leg.end[1] + 0.06, leg.end[2] + 0.03]}
              scale={[0.27, footRotations ? 0.28 : 0.32, 0.28]}
              softShape
            />
            <Foot
              position={leg.end}
              side={side}
              rotation={footRotations?.[side === -1 ? "left" : "right"]}
            />
          </group>
        );
      })}
      <PlushFrogArms arms={{ left: joints.leftArm, right: joints.rightArm }} />
      <Head timeSeconds={timeSeconds} />
      {showRibbon ? <Ribbon /> : null}
    </group>
  );
};
