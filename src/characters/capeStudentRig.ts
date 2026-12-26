import {
  Bone,
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  TorusGeometry,
  Uint16BufferAttribute,
  Vector3,
  Quaternion,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createCapeStudentHair } from "./capeStudentHair.ts";
import { solveTwoBone, type Point3 } from "../frog/rigMath.ts";

export type CapeStudentHands = Partial<
  Record<
    "left" | "right",
    {
      center: Point3;
      rotation: readonly [number, number, number, number];
      bendHint: Point3;
      elbow?: Point3;
    }
  >
>;
export type CapeStudentDance = {
  hipOffset: Point3;
  hipRoll: number;
  headNod: number;
  headTilt: number;
};
export type CapeStudentFeet = Record<
  "left" | "right",
  { ankle: Point3; yaw: number }
>;

export const CAPE_STUDENT = {
  seatHeight: 0.452,
  hipHeight: 0.55,
  thighRadius: 0.048,
  upperArm: 0.2,
  forearm: 0.19,
  palmRadius: 0.025,
  forearmContactRadius: 0.04,
  desktop: 0.764,
  capeDrop: 0.44,
  breathSeconds: 4.2,
  colors: {
    cape: "#ed8434",
    lining: "#9b3c30",
    trim: "#f6bd55",
    robe: "#793047",
    white: "#eee5d8",
    head: "#252c3c",
    glove: "#343943",
  },
} as const;
type Skin = Array<[string, number]>;
type Point = [number, number, number];
type Deform = (p: Vector3, index: number) => Vector3;
/** Local +Z is the face; head-attached bob and articulated plaits. Metre scale. */
export const createCapeStudentRig = () => {
  const bones: Record<string, Bone> = {},
    order: Bone[] = [];
  const bone = (name: string, parent: string | null, position: Point) => {
    const b = new Bone();
    b.name = name;
    b.position.set(...position);
    bones[name] = b;
    order.push(b);
    if (parent) bones[parent].add(b);
    return b;
  };
  bone("pelvis", null, [0, CAPE_STUDENT.hipHeight, 0]);
  bone("spine", "pelvis", [0, 0.14, 0]);
  bone("chest", "spine", [0, 0.19, 0]);
  bone("neck", "chest", [0, 0.1, 0]);
  bone("head", "neck", [0, 0.12, 0]);
  bone("hairAnchor", "head", [0, 0.16, -0.01]);
  for (const [side, s] of [
    ["left", -1],
    ["right", 1],
  ] as const) {
    bone(`${side}UpperArm`, "chest", [s * 0.17, -0.015, 0]);
    bone(`${side}Forearm`, `${side}UpperArm`, [0, -CAPE_STUDENT.upperArm, 0]);
    bone(`${side}Hand`, `${side}Forearm`, [0, -CAPE_STUDENT.forearm, 0]);
    bone(`${side}Thigh`, "pelvis", [s * 0.085, 0, 0]);
    bone(`${side}Calf`, `${side}Thigh`, [0, -0.25, 0]);
    bone(`${side}Foot`, `${side}Calf`, [0, -0.23, 0]);
  }
  const parts: BufferGeometry[] = [],
    materials: MeshStandardMaterial[] = [];
  const palette = new Map<string, MeshStandardMaterial>();
  const material = (color: string) => {
    if (!palette.has(color))
      palette.set(
        color,
        new MeshStandardMaterial({ color, roughness: 0.88, side: DoubleSide }),
      );
    return palette.get(color)!;
  };
  const add = (
    g: BufferGeometry,
    color: string,
    weights: (p: Vector3) => Skin,
    seated?: Deform,
    breathing?: Deform,
    carrying?: Deform,
    dancing?: Deform,
  ) => {
    const p = g.getAttribute("position"),
      indices: number[] = [],
      skin: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const w = weights(new Vector3().fromBufferAttribute(p, i));
      const sum = w.reduce((a, v) => a + v[1], 0);
      for (let k = 0; k < 4; k++) {
        indices.push(w[k] ? order.indexOf(bones[w[k][0]]) : 0);
        skin.push(w[k] ? w[k][1] / sum : 0);
      }
    }
    g.setAttribute("skinIndex", new Uint16BufferAttribute(indices, 4));
    g.setAttribute("skinWeight", new Float32BufferAttribute(skin, 4));
    g.morphAttributes.position = [];
    g.morphAttributes.normal = [];
    for (const deform of [seated, breathing, carrying, dancing]) {
      const target = g.clone(),
        values: number[] = [];
      for (let i = 0; i < p.count; i++) {
        const v = new Vector3().fromBufferAttribute(p, i);
        if (deform) deform(v, i);
        values.push(v.x, v.y, v.z);
      }
      target.setAttribute("position", new Float32BufferAttribute(values, 3));
      target.computeVertexNormals();
      const n = g.getAttribute("normal"),
        tn = target.getAttribute("normal");
      g.morphAttributes.position.push(
        new Float32BufferAttribute(
          values.map((v, i) => v - p.array[i]),
          3,
        ),
      );
      g.morphAttributes.normal.push(
        new Float32BufferAttribute(
          Array.from(tn.array, (v, i) => v - n.array[i]),
          3,
        ),
      );
      target.dispose();
    }
    g.morphTargetsRelative = true;
    parts.push(g);
    materials.push(material(color));
  };
  const rigid = (name: string) => () => [[name, 1]] as Skin;
  const clothSkin = (p: Vector3): Skin => {
    const chest = Math.max(0, Math.min(1, (p.y - 0.58) / 0.32));
    return [
      ["pelvis", 1 - chest],
      ["chest", chest],
    ];
  };
  const sphere = (scale: Point, at: Point) =>
    new SphereGeometry(1, 24, 16).scale(...scale).translate(...at);
  const c = CAPE_STUDENT.colors;
  add(
    sphere([0.145, 0.215, 0.095], [0, 0.735, 0]),
    c.robe,
    clothSkin,
    undefined,
    (p) => {
      const bulge = Math.max(0, 1 - Math.abs(p.y - 0.735) / 0.215);
      p.x *= 1 + 0.025 * bulge;
      p.z *= 1 + 0.05 * bulge;
      return p;
    },
  );
  add(sphere([0.13, 0.16, 0.12], [0, 1.1, 0.006]), c.head, rigid("head"));
  const collar = new TorusGeometry(0.094, 0.026, 10, 40)
    .rotateX(Math.PI / 2)
    .translate(0, 0.965, 0);
  add(collar, c.white, rigid("neck"));
  add(sphere([0.085, 0.06, 0.026], [0, 0.918, 0.09]), c.white, rigid("chest"));
  for (const [side, s] of [
    ["left", -1],
    ["right", 1],
  ] as const) {
    const x = s * 0.17;
    add(
      new CapsuleGeometry(0.047, 0.13, 5, 16).translate(x, 0.765, 0),
      c.robe,
      rigid(`${side}UpperArm`),
    );
    // Continuous rounded sleeve joint; its 38mm radius also clears the seated desktop.
    add(
      sphere([0.038, 0.038, 0.038], [x, 0.665, 0]),
      c.robe,
      rigid(`${side}Forearm`),
    );
    add(
      new CapsuleGeometry(0.038, 0.13, 5, 16).translate(x, 0.57, 0),
      c.robe,
      rigid(`${side}Forearm`),
    );
    add(
      sphere([0.042, 0.058, CAPE_STUDENT.palmRadius], [x, 0.44, 0]),
      c.glove,
      rigid(`${side}Hand`),
    );
    add(
      new CylinderGeometry(0.04, 0.04, 0.02, 16).translate(x, 0.492, 0),
      c.trim,
      rigid(`${side}Forearm`),
    );
    add(
      new CapsuleGeometry(CAPE_STUDENT.thighRadius, 0.154, 5, 16).translate(
        s * 0.085,
        0.425,
        0,
      ),
      c.white,
      rigid(`${side}Thigh`),
    );
    add(
      new CapsuleGeometry(0.039, 0.152, 5, 16).translate(s * 0.085, 0.185, 0),
      c.white,
      rigid(`${side}Calf`),
    );
    add(
      sphere([0.054, 0.04, 0.091], [s * 0.085, 0.04, 0.035]),
      c.glove,
      rigid(`${side}Foot`),
    );
  }
  // A slit, pleated robe. Its lap morph folds forward above the seated thighs,
  // retaining clearance from both the desk shelf and the chair back.
  const grid = (
    columns: number,
    rows: number,
    point: (u: number, v: number) => Point,
  ) => {
    const p: number[] = [],
      uv: number[] = [],
      index: number[] = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        p.push(...point(i / columns, j / rows));
        uv.push(i / columns, j / rows);
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < columns; i++) {
        const a = j * (columns + 1) + i,
          b = a + columns + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  const robe = (u: number, v: number): Point => {
    const a = u * Math.PI * 2,
      scallop = 0.008 * Math.cos(a * 8) * v ** 3,
      // Small lower-skirt ease keeps the bent knee capsules inside the fabric.
      // The seated lap morph still uses its existing fitted target geometry.
      ease = 0.006 * v ** 2;
    return [
      Math.sin(a) * (0.145 + v * 0.075 + ease),
      0.6 - 0.3 * v + scallop,
      Math.cos(a) * (0.1 + v * 0.07 + ease),
    ];
  };
  const foldRobe: Deform = (p, i) => {
    const uv = robeGeometry.getAttribute("uv"),
      u = uv.getX(i),
      v = uv.getY(i),
      a = u * Math.PI * 2;
    p.set(
      Math.sin(a) * (0.145 + v * 0.07),
      0.605 - 0.003 * v,
      Math.cos(a) * (0.1 + v * 0.11) + 0.07 * v,
    );
    return p;
  };
  const robeGeometry = grid(48, 10, robe);
  // Forward ease for the crouched dance only. The skirt and inset underskirt
  // share this profile; seated/default standing geometry stays unchanged.
  const kneeEase =
    (g: BufferGeometry, hem = false): Deform =>
    (p, i) => {
      const uv = g.getAttribute("uv"),
        v = hem ? 0.92 + uv.getY(i) * 0.08 : uv.getY(i),
        front = Math.max(0, Math.cos(uv.getX(i) * Math.PI * 2));
      p.z += 0.14 * v ** 2 * front;
      p.x += 0.035 * v ** 2 * Math.sin(uv.getX(i) * Math.PI * 2);
      return p;
    };
  add(
    robeGeometry,
    c.robe,
    rigid("pelvis"),
    foldRobe,
    undefined,
    undefined,
    kneeEase(robeGeometry),
  );
  const hemGeometry = grid(48, 2, (u, v) => {
    const p = robe(u, 0.92 + v * 0.08);
    p[0] *= 0.97;
    p[2] *= 0.97;
    // Tuck the underskirt into the robe instead of leaving a floating white band.
    p[1] -= 0.012;
    return p;
  });
  add(
    hemGeometry,
    c.white,
    rigid("pelvis"),
    (p, i) => {
      const uv = hemGeometry.getAttribute("uv"),
        a = uv.getX(i) * Math.PI * 2,
        v = 0.92 + uv.getY(i) * 0.08;
      p.set(
        Math.sin(a) * (0.145 + v * 0.07),
        0.604 - 0.003 * v,
        Math.cos(a) * (0.1 + v * 0.11) + 0.09 * v,
      );
      return p;
    },
    undefined,
    undefined,
    kneeEase(hemGeometry, true),
  );
  const capePoint = (
    u: number,
    v: number,
    seated: boolean,
    lift = 0,
  ): Point => {
    const a = 0.44 + u * (Math.PI * 2 - 0.88),
      ripple = 0.006 * Math.sin(a * 12) * v ** 3;
    const r = 0.1 + v * 0.14 + ripple;
    const back = seated && Math.cos(a) < 0 ? 1 - 0.46 * v : 1;
    return [
      Math.sin(a) * (0.11 + v * 0.2 + ripple + lift),
      0.965 - v * CAPE_STUDENT.capeDrop,
      Math.cos(a) * (r + lift) * back,
    ];
  };
  const breatheCape: Deform = (p) => {
    const height = Math.max(
      0,
      Math.min(
        1,
        (p.y - (0.965 - CAPE_STUDENT.capeDrop)) / CAPE_STUDENT.capeDrop,
      ),
    );
    const profile = 0.85 * Math.sin(Math.PI * height) + 0.15 * height;
    p.x *= 1 + 0.022 * profile;
    p.z *= 1 + 0.04 * profile;
    p.y += 0.003 * profile;
    return p;
  };
  // The split front panel folds behind a carried object instead of passing through it.
  const tuckCape: Deform = (p) => {
    const w =
      Math.max(0, Math.min(1, (0.94 - p.y) / 0.1)) *
      Math.max(0, Math.min(1, (p.y - 0.5) / 0.08));
    if (p.z > 0.105) p.z += (0.105 - p.z) * w;
    return p;
  };
  const cape = (start: number, end: number, lift: number, color: string) => {
    const g = grid(64, 12, (u, v) =>
      capePoint(u, start + v * (end - start), false, lift),
    );
    add(
      g,
      color,
      clothSkin,
      (p, i) => {
        const uv = g.getAttribute("uv");
        return p.set(
          ...capePoint(
            uv.getX(i),
            start + uv.getY(i) * (end - start),
            true,
            lift,
          ),
        );
      },
      breatheCape,
      tuckCape,
    );
  };
  cape(0, 1, 0, c.cape);
  cape(0.91, 1, 0.0015, c.trim);
  // Narrow orange edging at the split and five pale diamonds down the back.
  for (const edge of [0, 1]) {
    const anchor = capePoint(edge, 0.97, false),
      target = capePoint(edge, 0.97, true);
    const tassel = new ConeGeometry(0.018, 0.055, 12).translate(
      anchor[0],
      anchor[1] - 0.027,
      anchor[2],
    );
    add(
      tassel,
      c.trim,
      clothSkin,
      (p) => p.add(new Vector3(...target).sub(new Vector3(...anchor))),
      breatheCape,
      tuckCape,
    );
  }
  for (let j = 0; j < 5; j++) {
    const v = 0.16 + j * 0.145;
    const uv = [
      [0.5, v - 0.035],
      [0.52, v],
      [0.5, v + 0.035],
      [0.48, v],
    ];
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute(
        uv.flatMap(([u, w]) => capePoint(u, w, false, 0.0025)),
        3,
      ),
    );
    g.setAttribute("uv", new Float32BufferAttribute(uv.flat(), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    add(
      g,
      c.white,
      clothSkin,
      (p, i) => p.set(...capePoint(uv[i][0], uv[i][1], true, 0.0025)),
      breatheCape,
      tuckCape,
    );
  }
  const geometry = mergeGeometries(parts, true)!;
  parts.forEach((g) => g.dispose());
  const mesh = new SkinnedMesh(geometry, materials);
  mesh.name = "Cape student — shared skinned rig with white twin braids";
  mesh.add(bones.pelvis);
  mesh.updateMatrixWorld(true);
  const skeleton = new Skeleton(order);
  mesh.bind(skeleton);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const rest = order.map((b) => b.position.clone());
  const hair = createCapeStudentHair(bones.hairAnchor);
  return {
    mesh,
    skeleton,
    bones,
    rest,
    hair,
    dispose: () => {
      geometry.dispose();
      palette.forEach((m) => m.dispose());
      skeleton.dispose();
      hair.dispose();
    },
  };
};
export type CapeStudentRig = ReturnType<typeof createCapeStudentRig>;

/** Pose is fully overwritten per frame, including cloth morphs and bounds. */
export const poseCapeStudent = (
  rig: CapeStudentRig,
  {
    seated = false,
    seconds = 0,
    wave = false,
    seatHeight = CAPE_STUDENT.seatHeight,
    headYaw = 0,
    breathStrength = 1,
    hands,
    dance,
    feet,
  }: {
    seated?: boolean;
    seconds?: number;
    wave?: boolean;
    seatHeight?: number;
    headYaw?: number;
    breathStrength?: number;
    hands?: CapeStudentHands;
    dance?: CapeStudentDance;
    feet?: CapeStudentFeet;
  },
) => {
  rig.skeleton.bones.forEach((b, i) => {
    b.position.copy(rig.rest[i]);
    b.quaternion.identity();
    b.scale.set(1, 1, 1);
  });
  const { bones: b, mesh } = rig;
  if ((dance || feet) && !seated) {
    if (dance) {
      b.pelvis.position.add(new Vector3(...dance.hipOffset));
      b.pelvis.rotation.z = dance.hipRoll;
    }
    mesh.updateMatrixWorld(true);
    for (const [side, s] of [
      ["left", -1],
      ["right", 1],
    ] as const) {
      const thigh = b[`${side}Thigh`],
        calf = b[`${side}Calf`],
        foot = b[`${side}Foot`];
      const root = mesh.worldToLocal(thigh.getWorldPosition(new Vector3()));
      const solved = solveTwoBone(
        root.toArray() as Point3,
        feet?.[side].ankle ?? [s * 0.085, 0.07, 0],
        0.25,
        0.23,
        // +Z is anatomical forward. This pole cannot cross the hip/ankle
        // sagittal plane, so the knee never selects the backward IK solution.
        [s * 0.085, 0.3, 0.2],
      );
      const down = new Vector3(0, -1, 0);
      const qa = new Quaternion().setFromUnitVectors(
        down,
        new Vector3(...solved.joint).sub(root).normalize(),
      );
      const qb = new Quaternion().setFromUnitVectors(
        down,
        new Vector3(...solved.end)
          .sub(new Vector3(...solved.joint))
          .normalize(),
      );
      thigh.quaternion.copy(b.pelvis.quaternion.clone().invert().multiply(qa));
      calf.quaternion.copy(qa.clone().invert().multiply(qb));
      foot.quaternion.copy(qb.clone().invert());
      if (feet)
        foot.quaternion.multiply(
          new Quaternion().setFromAxisAngle(
            new Vector3(0, 1, 0),
            feet[side].yaw,
          ),
        );
    }
  }
  if (seated) b.pelvis.position.y = seatHeight + CAPE_STUDENT.thighRadius;
  for (const side of ["left", "right"]) {
    if (seated) {
      b[`${side}Thigh`].rotation.x = -Math.PI / 2;
      b[`${side}Calf`].rotation.x = Math.PI / 2;
      const shoulderY = b.pelvis.position.y + 0.14 + 0.19 - 0.015;
      const targetY = CAPE_STUDENT.desktop + CAPE_STUDENT.forearmContactRadius;
      const angle = Math.acos((shoulderY - targetY) / CAPE_STUDENT.upperArm);
      b[`${side}UpperArm`].rotation.x = -angle;
      b[`${side}Forearm`].rotation.x = angle - Math.PI / 2;
      b[`${side}Hand`].position.z = -(
        CAPE_STUDENT.forearmContactRadius - CAPE_STUDENT.palmRadius
      );
    }
  }
  if (wave) {
    b.leftUpperArm.rotation.set(0, 0, -2.05);
    b.leftForearm.rotation.set(0, 0, -0.65 + 0.22 * Math.sin(seconds * 4));
  }
  if (hands) {
    mesh.updateMatrixWorld(true);
    for (const side of ["left", "right"] as const) {
      const target = hands[side];
      if (!target) continue;
      const upper = b[`${side}UpperArm`],
        forearm = b[`${side}Forearm`],
        hand = b[`${side}Hand`];
      const root = mesh.worldToLocal(upper.getWorldPosition(new Vector3()));
      const orientation = new Quaternion(...target.rotation);
      // The glove's rendered center is 35 mm below the wrist bone in bind space.
      const wrist = new Vector3(...target.center).sub(
        new Vector3(0, -0.035, 0).applyQuaternion(orientation),
      );
      const solved = target.elbow
        ? { joint: target.elbow, end: wrist.toArray() as Point3 }
        : solveTwoBone(
            root.toArray() as Point3,
            wrist.toArray() as Point3,
            CAPE_STUDENT.upperArm,
            CAPE_STUDENT.forearm,
            target.bendHint,
          );
      const down = new Vector3(0, -1, 0);
      const qa = new Quaternion().setFromUnitVectors(
        down,
        new Vector3(...solved.joint).sub(root).normalize(),
      );
      const qb = new Quaternion().setFromUnitVectors(
        down,
        new Vector3(...solved.end)
          .sub(new Vector3(...solved.joint))
          .normalize(),
      );
      const parent = mesh
        .getWorldQuaternion(new Quaternion())
        .invert()
        .multiply(upper.parent!.getWorldQuaternion(new Quaternion()));
      upper.quaternion.copy(parent.invert().multiply(qa));
      forearm.quaternion.copy(qa.clone().invert().multiply(qb));
      hand.quaternion.copy(qb.clone().invert().multiply(orientation));
    }
  }
  // Share the larger dance nod between neck and head so the bob's lower edge
  // does not hinge through the rigid collar.
  const neckShare = dance && !seated ? 0.6 : 0;
  b.neck.rotation.set(
    neckShare * (dance?.headNod ?? 0),
    0,
    neckShare * (dance?.headTilt ?? 0),
  );
  b.head.rotation.set(
    0.012 * Math.sin(seconds * 0.8) + (1 - neckShare) * (dance?.headNod ?? 0),
    headYaw + 0.025 * Math.sin(seconds * 0.6),
    (1 - neckShare) * (dance?.headTilt ?? 0),
  );
  const breath =
    ((1 - Math.cos((seconds * Math.PI * 2) / CAPE_STUDENT.breathSeconds)) / 2) *
    breathStrength;
  rig.hair.pose(seconds, seated, b.head.quaternion, Math.max(0, breath - 1));
  mesh.morphTargetInfluences![0] = seated ? 1 : 0;
  mesh.morphTargetInfluences![1] = breath;
  mesh.morphTargetInfluences![2] = hands?.left?.elbow ? 1 : 0;
  mesh.morphTargetInfluences![3] =
    feet && !seated
      ? 1
      : dance && !seated
        ? Math.min(1, -dance.hipOffset[1] / 0.085)
        : 0;
  mesh.updateMatrixWorld(true);
  rig.skeleton.update();
  mesh.computeBoundingSphere();
  mesh.computeBoundingBox();
};
