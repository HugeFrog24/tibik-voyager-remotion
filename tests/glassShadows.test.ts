import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BoxGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Ray,
  Scene,
  ShaderLib,
  Vector3,
} from "three";
import { glassDirectTransmission } from "../src/neighborhood/glassTransmission.ts";
import {
  applyTransitGlassShadow,
  transitGlassPanes,
} from "../src/neighborhood/transitGlassShadow.ts";
import { VEHICLE_GLASS_MATERIAL } from "../src/neighborhood/glassMaterials.ts";
import { opticalSurfaceInventory } from "../src/neighborhood/opticalSurfaceInventory.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
test("tinted-glass direct energy follows Fresnel/Beer-Lambert without changing visible glazing", () => {
  const glass = new MeshPhysicalMaterial(VEHICLE_GLASS_MATERIAL),
    before = JSON.stringify(glass.toJSON());
  const luminance = (t: number[]) =>
    0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
  const normal = luminance(glassDirectTransmission(glass)),
    grazing = luminance(glassDirectTransmission(glass, 0.1));
  assert.ok(normal > 0.4 && normal < 0.6);
  assert.ok(grazing > 0 && grazing < normal * 0.2);
  assert.equal(JSON.stringify(glass.toJSON()), before);
  assert.equal(glass.opacity, 1);
  glass.thickness *= 2;
  assert.ok(luminance(glassDirectTransmission(glass)) < normal);
  glass.color.setRGB(1, 1, 1);
  glass.attenuationColor.setRGB(1, 1, 1);
  assert.ok(luminance(glassDirectTransmission(glass)) > 0.9);
  glass.transmission = 0;
  assert.deepEqual(glassDirectTransmission(glass), [0, 0, 0]);
  glass.dispose();
});

test("receiver uses all seven transformed glass polygons including BOTH eight-corner side panes", () => {
  const before = JSON.stringify(data),
    panes = transitGlassPanes(data);
  assert.deepEqual(
    panes.map((p) => p.length),
    [4, 4, 4, 8, 8, 4, 4],
  );
  const shader = {
    uniforms: {} as Record<string, { value: unknown }>,
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
  };
  applyTransitGlassShadow(shader, data);
  assert.equal(
    (shader.uniforms.transitPaneVertices.value as Vector3[]).length,
    56,
  );
  assert.deepEqual(
    shader.uniforms.transitPaneCounts.value,
    [4, 4, 4, 8, 8, 4, 4],
  );
  assert.match(
    shader.fragmentShader,
    /directLight.color \*= transitSunTransmission/,
  );
  assert.doesNotMatch(
    shader.fragmentShader,
    /fwidth\(edge\)|transitFilteredShadow/,
  );
  assert.doesNotMatch(shader.fragmentShader, /Math.random|uniform float time/);
  assert.equal(
    (shader.fragmentShader.match(/alphahash_fragment/g) ?? []).length,
    (ShaderLib.standard.fragmentShader.match(/alphahash_fragment/g) ?? [])
      .length,
  );
  for (const [i, p] of panes.entries()) {
    const centre = p
        .reduce((a, b) => a.add(b), new Vector3())
        .divideScalar(p.length),
      normal = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    const ray = new Ray(centre.clone().addScaledVector(normal, -3), normal);
    assert.ok(
      p
        .slice(1, -1)
        .some((_, j) =>
          ray.intersectTriangle(p[0], p[j + 1], p[j + 2], false, new Vector3()),
        ),
      `pane ${i} not pierced by its centre ray`,
    );
    for (let k = 0; k < p.length; k++)
      assert.ok(Math.abs(p[k].clone().sub(p[0]).dot(normal)) < 1e-8);
  }
  assert.equal(JSON.stringify(data), before);
});

test("inventory separates glass omissions, opaque default depths, real mirrors and ordinary matte objects", () => {
  const scene = new Scene(),
    g = new BoxGeometry(),
    glass = new MeshPhysicalMaterial(VEHICLE_GLASS_MATERIAL),
    mirror = new MeshPhysicalMaterial({
      metalness: 1,
      roughness: 0.045,
      userData: { reflectionSurface: true },
    }),
    matte = new MeshStandardMaterial({ roughness: 1 });
  const a = new Mesh(g, glass),
    b = new Mesh(g, glass),
    c = new Mesh(g, mirror),
    d = new Mesh(g, matte);
  b.castShadow = true;
  c.castShadow = true;
  scene.add(a, b, c, d);
  scene.updateMatrixWorld(true);
  const rows = opticalSurfaceInventory(scene);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].shadowPolicy, "omitted-from-shadow-map");
  assert.equal(rows[1].shadowPolicy, "opaque-default-depth:review");
  assert.equal(rows[2].category, "mirror");
  assert.equal(rows[2].shadowPolicy, "opaque-depth");
  g.dispose();
  glass.dispose();
  mirror.dispose();
  matte.dispose();
});
