import {
  Matrix4,
  Quaternion,
  Vector3,
  Color,
  InstancedMesh,
  Object3D,
} from "three";
/** Basis shared by horizontal, world-registered room interiors. */
export const horizontalBasisRotation = (east: Vector3, south: Vector3) =>
  new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(east, new Vector3(0, 1, 0), south),
  );
/** Apply complete per-instance transforms and colors, then refresh culling bounds. */
export const populateInstances = <T>(
  mesh: InstancedMesh | null,
  items: readonly T[],
  transform: (object: Object3D, item: T, index: number) => Color | undefined,
) => {
  if (!mesh) return;
  const object = new Object3D();
  items.forEach((item, index) => {
    const color = transform(object, item, index);
    object.updateMatrix();
    mesh.setMatrixAt(index, object.matrix);
    if (color) mesh.setColorAt(index, color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
};
/** Axis-aligned ground polygon; argument order remains x-min/x-max/z-min/z-max. */
export const groundRectangle = (
  x0: number,
  x1: number,
  z0: number,
  z1: number,
): [number, number][] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
