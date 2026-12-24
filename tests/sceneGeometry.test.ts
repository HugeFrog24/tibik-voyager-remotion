import assert from "node:assert/strict";
import test from "node:test";
import {
  BoxGeometry,
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  horizontalBasisRotation,
  populateInstances,
} from "../src/neighborhood/sceneGeometry.ts";

test("shared instance population preserves translated, rotated, scaled geometry, linear colors and culling bounds", () => {
  const geometry = new BoxGeometry(),
    material = new MeshBasicMaterial(),
    mesh = new InstancedMesh(geometry, material, 3);
  const items = [
    {
      p: [-3, 10.367, 17],
      s: [0.142, 0.045, 2.1],
      e: [0, 0.23, 0],
      c: "#b5844d",
    },
    {
      p: [51, 14, -25],
      s: [0.1, 2.7, 0.4],
      e: [0.4, 1.77, 0.21],
      c: "#171a1c",
    },
    { p: [0, 0, 0], s: [2, 1, 3], e: [-0.3, 0.2, -0.8], c: "#e4e6df" },
  ];
  populateInstances(mesh, items, (o, v) => {
    o.position.fromArray(v.p);
    o.scale.fromArray(v.s);
    o.rotation.set(...(v.e as [number, number, number]));
    return new Color(v.c);
  });
  for (const [i, v] of items.entries()) {
    const expected = new Matrix4().compose(
        new Vector3(...v.p),
        new Quaternion().setFromEuler(
          new Euler(...(v.e as [number, number, number])),
        ),
        new Vector3(...v.s),
      ),
      actual = new Matrix4();
    mesh.getMatrixAt(i, actual);
    for (let n = 0; n < 16; n++)
      assert.ok(Math.abs(actual.elements[n] - expected.elements[n]) < 2e-6);
    const color = new Color();
    mesh.getColorAt(i, color);
    const expectedColor = new Color(v.c);
    for (const key of ["r", "g", "b"] as const)
      assert.ok(Math.abs(color[key] - expectedColor[key]) < 1e-6);
    assert.ok(mesh.boundingSphere!.containsPoint(new Vector3(...v.p)));
  }
  const east = new Vector3(0.9995556577824363, 0, -0.029807498974609287),
    south = new Vector3(0.029807498974609287, 0, 0.9995556577824363);
  const q = horizontalBasisRotation(east, south);
  assert.ok(new Vector3(1, 0, 0).applyQuaternion(q).distanceTo(east) < 1e-12);
  assert.ok(new Vector3(0, 0, 1).applyQuaternion(q).distanceTo(south) < 1e-12);
  geometry.dispose();
  material.dispose();
});
