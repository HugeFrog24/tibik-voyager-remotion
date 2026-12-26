import assert from "node:assert/strict";
import test from "node:test";
import { Vector3, Mesh, MeshBasicMaterial, DoubleSide, Raycaster } from "three";
import { parkingVehicleGeometry } from "../src/neighborhood/parkingVehicleGeometry.ts";
import { PARKING_VEHICLE_SPECS } from "../src/neighborhood/parkingVehicleSpecs.ts";
const mat = new MeshBasicMaterial({ side: DoubleSide });
// Cast within +/-12mm of all 48 pane edges. A/C-pillar corners narrow to the
// body silhouette: samples outside its projected envelope are exterior air,
// not holes. Removing glass/seals must expose every aperture (positive control).
for (const spec of PARKING_VEHICLE_SPECS)
  test(`sealed vehicle window/body joins: ${spec.id}`, () => {
    const model = parkingVehicleGeometry(spec),
      parts = (["paint", "rubber", "trim", "glass"] as const)
        .filter((k) => model.body[k])
        .map((k) => {
          const mesh = new Mesh(model.body[k], mat);
          mesh.name = k;
          mesh.updateMatrixWorld();
          return mesh;
        }),
      row = {
        model: spec.id,
        panes: model.windows.length,
        rays: 0,
        misses: [] as string[],
        positiveControlRays: 0,
        positiveControlMisses: 0,
      };
    for (let pi = 0; pi < model.windows.length; pi++) {
      const pts = model.windows[pi].map((p) => new Vector3(...p)),
        center = pts
          .reduce((a, p) => a.add(p), new Vector3())
          .multiplyScalar(1 / pts.length),
        normal = pts[1]
          .clone()
          .sub(pts[0])
          .cross(pts[2].clone().sub(pts[0]))
          .normalize();
      if (normal.dot(center) < 0) normal.negate();
      const van = spec.style === "van",
        saloon = spec.style === "saloon",
        city = spec.style === "city",
        L = spec.length,
        W = spec.width,
        H = spec.height,
        belt = H * (van ? 0.5 : 0.6),
        roofY = H - 0.045,
        roofW = W * (van ? 0.455 : 0.405),
        cowl = -L * (van ? 0.33 : city ? 0.25 : 0.22),
        rf = -L * (van ? 0.23 : 0.085),
        rr = L * (saloon ? 0.19 : van ? 0.43 : 0.29),
        tail = L * (saloon ? 0.33 : 0.455);
      const outer =
        pi < 4
          ? null
          : (pi === 4
              ? [
                  [-W / 2 + 0.025, belt, cowl],
                  [-roofW, roofY, rf],
                  [roofW, roofY, rf],
                  [W / 2 - 0.025, belt, cowl],
                ]
              : [
                  [-W / 2 + 0.025, belt, tail],
                  [W / 2 - 0.025, belt, tail],
                  [roofW, roofY, rr],
                  [-roofW, roofY, rr],
                ]
            ).map((p) => new Vector3(p[0], p[1], p[2]));
      const u = pts[1].clone().sub(pts[0]).normalize(),
        v = normal.clone().cross(u),
        p2 = (p: Vector3) => [
          p.clone().sub(pts[0]).dot(u),
          p.clone().sub(pts[0]).dot(v),
        ],
        op = outer?.map(p2);
      const within = (q: Vector3) => {
        if (!op) return true;
        const [x, y] = p2(q);
        let inside = false;
        for (let i = 0, j = op.length - 1; i < op.length; j = i++) {
          const a = op[i],
            b = op[j];
          if (
            a[1] > y !== b[1] > y &&
            x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
          )
            inside = !inside;
        }
        return inside;
      };
      const hit = (q: Vector3) =>
        new Raycaster(
          q.clone().addScaledVector(normal, 0.05),
          normal.clone().negate(),
          0,
          0.1,
        ).intersectObjects(parts, false).length > 0;
      for (let e = 0; e < pts.length; e++) {
        const a = pts[e],
          z = pts[(e + 1) % pts.length],
          edge = z.clone().sub(a),
          out = edge.clone().cross(normal).normalize();
        if (out.dot(a.clone().lerp(z, 0.5).sub(center)) < 0) out.negate();
        // Include submillimetre corner approaches, where UHD can expose a
        // crack that the coarser 5% edge samples would miss.
        for (const t of [
          0.0001,
          0.001,
          0.002,
          0.005,
          0.01,
          0.02,
          0.03,
          0.04,
          ...Array.from({ length: 19 }, (_, i) => (i + 1) / 20),
          0.96,
          0.97,
          0.98,
          0.99,
          0.995,
          0.998,
          0.999,
          0.9999,
        ])
          for (const offset of [
            -0.012, -0.004, -0.001, 0, 0.001, 0.004, 0.012,
          ]) {
            const q = a
              .clone()
              .addScaledVector(edge, t)
              .addScaledVector(out, offset);
            if (!within(q)) continue;
            row.rays++;
            if (!hit(q)) row.misses.push(`${pi}/${e}/${t}/${offset}`);
          }
      }
      row.positiveControlRays++;
      if (
        !new Raycaster(
          center.clone().addScaledVector(normal, 0.05),
          normal.clone().negate(),
          0,
          0.1,
        ).intersectObjects(
          parts.filter((p) => p.name !== "glass" && p.name !== "rubber"),
          false,
        ).length
      )
        row.positiveControlMisses++;
    }
    for (const g of [
      ...Object.values(model.body),
      ...Object.values(model.wheel),
    ])
      g?.dispose();
    assert.ok(row.rays > 5700, "adequate edge and corner sampling");
    assert.deepEqual(
      row.misses,
      [],
      "uncovered ray inside assembly silhouette",
    );
    assert.equal(
      row.positiveControlMisses,
      6,
      "open-window controls must be detected",
    );
  });
