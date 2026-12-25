import { Euler, ExtrudeGeometry, Quaternion, Shape, Vector3 } from "three";

/** Shared original Voyager fin outline: hands and feet keep the same fabric cut. */
export const plushFinShape = () => {
  const shape = new Shape();
  shape.moveTo(-0.07, 0.42);
  shape.quadraticCurveTo(-0.13, 0.24, -0.34, 0.04);
  shape.quadraticCurveTo(-0.4, -0.12, -0.4, -0.27);
  shape.quadraticCurveTo(-0.4, -0.43, -0.3, -0.45);
  shape.quadraticCurveTo(-0.21, -0.49, -0.17, -0.17);
  shape.quadraticCurveTo(-0.14, -0.1, -0.105, -0.31);
  shape.quadraticCurveTo(-0.1, -0.52, 0, -0.52);
  shape.quadraticCurveTo(0.1, -0.52, 0.105, -0.31);
  shape.quadraticCurveTo(0.14, -0.1, 0.17, -0.17);
  shape.quadraticCurveTo(0.21, -0.49, 0.3, -0.45);
  shape.quadraticCurveTo(0.4, -0.43, 0.4, -0.27);
  shape.quadraticCurveTo(0.4, -0.12, 0.34, 0.04);
  shape.quadraticCurveTo(0.13, 0.24, 0.07, 0.42);
  shape.quadraticCurveTo(0, 0.47, -0.07, 0.42);
  shape.closePath();
  return shape;
};

export const plushFinGeometry = (shape = plushFinShape()) => {
  const body = new ExtrudeGeometry(shape, {
    depth: 0.02,
    steps: 1,
    bevelEnabled: true,
    bevelSize: 0.085,
    bevelThickness: 0.2,
    bevelSegments: 16,
    curveSegments: 20,
  });
  body.translate(0, 0, -0.01);
  body.computeVertexNormals();
  return body;
};

/** Includes the original padded fin's bevel and cream sole. Local +Z is forward.
 * Support uses the rendered mesh, rather than a guessed ankle-to-floor distance. */
const soleCloud = (() => {
  let samples: Vector3[] | undefined;
  return () => {
    if (samples) return samples;
    const geometry = plushFinGeometry();
    const points = geometry.getAttribute("position");
    const unique = new Map<string, Vector3>();
    const add = (x: number, y: number, z: number) => {
      const p = new Vector3(x * 0.86, z * 1.12, -(y - 0.3) * 1.55);
      unique.set(
        p
          .toArray()
          .map((n) => n.toFixed(5))
          .join(","),
        p,
      );
    };
    for (let i = 0; i < points.count; i++)
      add(points.getX(i), points.getY(i), points.getZ(i));
    for (const p of plushFinShape().getPoints(20))
      add(p.x * 0.7, p.y * 0.78 - 0.025, -0.212);
    geometry.dispose();
    samples = [...unique.values()];
    return samples;
  };
})();

export const plushFootPoints = (scale: number, yaw: number, pitch = 0) => {
  const q = new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, "YXZ"));
  return soleCloud().map((p) =>
    p.clone().multiplyScalar(scale).applyQuaternion(q),
  );
};
