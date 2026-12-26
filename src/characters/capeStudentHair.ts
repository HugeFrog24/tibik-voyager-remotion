import {
  Bone,
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";

type Point = [number, number, number];
/** Head-local bob and plaits built from the two user-supplied hairstyle views.
 * Separate braid joints provide bounded, frame-addressed secondary motion. */
export const createCapeStudentHair = (anchor: Bone) => {
  const root = new Group();
  root.name = "White bob, crown tuft and twin braids";
  // Undo the crown anchor's translation, retaining its inherited head rotation.
  root.position.set(0, -0.16, 0.016);
  anchor.add(root);
  const geometries: BufferGeometry[] = [];
  const white = new MeshStandardMaterial({ color: "#e4edf4", roughness: 0.88 });
  const light = new MeshStandardMaterial({ color: "#f1f5f8", roughness: 0.88 });
  const blue = new MeshStandardMaterial({ color: "#6aaebf", roughness: 0.8 });
  const add = (
    geometry: BufferGeometry,
    parent: Group | Bone,
    name: string,
    material = white,
  ) => {
    geometries.push(geometry);
    const m = new Mesh(geometry, material);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const positions: number[] = [],
    indices: number[] = [];
  const columns = 48,
    rows = 18;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const theta = (i / columns) * Math.PI * 2;
      const hem = 2.18 - 0.95 * Math.max(0, Math.cos(theta)) ** 4;
      const phi = (j / rows) * hem;
      const groove = 1 + 0.009 * Math.sin(theta * 14) * Math.sin(phi) ** 2;
      positions.push(
        0.142 * Math.sin(phi) * Math.sin(theta) * groove,
        0.171 * Math.cos(phi),
        0.133 * Math.sin(phi) * Math.cos(theta) * groove,
      );
    }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i,
        b = a + columns + 1;
      if (j > 0) indices.push(a, b, a + 1);
      indices.push(a + 1, b, b + 1);
    }
  const cap = new BufferGeometry();
  cap.setAttribute("position", new Float32BufferAttribute(positions, 3));
  cap.setIndex(indices);
  cap.computeVertexNormals();
  const normals = cap.getAttribute("normal");
  for (let i = 0; i <= columns; i++) normals.setXYZ(i, 0, 1, 0);
  add(cap, root, "Hair cap attached to head");

  // Tapered, closed locks rather than flat cards or transparent hair textures.
  const lock = (points: Point[], width: number, depth: number) => {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
      p: number[] = [],
      ix: number[] = [];
    const rings = 12,
      sides = 10;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings,
        center = curve.getPoint(t),
        tangent = curve.getTangent(t).normalize();
      const cross = new Vector3(0, 0, 1).cross(tangent).normalize();
      const normal = new Vector3().crossVectors(tangent, cross).normalize();
      const taper = Math.max(
        0.015,
        Math.sin(Math.PI * (0.17 + 0.83 * t)) ** 0.65,
      );
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        const q = center
          .clone()
          .addScaledVector(cross, width * taper * Math.cos(a))
          .addScaledVector(normal, depth * taper * Math.sin(a));
        p.push(q.x, q.y, q.z);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * (sides + 1) + j,
          b = a + sides + 1;
        ix.push(a, a + 1, b, a + 1, b + 1, b);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  };
  const fringe = [-0.02, 0.005, 0.032, 0.012, 0.04, 0.008, -0.02];
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.033,
      side = Math.abs(i - 3) / 3;
    add(
      lock(
        [
          [x, 0.126, 0.075 - side * 0.015],
          [x - 0.006, 0.09, 0.13 - side * 0.035],
          [x + 0.009, fringe[i], 0.14 - side * 0.036],
        ],
        0.023,
        0.009,
      ),
      root,
      `Pointed fringe ${i + 1}`,
      i % 2 ? white : light,
    );
  }
  for (const s of [-1, 1])
    add(
      lock(
        [
          [s * 0.12, 0.07, 0.025],
          [s * 0.14, -0.035, 0.035],
          [s * 0.13, -0.095, 0.055],
        ],
        0.022,
        0.013,
      ),
      root,
      "Short side lock",
    );
  add(
    lock(
      [
        [0, 0.157, -0.012],
        [-0.015, 0.221, -0.018],
        [0.027, 0.276, 0.014],
      ],
      0.021,
      0.009,
    ),
    root,
    "Swept crown tuft",
    light,
  );
  add(
    lock(
      [
        [0.002, 0.163, -0.025],
        [0.025, 0.214, -0.044],
        [0.076, 0.234, -0.025],
      ],
      0.016,
      0.008,
    ),
    root,
    "Second crown wisp",
  );

  const path: Point[] = [
    [0.128, -0.06, -0.078],
    [0.143, -0.105, -0.107],
    [0.152, -0.15, -0.12],
    [0.16, -0.195, -0.14],
    [0.169, -0.24, -0.16],
    [0.178, -0.285, -0.181],
    [0.184, -0.326, -0.195],
  ];
  // Extend the plait lengths about 15%, keeping their scalp roots fixed.
  for (const p of path) p[1] = path[0][1] + (p[1] - path[0][1]) * 1.15;
  const chains: { side: number; joints: Bone[] }[] = [];
  for (const side of [-1, 1]) {
    const joints: Bone[] = [];
    for (let i = 0; i < path.length; i++) {
      const b = new Bone();
      b.name = `${side < 0 ? "left" : "right"}Braid${i}`;
      (i === 0 ? root : joints[i - 1]).add(b);
      joints.push(b);
      if (i < path.length - 1)
        for (const strand of [-1, 1]) {
          const g = new SphereGeometry(1, 12, 10)
            .scale(0.019, 0.032, 0.017)
            .rotateZ(strand * (i % 2 ? -0.48 : 0.48))
            .translate(
              strand * 0.008,
              -0.018,
              -0.003 * strand * (i % 2 ? -1 : 1),
            );
          add(
            g,
            b,
            `Interlaced white braid ${side}/${i}/${strand}`,
            i % 2 ? white : light,
          );
        }
    }
    const end = joints.at(-1)!;
    add(
      new TorusGeometry(0.023, 0.007, 8, 24).rotateX(Math.PI / 2),
      end,
      "Blue braid tie",
      blue,
    );
    for (const strand of [-1, 0, 1])
      add(
        lock(
          [
            [strand * 0.005, -0.009, 0],
            [strand * 0.015, -0.042, -0.005],
            [strand * 0.019, -0.078, -0.01],
          ],
          0.014,
          0.011,
        ),
        end,
        "Flared white braid end",
        light,
      );
    chains.push({ side, joints });
  }
  const pose = (
    seconds: number,
    seated: boolean,
    headRotation = new Quaternion(),
    clothExpansion = 0,
  ) => {
    const inverse = headRotation.clone().invert(),
      offset = new Vector3(0, 0, 0.006);
    for (const { side, joints } of chains) {
      const rest = path.map(
        ([x, y, z], i) =>
          new Vector3(
            side * x,
            y,
            z * (1 - (seated ? 0.25 : 0) * Math.max(0, (i - 1) / 5)),
          ),
      );
      const desired = rest.map((p, i) => {
        const u = i / (path.length - 1),
          attachment = (1 - u) ** 3;
        const body = p.clone().add(offset),
          attached = body.clone().applyQuaternion(headRotation);
        const q = body.lerp(attached, attachment);
        q.x += 0.0025 * Math.sin(seconds * 1.05 + side * 0.4 - i * 0.2) * u * u;
        q.z += 0.0015 * Math.sin((seconds - 0.16) * 0.8 - i * 0.3) * u * u;
        // Breathing cloth gently deflects the free plaits; scalp roots stay fixed.
        q.x += side * 0.004 * clothExpansion * u;
        q.z -= 0.003 * clothExpansion * u;
        return q;
      });
      // Preserve link lengths while settling the free ends back over the shoulders.
      for (let i = 1; i < desired.length; i++) {
        const step = desired[i]
          .clone()
          .sub(desired[i - 1])
          .normalize()
          .multiplyScalar(rest[i].distanceTo(rest[i - 1]));
        desired[i].copy(desired[i - 1]).add(step);
      }
      const points = desired.map((p) =>
        p.clone().applyQuaternion(inverse).sub(offset),
      );
      let parentOrientation = new Quaternion();
      joints.forEach((b, i) => {
        const parentInverse = parentOrientation.clone().invert();
        b.position.copy(points[i]);
        if (i) b.position.sub(points[i - 1]);
        b.position.applyQuaternion(parentInverse);
        const direction = (
          i < points.length - 1
            ? points[i + 1].clone().sub(points[i])
            : points[i].clone().sub(points[i - 1])
        ).normalize();
        const orientation = new Quaternion().setFromUnitVectors(
          new Vector3(0, -1, 0),
          direction,
        );
        b.quaternion.copy(parentInverse.multiply(orientation));
        parentOrientation = orientation;
      });
    }
  };
  pose(0, false);
  return {
    root,
    pose,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      white.dispose();
      light.dispose();
      blue.dispose();
    },
  };
};
