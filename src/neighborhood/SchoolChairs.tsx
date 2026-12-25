import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
  InstancedMesh,
  Object3D,
  TubeGeometry,
  Vector3,
} from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes";
import { SCHOOL_CHAIR, type SchoolChairPlacement } from "./schoolChairLayout";
type Box = FacadeBox & { rotationY?: number; rotationZ?: number };
const add = (
  boxes: Box[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  rotationY = 0,
) => boxes.push({ position: [x, y, z], scale: [w, h, d], color, rotationY });
/** The same chair mesh factory is used in the Aula, classroom and corridor. */
export const SchoolChairs = ({
  placements,
}: {
  placements: SchoolChairPlacement[];
}) => {
  const ref = useRef<InstancedMesh>(null);
  const model = useMemo(() => {
    const boxes: Box[] = [];
    placements.forEach((p, i) => {
      const local = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        color = i % 5 === 0 ? "#a97542" : "#b88a51",
      ) =>
        add(
          boxes,
          p.x + x * Math.cos(p.yaw) + z * Math.sin(p.yaw),
          y,
          p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw),
          w,
          h,
          d,
          color,
          p.yaw,
        );
      local(0, 0.438, 0, SCHOOL_CHAIR.width, 0.028, 0.38);
      local(0, 0.692, -0.205, SCHOOL_CHAIR.width - 0.012, 0.275, 0.025);
      // Short floor glides support the newly visible lower metal loops.
      for (const side of [-1, 1])
        for (const z of [-0.12, 0.12])
          local(
            side * 0.17,
            0.006 + SCHOOL_CHAIR.glideHeight / 2,
            z,
            0.032,
            SCHOOL_CHAIR.glideHeight,
            0.045,
            "#4b504c",
          );
    });
    // Explicit straight runs and tight corner bends prevent spline overshoot
    // below the parquet, and avoid the earlier broad, round lower arc.
    const curve = new CurvePath<Vector3>(),
      base = SCHOOL_CHAIR.runnerBaseHeight;
    const p = (y: number, z: number) => new Vector3(0, y, z);
    curve.add(new LineCurve3(p(0.7, -0.218), p(base + 0.04, -0.218)));
    curve.add(
      new QuadraticBezierCurve3(
        p(base + 0.04, -0.218),
        p(base, -0.218),
        p(base, -0.178),
      ),
    );
    curve.add(new LineCurve3(p(base, -0.178), p(base, 0.18)));
    curve.add(
      new QuadraticBezierCurve3(
        p(base, 0.18),
        p(base, 0.22),
        p(base + 0.04, 0.22),
      ),
    );
    curve.add(new LineCurve3(p(base + 0.04, 0.22), p(0.385, 0.22)));
    curve.add(
      new QuadraticBezierCurve3(p(0.385, 0.22), p(0.415, 0.22), p(0.415, 0.19)),
    );
    curve.add(new LineCurve3(p(0.415, 0.19), p(0.415, 0)));
    return { boxes, tube: new TubeGeometry(curve, 48, 0.0115, 8, false) };
  }, [placements]);
  useLayoutEffect(() => {
    const o = new Object3D();
    placements.forEach((p, i) =>
      [-1, 1].forEach((side, j) => {
        o.position.set(
          p.x + side * 0.17 * Math.cos(p.yaw),
          0,
          p.z - side * 0.17 * Math.sin(p.yaw),
        );
        o.rotation.set(0, p.yaw, 0);
        o.updateMatrix();
        ref.current!.setMatrixAt(i * 2 + j, o.matrix);
      }),
    );
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [placements]);
  useEffect(() => () => model.tube.dispose(), [model]);
  return (
    <group name="Plywood chairs with tubular sled frames">
      <FacadeBatch boxes={model.boxes} />
      <instancedMesh
        ref={ref}
        args={[model.tube, undefined, placements.length * 2]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#b9c3c4"
          metalness={0.8}
          roughness={0.27}
        />
      </instancedMesh>
    </group>
  );
};
