import assert from "node:assert/strict";
import test from "node:test";
import {
  BoxGeometry,
  PlaneGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Scene,
  Vector3,
  DoubleSide,
  DirectionalLight,
  Group,
} from "three";
import {
  architecturalTransmissionMeshes,
  isClosedOpticalSurface,
  traceArchitecturalSun,
  prepareArchitecturalSun,
  architecturalOpaqueCasters,
  reapplyOpticalReceiver,
  type OpticalMaterialHook,
} from "../src/neighborhood/architecturalOptics.ts";
import { glassDirectTransmission } from "../src/neighborhood/glassTransmission.ts";
import {
  GLASS_MATERIAL,
  VEHICLE_GLASS_MATERIAL,
} from "../src/neighborhood/glassMaterials.ts";

test("closed pane volumes and open sheets are distinguished from actual topology", () => {
  const plane = new PlaneGeometry(1, 1),
    box = new BoxGeometry(1, 0.006, 1);
  assert.equal(isClosedOpticalSurface(plane), false);
  assert.equal(isClosedOpticalSurface(box), true);
  const broken = box.clone();
  broken.setIndex([...box.index!.array].slice(0, -6));
  assert.equal(isClosedOpticalSurface(broken), false);
  plane.dispose();
  box.dispose();
  broken.dispose();
});

test("inline React material updates cannot remove or recursively duplicate the optical shader patch", () => {
  const material = new MeshStandardMaterial(),
    hooks = new Map<MeshStandardMaterial, OpticalMaterialHook>();
  let originalCalls = 0,
    opticalCalls = 0;
  for (let frame = 0; frame < 10; frame++) {
    // R3F reapplies these fresh inline functions during the frame's React render.
    material.onBeforeCompile = (shader) => {
      originalCalls++;
      shader.fragmentShader += "|original";
    };
    material.customProgramCacheKey = () => `authored-${frame % 2}`;
    const patch = (
      shader: Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],
    ) => {
      opticalCalls++;
      shader.fragmentShader += "|optics";
    };
    reapplyOpticalReceiver(material, hooks, patch);
    const once = material.onBeforeCompile;
    reapplyOpticalReceiver(material, hooks, patch);
    assert.equal(material.onBeforeCompile, once, "do not stack wrappers");
    const shader = { fragmentShader: "base" } as Parameters<
      MeshStandardMaterial["onBeforeCompile"]
    >[0];
    material.onBeforeCompile(
      shader,
      {} as Parameters<MeshStandardMaterial["onBeforeCompile"]>[1],
    );
    assert.equal(shader.fragmentShader, "base|original|optics");
    assert.equal(
      material.customProgramCacheKey(),
      `authored-${frame % 2}:architectural-optics-sixteen-array-layers-v3`,
    );
  }
  assert.equal(originalCalls, 10);
  assert.equal(opticalCalls, 10);
  material.dispose();
});
test("stationary glass inventory excludes the shared vehicle family even with unnamed parents", () => {
  const s = new Scene(),
    g = new PlaneGeometry(),
    a = new Mesh(g, new MeshPhysicalMaterial(GLASS_MATERIAL)),
    v = new Mesh(g, new MeshPhysicalMaterial(VEHICLE_GLASS_MATERIAL));
  s.add(a, v);
  s.updateMatrixWorld(true);
  assert.equal(architecturalTransmissionMeshes(s).length, 1);
  assert.equal(architecturalTransmissionMeshes(s)[0].mesh, a);
  g.dispose();
  a.material.dispose();
  v.material.dispose();
});
test("independent stationary ray oracle multiplies panes and stops at an opaque occluder", () => {
  const s = new Scene(),
    group = new Group();
  group.name = "Architectural wall test";
  s.add(group);
  const m = new MeshPhysicalMaterial({ ...GLASS_MATERIAL, color: "#80c4ff" }),
    g = new PlaneGeometry(2, 2);
  const add = (y: number) => {
    const a = new Mesh(g, m);
    a.rotation.x = -Math.PI / 2;
    a.position.y = y;
    group.add(a);
    return a;
  };
  add(2);
  add(3);
  s.updateMatrixWorld(true);
  const before = JSON.stringify(m.toJSON()),
    t = glassDirectTransmission(m),
    r = traceArchitecturalSun(s, new Vector3(), new Vector3(0, 1, 0), 10);
  assert.equal(r.panes, 2);
  r.energy.forEach((v, i) => assert.ok(Math.abs(v - t[i] * t[i]) < 1e-10));
  assert.equal(JSON.stringify(m.toJSON()), before);
  const wall = new Mesh(g, new MeshStandardMaterial({ side: DoubleSide }));
  wall.rotation.x = -Math.PI / 2;
  wall.position.y = 4;
  wall.castShadow = true;
  group.add(wall);
  const blocked = traceArchitecturalSun(
    s,
    new Vector3(),
    new Vector3(0, 1, 0),
    10,
  );
  assert.equal(blocked.blocked, true);
  assert.deepEqual(blocked.energy, [0, 0, 0]);
  assert.equal(blocked.panes, 0);
  group.remove(wall);
  assert.equal(
    traceArchitecturalSun(s, new Vector3(), new Vector3(0, 1, 0), 10).blocked,
    false,
  );
  g.dispose();
  m.dispose();
  wall.material.dispose();
});
test("closed glass volume contributes one entry event instead of double-counting its exit", () => {
  const s = new Scene(),
    g = new BoxGeometry(2, 0.006, 2),
    m = new MeshPhysicalMaterial({ ...GLASS_MATERIAL, side: DoubleSide }),
    a = new Mesh(g, m);
  a.position.y = 2;
  s.add(a);
  const r = traceArchitecturalSun(s, new Vector3(), new Vector3(0, 1, 0), 10);
  assert.equal(r.panes, 1);
  assert.deepEqual(r.energy, glassDirectTransmission(m));
  g.dispose();
  m.dispose();
});

test("first requested frame refreshes shadow projection before preparing a glass atlas", () => {
  const light = new DirectionalLight();
  light.position.set(0, 10, 0);
  light.target.position.set(0, 0, 0);
  light.updateMatrixWorld(true);
  light.target.updateMatrixWorld(true);
  light.shadow.camera.left = -35;
  light.shadow.camera.right = 35;
  light.shadow.camera.top = 35;
  light.shadow.camera.bottom = -35;
  light.shadow.camera.near = 1;
  light.shadow.camera.far = 1500;
  light.shadow.updateMatrices(light);
  const stale = new Vector3(35, 0, 0).applyMatrix4(light.shadow.matrix);
  assert.ok(stale.x > 3, "old path must expose stale constructor projection");
  prepareArchitecturalSun(light);
  const current = new Vector3(35, 0, 0).applyMatrix4(light.shadow.matrix);
  assert.ok(Math.abs(current.x - 1) < 1e-10);
  assert.ok(
    Math.abs(light.shadow.camera.projectionMatrix.elements[0] - 1 / 35) < 1e-12,
  );
  const once = light.shadow.matrix.toArray();
  prepareArchitecturalSun(light);
  assert.deepEqual(light.shadow.matrix.toArray(), once);
});

test("unnamed stationary fixtures remain opaque occluders, with characters and alpha foliage excluded", () => {
  const scene = new Scene(),
    geometry = new PlaneGeometry(),
    material = new MeshStandardMaterial();
  const cabinet = new Mesh(geometry, material),
    character = new Mesh(geometry, material);
  cabinet.castShadow = character.castShadow = true;
  cabinet.name = "Street electrical cabinet";
  character.name = "Clawd character";
  const leaves = new Mesh(
    geometry,
    new MeshStandardMaterial({ alphaTest: 0.5 }),
  );
  leaves.castShadow = true;
  scene.add(cabinet, character, leaves);
  assert.deepEqual(
    architecturalOpaqueCasters(scene).map((r) => r.mesh),
    [cabinet],
  );
  geometry.dispose();
  material.dispose();
  leaves.material.dispose();
});
