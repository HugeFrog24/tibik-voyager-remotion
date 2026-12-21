import assert from "node:assert/strict";
import test from "node:test";
import { Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Vector3 } from "three";
import { clearOpticalRay, directionToOpticalSource, specularGlintStrength } from "../src/frog/opticsMath.ts";

test("panel glints require a lit face aimed at the viewer", () => {
  const normal = new Vector3(0, 0, 1);
  const light = new Vector3(0, 0, 1);
  assert.equal(specularGlintStrength(normal, light, new Vector3(0, 0, 1)), 1);
  assert.equal(specularGlintStrength(normal, light, new Vector3(1, 0, 0)), 0);
  assert.equal(specularGlintStrength(normal, new Vector3(0, 0, -1), new Vector3(0, 0, 1)), 0);
});

test("camera and light rays are blocked by opaque geometry on their segment", () => {
  const sphere = new Mesh(new SphereGeometry(1), new MeshBasicMaterial());
  sphere.position.set(0, 0, 5);
  sphere.updateMatrixWorld(true);
  const raycaster = new Raycaster();
  const origin = new Vector3(0, 0, 0);
  const forward = new Vector3(0, 0, 1);
  assert.equal(clearOpticalRay(raycaster, origin, forward, 10, [sphere]), false);
  assert.equal(clearOpticalRay(raycaster, origin, forward, 3, [sphere]), true);
  assert.equal(clearOpticalRay(raycaster, origin, new Vector3(1, 0, 0), 10, [sphere]), true);
});

test("a future star supplies both a reflection direction and a direct position", () => {
  const star = { kind: "star" as const, position: [0, 0, 10] as [number, number, number], radius: 1, color: "#ffffff", strength: 1 };
  const direction = directionToOpticalSource(star, new Vector3(0, 0, 0));
  assert.ok(direction.distanceTo(new Vector3(0, 0, 1)) < 1e-8);
  assert.equal(specularGlintStrength(new Vector3(0, 0, 1), direction, new Vector3(0, 0, 1)), 1);
});
