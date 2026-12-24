import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  decodeFoliageGeometry,
  foliageDetailLevel,
  type FoliageManifest,
} from "../src/neighborhood/foliageGeometry.ts";
import {
  MeshDepthMaterial,
  MeshDistanceMaterial,
  MeshStandardMaterial,
  ShaderLib,
  Vector3,
} from "three";
import {
  applyFoliageWind,
  FOLIAGE_WIND_GLSL,
} from "../src/neighborhood/foliageWind.ts";

const base = "public/neighborhood/halle-oebisfelder/foliage/";
test("pinned tree assets retain rooted metre-independent bounds and decreasing detail", () => {
  const manifest = JSON.parse(
    readFileSync(base + "trees.json", "utf8"),
  ) as FoliageManifest;
  const bytes = readFileSync(base + "trees.bin");
  const variants = decodeFoliageGeometry(
    manifest,
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  );
  assert.equal(variants.length, 4);
  for (const v of variants) {
    for (let i = 0; i < 3; i++) {
      assert.equal(
        v.leaves[i].attributes.leafAnchor.count,
        v.leaves[i].attributes.position.count,
      );
      for (const g of [v.leaves[i], v.bark[i]]) {
        const p = g.attributes.position;
        for (let n = 0; n < p.count; n++) {
          assert.ok(p.getY(n) >= -1e-5 && p.getY(n) <= 1.00001);
          assert.ok(Math.hypot(p.getX(n), p.getZ(n)) <= 1.00001);
          assert.ok(Number.isFinite(g.attributes.normal.getY(n)));
        }
        assert.ok(Math.max(...Array.from(g.index!.array)) < p.count);
      }
      if (i) {
        assert.ok(v.leaves[i].index!.count < v.leaves[i - 1].index!.count);
        assert.ok(v.bark[i].index!.count < v.bark[i - 1].index!.count);
      }
      assert.ok(v.leaves[i].boundingBox!.max.y > 0.9999);
    }
    assert.ok(v.leaves[0].boundingBox!.max.y > 0.9999);
  }
  for (const d of [5, 40, 90, 200]) {
    const before = foliageDetailLevel(d, 10);
    foliageDetailLevel(300, 10);
    assert.equal(foliageDetailLevel(d, 10), before);
  }
});

test("surface, sun/spot and point shadow passes share wind, flutter and the same frame uniform", () => {
  const uniforms = {
    uFoliageTime: { value: 12.5 },
    uFoliageStrength: { value: 0.65 },
    uFoliageSun: { value: new Vector3(0, 1, 0) },
    uFoliageSunPower: { value: 2.2 },
  };
  const configs = [
    [new MeshStandardMaterial(), ShaderLib.standard, true],
    [new MeshDepthMaterial(), ShaderLib.depth, false],
    [new MeshDistanceMaterial(), ShaderLib.distance, false],
  ] as const;
  for (const [m, source, surface] of configs) {
    applyFoliageWind(m, uniforms, true, surface);
    const shader = {
      vertexShader: source.vertexShader,
      fragmentShader: source.fragmentShader,
      uniforms: {},
    };
    m.onBeforeCompile(shader as never, {} as never);
    assert.ok(shader.vertexShader.includes(FOLIAGE_WIND_GLSL));
    assert.ok(shader.vertexShader.includes("attribute float plantWindScale;"));
    assert.ok(
      shader.vertexShader.includes("plantWindScale*uFoliageStrength*.12"),
    );
    assert.ok(
      shader.vertexShader.includes("transformed=foliageBend(transformed)"),
    );
    assert.ok(
      shader.vertexShader.includes("leafRotation()*(transformed-leafAnchor)"),
    );
    assert.equal(
      (shader.uniforms as typeof uniforms).uFoliageTime,
      uniforms.uFoliageTime,
    );
  }
});
