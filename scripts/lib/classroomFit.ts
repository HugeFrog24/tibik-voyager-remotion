import { Vector3 } from "three";
import type { NeighborhoodData } from "../../src/neighborhood/neighborhoodData";
import {
  classroomCeilingAt,
  classroomBayAt,
  classroomCeilingQuads,
  classroomRegistration,
  classroomSouthJoinery,
  classroomWorldPoint,
} from "../../src/neighborhood/classroomLayout.ts";
import { schoolWindowJoinery } from "../../src/neighborhood/schoolWindowLayout.ts";
import { SCHOOL_BUILDING_ID } from "../../src/neighborhood/schoolRoofLayout.ts";
import { classroomClearanceReport } from "./classroomClearances.ts";
import { classroomBaySourceRegistration } from "../../src/neighborhood/classroomShellOpening.ts";

/** Sample retained roof triangles, independently of the interpreted room slope. */
export const classroomFitReport = (data: NeighborhoodData) => {
  const r = classroomRegistration(data),
    p = r.southFacade,
    interior = classroomSouthJoinery(r);
  const exterior = {
    frames: [] as ReturnType<typeof schoolWindowJoinery>["frames"],
    glass: [] as ReturnType<typeof schoolWindowJoinery>["glass"],
    details: [] as ReturnType<typeof schoolWindowJoinery>["details"],
  };
  for (const [index, o] of p.openings.entries())
    if (o.x > r.westU && o.x < r.westU + r.width && o.y > p.bounds.bottom + 6) {
      const parts = schoolWindowJoinery(o, index, p.source.sourceWallIndex);
      for (const key of ["frames", "glass", "details"] as const)
        exterior[key].push(...parts[key]);
    }
  let maxJoineryErrorMeters = 0;
  const paneCentersWorld: number[][] = [];
  for (const key of ["frames", "glass", "details"] as const) {
    if (interior[key].length !== exterior[key].length)
      throw new Error(`Classroom ${key} count mismatch`);
    for (const [i, box] of exterior[key].entries()) {
      const expected = p.origin
        .clone()
        .addScaledVector(p.tangent, box.position[0])
        .add(new Vector3(0, box.position[1], 0))
        .addScaledVector(p.normal, box.position[2]);
      const actual = classroomWorldPoint(r, interior[key][i].position);
      maxJoineryErrorMeters = Math.max(
        maxJoineryErrorMeters,
        expected.distanceTo(actual),
        ...box.scale.map((v, j) => Math.abs(v - interior[key][i].scale[j])),
      );
      if (key === "glass") paneCentersWorld.push(actual.toArray());
    }
  }
  const roofs = data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs;
  const roofAt = (x: number, z: number) => {
    const hits: number[] = [];
    for (let i = 0; i < roofs.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = roofs.slice(i, i + 9);
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (Math.abs(det) < 1e-8) continue;
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det;
      const v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det;
      if (u >= -1e-8 && v >= -1e-8 && u + v <= 1 + 1e-8) {
        const y = ay + u * (by - ay) + v * (cy - ay);
        if (y > r.floor + 0.5) hits.push(y);
      }
    }
    return hits.length ? Math.min(...hits) : null;
  };
  const roofSamples = [];
  for (const u of [0.001, 0.25, 0.5, 0.75, 0.999])
    for (const v of [0.001, 0.5, 0.999])
      for (const zone of ["low", "high"] as const) {
        const x = r.width * u,
          bay = classroomBayAt(r, x),
          z = zone === "low" ? bay * v : bay + (r.depth - bay) * v,
          world = classroomWorldPoint(r, [x, 0, z]);
        const roofY = roofAt(world.x, world.z),
          ceilingY = r.floor + classroomCeilingAt(r, z, x);
        roofSamples.push({
          zone,
          worldXZ: [world.x, world.z],
          roofY,
          ceilingY,
          clearanceMeters: roofY === null ? null : roofY - ceilingY,
        });
      }
  const boundarySamples = [0, r.width].map((x) => {
    const world = classroomWorldPoint(r, [x, 0, 0]);
    return {
      x,
      northFacadeInsetMeters: -world
        .clone()
        .sub(r.northFacade.origin)
        .dot(r.northFacade.normal),
    };
  });
  return {
    southWindowUnits: interior.glass.length,
    maxJoineryErrorMeters,
    paneCentersWorld,
    roofSamples,
    ceilingSurfacesLocal: classroomCeilingQuads(r),
    northBoundarySamples: boundarySamples,
    northBoundaryInsideSource: boundarySamples.every(
      (s) => s.northFacadeInsetMeters >= 0.14,
    ),
    bayOpening: classroomBaySourceRegistration(data),
    furnitureClearances: classroomClearanceReport(r),
    withinRoofEnvelope: roofSamples.every(
      (s) => s.clearanceMeters !== null && s.clearanceMeters > 0,
    ),
    minCeilingClearanceMeters: Math.min(
      ...roofSamples.map((s) => s.clearanceMeters ?? -Infinity),
    ),
    units: "metres",
    scope:
      "Exact agreement of modeled interior/exterior joinery and retained roof envelope; not an as-built interior survey.",
  };
};
