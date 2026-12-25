import { horizontalBasisRotation } from "./sceneGeometry";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  Object3D,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes.ts";
import {
  AULA,
  aulaAudience,
  aulaCeilingAt,
  aulaDining,
  aulaWallOpenings,
  aulaRegistration,
  aulaStageCenter,
  aulaStageSteps,
  aulaStageLanding,
  type AulaChairPlacement,
  type AulaRegistration,
} from "./aulaLayout";
import { AulaServiceArea } from "./AulaServiceArea";
import { ServiceTrolley, ServiceTrayRack } from "./ServiceTrolley";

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
  rotationZ = 0,
) =>
  boxes.push({
    position: [x, y, z],
    scale: [w, h, d],
    color,
    rotationY,
    rotationZ,
  });

/** Fixed arithmetic grain: no time, random state or video frame dependence. */
const woodTexture = (parquet = false) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#bc955e";
  ctx.fillRect(0, 0, 512, 512);
  const board = (
    x: number,
    y: number,
    w: number,
    h: number,
    vertical: boolean,
    id: number,
  ) => {
    ctx.save();
    ctx.translate(x, y);
    if (vertical) {
      ctx.translate(w, 0);
      ctx.rotate(Math.PI / 2);
      [w, h] = [h, w];
    }
    const n = (id * 37) % 29;
    ctx.fillStyle = `rgb(${172 + n},${132 + n},${78 + n})`;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = `rgba(68,40,13,${0.025 + (i % 4) * 0.009})`;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, ((i + 0.4) * h) / 36);
      ctx.bezierCurveTo(
        w * 0.3,
        ((i + 0.4) * h) / 36 + 2,
        w * 0.7,
        ((i + 0.4) * h) / 36 - 1,
        w,
        ((i + 0.4) * h) / 36,
      );
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(63,40,18,.28)";
    ctx.lineWidth = parquet ? 1 : 0.4;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.restore();
  };
  if (parquet)
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++)
        for (let s = 0; s < 5; s++) {
          const v = (x + y) % 2 === 0;
          board(
            x * 128 + (v ? s * 25.6 : 0),
            y * 128 + (v ? 0 : s * 25.6),
            v ? 25.6 : 128,
            v ? 128 : 25.6,
            v,
            x * 4 + y + s,
          );
        }
  else board(0, 0, 512, 512, false, 3);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const Parquet = ({
  room: r,
  width = r.width,
  length = r.length,
  x = r.width / 2,
  z = r.length / 2,
  y = 0,
}: {
  room: AulaRegistration;
  width?: number;
  length?: number;
  x?: number;
  z?: number;
  y?: number;
}) => {
  const map = useMemo(() => {
    const t = woodTexture(true);
    t.repeat.set(width / 2.0, length / 2.0);
    return t;
  }, [width, length]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh
      position={[x, y + 0.006, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[width, length]} />
      <meshStandardMaterial map={map} roughness={0.5} metalness={0.02} />
    </mesh>
  );
};

export const AulaChairs = ({
  placements,
}: {
  placements: AulaChairPlacement[];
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
      local(0, 0.438, 0, AULA.chair.width, 0.028, 0.38);
      local(0, 0.692, -0.205, AULA.chair.width - 0.012, 0.275, 0.025);
      // Short floor glides support the newly visible lower metal loops.
      for (const side of [-1, 1])
        for (const z of [-0.12, 0.12])
          local(
            side * 0.17,
            0.006 + AULA.chair.glideHeight / 2,
            z,
            0.032,
            AULA.chair.glideHeight,
            0.045,
            "#4b504c",
          );
    });
    // Explicit straight runs and tight corner bends prevent spline overshoot
    // below the parquet, and avoid the earlier broad, round lower arc.
    const curve = new CurvePath<Vector3>(),
      base = AULA.chair.runnerBaseHeight;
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

const WallsAndDoors = ({
  room: r,
  cutaway,
  wood,
}: {
  room: AulaRegistration;
  cutaway: boolean;
  wood: CanvasTexture;
}) => {
  const model = useMemo(() => {
    const walls: Box[] = [],
      trim: Box[] = [],
      doors: Box[] = [],
      hardware: Box[] = [];
    for (const wall of ["north", "east", "south"] as const) {
      if (cutaway && wall !== "north") continue;
      const along = wall === "east" ? r.length : r.width;
      const schedule = aulaWallOpenings(r)
        .filter((d) => d.wall === wall)
        .sort((a, b) => a.u - b.u);
      const put = (
        u: number,
        y: number,
        w: number,
        h: number,
        color: string,
        list: Box[],
        depth = 0.12,
      ) => {
        if (w <= 0 || h <= 0) return;
        // Joinery projects into the room; coplanar trim/plaster produces stippled edges.
        const front =
          list === trim
            ? 0.035
            : list === hardware
              ? 0.06
              : list === doors
                ? depth === 0.06
                  ? 0.02
                  : 0.007
                : 0;
        if (wall === "east")
          add(list, r.width + depth / 2 - front, y, u, depth, h, w, color);
        else
          add(
            list,
            u,
            y,
            wall === "north"
              ? -depth / 2 + front
              : r.length + depth / 2 - front,
            w,
            h,
            depth,
            color,
          );
      };
      const ceiling = (u: number) =>
        wall === "east" ? r.ceilingEast : aulaCeilingAt(r, u);
      // Narrow strips follow the source roof slope; every entrance is a real notch.
      let start = 0;
      const solid = (a: number, b: number) => {
        const count = Math.ceil((b - a) / 0.45);
        for (let i = 0; i < count; i++) {
          const l = a + ((b - a) * i) / count,
            rr = a + ((b - a) * (i + 1)) / count,
            h = ceiling((l + rr) / 2);
          put(
            (l + rr) / 2,
            h / 2,
            rr - l + 0.001,
            h,
            AULA.colors.plaster,
            walls,
          );
          put(
            (l + rr) / 2,
            0.075,
            rr - l,
            0.15,
            AULA.colors.darkOak,
            trim,
            0.045,
          );
        }
      };
      schedule.forEach((d) => {
        solid(start, d.u - d.width / 2);
        start = d.u + d.width / 2;
        const top = d.bottom + d.height,
          h = ceiling(d.u);
        put(d.u, (h + top) / 2, d.width, h - top, AULA.colors.plaster, walls);
        if (d.bottom > 0)
          put(d.u, d.bottom / 2, d.width, d.bottom, AULA.colors.plaster, walls);
        // The hatch, arch and frosted staff leaf have dedicated joinery below.
        if (d.kind !== "door") return;
        const casing = d.id === "north-service" ? 0.07 : 0.13;
        for (const s of [-1, 1])
          put(
            d.u + s * (d.width / 2 + casing / 2),
            d.bottom + d.height / 2,
            casing,
            d.height + casing,
            AULA.colors.oak,
            trim,
            0.18,
          );
        put(
          d.u,
          top + casing / 2,
          d.width + casing * 2,
          casing,
          AULA.colors.oak,
          trim,
          0.18,
        );
        if (d.id === "north-service") return;
        const n = d.double ? 2 : 1,
          leaf = d.width / n;
        for (let i = 0; i < n; i++) {
          const u = d.u - d.width / 2 + (i + 0.5) * leaf;
          put(
            u,
            d.bottom + d.height / 2,
            leaf - 0.018,
            d.height - 0.025,
            "#bd945c",
            doors,
            0.048,
          );
          for (const s of [-1, 1])
            put(
              u + s * (leaf / 2 - 0.095),
              d.bottom + d.height / 2,
              0.035,
              d.height - 0.22,
              "#a37840",
              doors,
              0.06,
            );
          for (const y of [0.12, d.height - 0.12])
            put(u, d.bottom + y, leaf - 0.16, 0.033, "#a37840", doors, 0.06);
          put(
            u + (i === 0 ? 1 : -1) * (leaf / 2 - 0.14),
            d.bottom + 1.05,
            0.026,
            0.29,
            "#c8cbc5",
            hardware,
            0.095,
          );
        }
      });
      solid(start, along);
    }
    return { walls, trim, doors, hardware };
  }, [r, cutaway]);
  return (
    <group name="Timber entrances and registered room walls">
      <FacadeBatch boxes={model.walls} />
      <FacadeBatch boxes={model.trim} surfaceMap={wood} />
      <FacadeBatch boxes={model.doors} surfaceMap={wood} />
      <FacadeBatch boxes={model.hardware} />
    </group>
  );
};

const Stage = ({
  room: r,
  wood,
  lightsOn,
  cutaway,
}: {
  room: AulaRegistration;
  wood: CanvasTexture;
  lightsOn: boolean;
  cutaway: boolean;
}) => {
  const cx = aulaStageCenter(r),
    z = AULA.stageFront,
    w = AULA.stageWidth,
    h = AULA.stageHeight,
    bottom = AULA.stageRise;
  const model = useMemo(() => {
    const oak: Box[] = [],
      wall: Box[] = [],
      black: Box[] = [],
      metal: Box[] = [],
      folds: Box[] = [];
    const left = cx - w / 2,
      right = cx + w / 2;
    // False wall and deep proscenium are inside the surveyed south envelope.
    add(
      wall,
      left / 2,
      r.ceilingWest / 2,
      z,
      left,
      r.ceilingWest,
      0.16,
      AULA.colors.plaster,
    );
    add(
      wall,
      (r.width + right) / 2,
      r.ceilingEast / 2,
      z,
      r.width - right,
      r.ceilingEast,
      0.16,
      AULA.colors.plaster,
    );
    const top = bottom + h + 0.32,
      ceil = aulaCeilingAt(r, cx);
    add(
      wall,
      cx,
      (ceil + top) / 2,
      z,
      w,
      ceil - top,
      0.16,
      AULA.colors.plaster,
    );
    for (let ring = 0; ring < 3; ring++) {
      const expansion = 0.1 * ring,
        depth = 0.22 - 0.045 * ring;
      for (const s of [-1, 1])
        add(
          oak,
          cx + s * (w / 2 + 0.055 + expansion),
          (h + bottom) / 2,
          z - 0.04 - ring * 0.025,
          0.1,
          h + bottom + 0.25 + expansion * 2,
          depth,
          ring % 2 ? "#94703c" : "#bf985b",
        );
      add(
        oak,
        cx,
        bottom + h + 0.055 + expansion,
        z - 0.04 - ring * 0.025,
        w + 0.22 + expansion * 2,
        0.1,
        depth,
        ring % 2 ? "#94703c" : "#bf985b",
      );
    }
    add(
      oak,
      r.width / 2,
      bottom / 2,
      (z + r.length) / 2,
      r.width,
      bottom,
      r.length - z,
      "#9c703f",
    );
    add(black, cx, bottom + h / 2, r.length - 0.09, w, h, 0.1, "#171a1a");
    add(
      black,
      cx,
      bottom + h + 0.02,
      (z + r.length) / 2,
      w,
      0.12,
      r.length - z,
      "#232424",
    );
    for (let i = 0; i < 56; i++)
      add(
        folds,
        left + ((i + 0.5) * w) / 56,
        bottom + h / 2,
        r.length - 0.15 - (i % 2) * 0.035,
        w / 66,
        h,
        0.07,
        i % 2 ? "#222525" : "#181c1b",
      );
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++)
        add(
          folds,
          cx + side * (w / 2 - 0.06 - i * 0.045),
          bottom + h / 2,
          z + 0.19 + (i % 2) * 0.045,
          0.055,
          h,
          0.23,
          i % 2 ? "#a6aaa2" : "#8c928b",
        );
    // Permanent warm timber relief panel: abstract proxy for the filmed artwork.
    add(oak, 1.66, 2.38, z - 0.13, 2.62, 3.7, 0.065, "#c4a46d");
    for (let i = 0; i < 17; i++)
      add(
        oak,
        1.66 + Math.sin(i * 2.7) * 0.95,
        0.85 + i * 0.18,
        z - 0.18,
        0.12,
        0.43,
        0.045,
        i % 2 ? "#b8955d" : "#d3b781",
        0,
        Math.sin(i * 1.9) * 0.8,
      );
    add(metal, cx, 4.24, z - 0.55, r.width - 1.6, 0.065, 0.065, "#b9bdb6");
    for (const x of [1.2, r.width / 2, r.width - 1.2])
      add(
        metal,
        x,
        (aulaCeilingAt(r, x) + 4.24) / 2,
        z - 0.55,
        0.012,
        aulaCeilingAt(r, x) - 4.24,
        0.012,
        "#a0a6a2",
      );
    for (let i = 0; i < 4; i++)
      add(
        metal,
        left + 0.7 + (i * (w - 1.4)) / 3,
        bottom + h - 0.055,
        z + 1.0,
        0.28,
        0.025,
        0.09,
        "#e9eadc",
      );
    for (const step of aulaStageSteps(r))
      add(
        oak,
        step.x,
        step.height / 2,
        step.z,
        step.width,
        step.height,
        step.depth,
        "#b58a54",
      );
    const landing = aulaStageLanding(r);
    add(
      oak,
      landing.x,
      bottom / 2,
      (landing.front + z) / 2,
      landing.width,
      bottom,
      z - landing.front,
      "#b58a54",
    );
    return { oak, wall, black, metal, folds };
  }, [r, cx, z, w, h, bottom]);
  return (
    <group name="South stage, timber proscenium and permanent spotlight rail">
      <FacadeBatch boxes={cutaway ? [] : model.wall} />
      <FacadeBatch
        boxes={
          cutaway
            ? model.oak.filter((b) => b.position[1] <= bottom / 2 + 0.001)
            : model.oak
        }
        surfaceMap={wood}
      />
      {!cutaway ? (
        <>
          <FacadeBatch boxes={model.black} />
          <FacadeBatch boxes={model.folds} />
          <FacadeBatch boxes={model.metal} />
        </>
      ) : null}
      <Parquet
        room={r}
        x={cx}
        z={(aulaStageLanding(r).front + r.length) / 2}
        y={bottom + 0.002}
        width={w}
        length={r.length - aulaStageLanding(r).front - 0.015}
      />
      {/* Continuous solid deck and parquet under both backstage side pockets. */}
      {[
        { x: (cx - w / 2) / 2, width: cx - w / 2 },
        { x: (cx + w / 2 + r.width) / 2, width: r.width - cx - w / 2 },
      ].map((wing, i) => (
        <Parquet
          key={`wing-${i}`}
          room={r}
          x={wing.x}
          z={(z + r.length) / 2}
          y={bottom + 0.002}
          width={wing.width}
          length={r.length - z - 0.015}
        />
      ))}
      {aulaStageSteps(r).map((step, i) => (
        <group key={i} name="Full-width timber stair tread and closed riser">
          <Parquet
            room={r}
            x={step.x}
            z={step.z}
            y={step.height + 0.002}
            width={step.width}
            length={step.depth - 0.005}
          />
          <mesh
            position={[
              step.x,
              step.height - 0.012,
              step.z - step.depth / 2 - 0.006,
            ]}
            receiveShadow
            castShadow
          >
            <boxGeometry args={[step.width, 0.033, 0.035]} />
            <meshStandardMaterial color="#c3a16b" map={wood} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {!cutaway
        ? Array.from({ length: 10 }, (_, i) => {
            const x = 1.2 + (i * (r.width - 2.4)) / 9;
            return (
              <group key={i} position={[x, 4.13, z - 0.55]}>
                <mesh rotation={[0.35, 0, 0.12 * ((i % 3) - 1)]} castShadow>
                  <cylinderGeometry args={[0.092, 0.105, 0.25, 12]} />
                  <meshStandardMaterial
                    color={i % 3 === 0 ? "#bfc4bf" : "#252b2a"}
                    roughness={0.38}
                    metalness={0.55}
                  />
                </mesh>
                <mesh position={[0, -0.116, 0.025]} rotation={[0.35, 0, 0]}>
                  <circleGeometry args={[0.078, 16]} />
                  <meshStandardMaterial
                    color="#e4dbc3"
                    emissive="#ffe2a6"
                    emissiveIntensity={lightsOn ? 0.6 : 0}
                    side={DoubleSide}
                  />
                </mesh>
                <mesh position={[0.12, 0.025, 0]}>
                  <torusGeometry args={[0.13, 0.01, 5, 12, Math.PI]} />
                  <meshStandardMaterial color="#303634" />
                </mesh>
              </group>
            );
          })
        : null}
      {lightsOn ? (
        <>
          <pointLight
            position={[cx, 2.9, z + 0.85]}
            intensity={16}
            distance={7}
            color="#fff1cf"
          />
          <pointLight
            position={[cx, 3.7, z - 0.7]}
            intensity={14}
            distance={7}
            color="#fff3d8"
          />
        </>
      ) : null}
      <GrandPiano />
    </group>
  );
};

const GrandPiano = () => {
  const body = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.7, -0.57);
    s.lineTo(0.7, -0.57);
    s.lineTo(0.7, 0.2);
    s.bezierCurveTo(0.7, 0.75, 0.1, 0.95, -0.3, 0.75);
    s.bezierCurveTo(-0.66, 0.58, -0.7, 0.15, -0.7, -0.57);
    return new ExtrudeGeometry(s, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.018,
      bevelSegments: 2,
      steps: 1,
    });
  }, []);
  useEffect(() => () => body.dispose(), [body]);
  const boxes = useMemo(() => {
    const b: Box[] = [];
    add(b, 0, 0.8, -0.68, 1.31, 0.1, 0.22, "#161d1c");
    for (let i = 0; i < 35; i++)
      add(b, (i - 17) * 0.034, 0.861, -0.69, 0.032, 0.014, 0.19, "#eee9d9");
    for (let i = 0; i < 34; i++)
      if (i % 7 !== 2 && i % 7 !== 6)
        add(b, (i - 16.5) * 0.034, 0.877, -0.64, 0.019, 0.02, 0.105, "#222725");
    for (const [a, c] of [
      [-0.58, -0.4],
      [0.58, -0.4],
      [0, 0.65],
    ])
      add(b, a, 0.36, c, 0.075, 0.7, 0.075, "#17201e");
    add(b, 0, 0.48, -1.0, 0.72, 0.1, 0.34, "#2a2b23");
    for (const a of [-0.29, 0.29])
      for (const c of [-1.12, -0.88])
        add(b, a, 0.23, c, 0.045, 0.45, 0.045, "#202824");
    add(b, -0.54, 1.11, 0.12, 0.023, 0.7, 0.023, "#343e37", 0, -0.2);
    return b;
  }, []);
  return (
    <group
      name="Grand piano, southwest of stage"
      position={[AULA.piano.x, 0, AULA.piano.z]}
      rotation={[0, AULA.piano.yaw, 0]}
    >
      <mesh
        geometry={body}
        position={[0, 0.79, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#14201c"
          metalness={0.25}
          roughness={0.24}
        />
      </mesh>
      <group position={[0.69, 0.96, 0]} rotation={[0, 0, -0.55]}>
        <mesh position={[-0.69, 0, 0.1]} castShadow>
          <boxGeometry args={[1.4, 0.035, 1.45]} />
          <meshStandardMaterial
            color="#121c19"
            roughness={0.25}
            metalness={0.3}
          />
        </mesh>
      </group>
      <FacadeBatch boxes={boxes} />
    </group>
  );
};

const NorthArea = ({
  room: r,
  wood,
  cutaway,
  lightsOn,
  serviceDoorOpen,
}: {
  room: AulaRegistration;
  wood: CanvasTexture;
  cutaway: boolean;
  lightsOn: boolean;
  serviceDoorOpen: number;
}) => {
  const model = useMemo(() => {
    const woodBoxes: Box[] = [];
    if (!cutaway) {
      add(
        woodBoxes,
        r.width / 2,
        r.balcony - 0.09,
        0.8,
        r.width,
        0.18,
        AULA.balconyDepth,
        "#a6824d",
      );
      add(
        woodBoxes,
        r.width / 2,
        r.balcony + 1.035,
        AULA.balconyDepth,
        r.width,
        0.11,
        0.28,
        "#a5824e",
      );
      add(
        woodBoxes,
        r.width / 2,
        r.balcony + 0.1,
        AULA.balconyDepth,
        r.width,
        0.16,
        0.07,
        "#967344",
      );
      // User-confirmed heavy horizontal timber boards, with occasional bay joints.
      const bays = 5,
        pitch = r.width / bays;
      for (let bay = 0; bay < bays; bay++)
        for (const y of [0.2, 0.49, 0.78])
          add(
            woodBoxes,
            (bay + 0.5) * pitch,
            r.balcony + y,
            AULA.balconyDepth + 0.015,
            pitch - 0.018,
            0.245,
            0.095,
            "#be9862",
          );
      for (let i = 0; i <= bays; i++)
        add(
          woodBoxes,
          Math.max(0.055, Math.min(r.width - 0.055, i * pitch)),
          r.balcony + 0.51,
          AULA.balconyDepth - 0.025,
          0.105,
          1.01,
          0.135,
          "#9d7849",
        );
      // In-envelope circulation stub: joins existing north upper corridor outside the Aula, no new exterior volume.
      add(
        woodBoxes,
        r.width + 1.3,
        r.balcony - 0.09,
        -1.35,
        2.6,
        0.18,
        5.9,
        "#ac9877",
      );
    }
    return { woodBoxes };
  }, [r, cutaway]);
  return (
    <group name="North dining/service end and indoor balcony">
      <AulaServiceArea
        room={r}
        wood={wood}
        cutaway={cutaway}
        lightsOn={lightsOn}
        serviceDoorOpen={serviceDoorOpen}
      />
      <FacadeBatch boxes={model.woodBoxes} surfaceMap={wood} />
      {!cutaway ? (
        <Parquet
          room={r}
          width={r.width - 0.08}
          length={1.56}
          z={0.8}
          y={r.balcony}
        />
      ) : null}
    </group>
  );
};

const Ceiling = ({
  room: r,
  wood,
}: {
  room: AulaRegistration;
  wood: CanvasTexture;
}) => {
  const boxes = useMemo(() => {
    const b: Box[] = [],
      slope = Math.atan2(r.ceilingEast - r.ceilingWest, r.width),
      cols = 8,
      rows = 12;
    for (let x = 0; x < cols; x++)
      for (let z = 0; z < rows; z++) {
        const u = ((x + 0.5) * r.width) / cols,
          v = ((z + 0.5) * r.length) / rows;
        add(
          b,
          u,
          aulaCeilingAt(r, u),
          v,
          r.width / cols - 0.018,
          0.07,
          r.length / rows - 0.018,
          "#f0e2c4",
          0,
          slope,
        );
      }
    return b;
  }, [r]);
  return (
    <group name="Timber ceiling panels following retained roof slope">
      <FacadeBatch boxes={boxes} surfaceMap={wood} />
      {[r.width * 0.27, r.width * 0.73].map((x) =>
        [3.0, 7.0, 11.0, 14.4].map((z) => (
          <group key={`${x}-${z}`}>
            <mesh position={[x, aulaCeilingAt(r, x) - 0.37, z]}>
              <boxGeometry args={[0.12, 0.055, 2.05]} />
              <meshStandardMaterial
                color="#f0eddd"
                emissive="#fff5da"
                emissiveIntensity={0.5}
              />
            </mesh>
            {[-0.7, 0.7].map((d) => (
              <mesh key={d} position={[x, aulaCeilingAt(r, x) - 0.18, z + d]}>
                <boxGeometry args={[0.009, 0.35, 0.009]} />
                <meshStandardMaterial color="#a4ada8" />
              </mesh>
            ))}
          </group>
        )),
      )}
    </group>
  );
};

/** One positioned model reused by standalone inspections AND the full school.
 * Temporary event monitor/decorations/people are deliberately absent. */
/** Same balcony, upper door and landing geometry, isolated for floor inspection. */
export const AulaUpperLevel = ({ data }: { data: NeighborhoodData }) => {
  const r = useMemo(() => aulaRegistration(data), [data]);
  const wood = useMemo(() => woodTexture(), []);
  useEffect(() => () => wood.dispose(), [wood]);
  const q = useMemo(() => horizontalBasisRotation(r.east, r.south), [r]);
  return (
    <group
      name="Shared Aula balcony and upper corridor landing"
      position={r.origin}
      quaternion={q}
    >
      <WallsAndDoors room={r} cutaway={false} wood={wood} />
      <NorthArea
        room={r}
        wood={wood}
        cutaway={false}
        lightsOn={false}
        serviceDoorOpen={0}
      />
    </group>
  );
};

export const AulaInterior = ({
  data,
  cutaway = false,
  lightsOn = false,
  serviceDoorOpen = 1,
}: {
  data: NeighborhoodData;
  cutaway?: boolean;
  lightsOn?: boolean;
  serviceDoorOpen?: number;
}) => {
  const r = useMemo(() => aulaRegistration(data), [data]);
  const wood = useMemo(() => woodTexture(), []);
  const q = useMemo(() => horizontalBasisRotation(r.east, r.south), [r]);
  const audience = useMemo(() => aulaAudience(r), [r]),
    dining = useMemo(() => aulaDining(r), [r]);
  const tables = useMemo(() => {
    const b: Box[] = [];
    dining.tables.forEach((t) => {
      add(b, t.x, 0.746, t.z, t.width, 0.045, t.length, "#c7ae7a", t.yaw);
      for (const a of [-1, 1])
        for (const c of [-1, 1]) {
          const x = a * (t.width / 2 - 0.1),
            z = c * (t.length / 2 - 0.16);
          add(
            b,
            t.x + x * Math.cos(t.yaw) + z * Math.sin(t.yaw),
            0.36,
            t.z - x * Math.sin(t.yaw) + z * Math.cos(t.yaw),
            0.045,
            0.72,
            0.045,
            "#87948e",
            t.yaw,
          );
        }
    });
    return b;
  }, [dining]);
  useEffect(() => () => wood.dispose(), [wood]);
  return (
    <group
      name="Aula permanent interior — west hall, 2025 first prototype"
      position={r.origin}
      quaternion={q}
    >
      <mesh position={[r.width / 2, -0.08, r.length / 2]} receiveShadow>
        <boxGeometry args={[r.width, 0.16, r.length]} />
        <meshStandardMaterial color="#8e7654" />
      </mesh>
      <Parquet room={r} />
      <WallsAndDoors room={r} cutaway={cutaway} wood={wood} />
      <Stage room={r} wood={wood} lightsOn={lightsOn} cutaway={cutaway} />
      <AulaChairs placements={audience} />
      <group name="Six dining tables, six chairs each">
        <FacadeBatch boxes={tables} surfaceMap={wood} />
        <AulaChairs placements={dining.chairs} />
      </group>
      <NorthArea
        room={r}
        wood={wood}
        cutaway={cutaway}
        lightsOn={lightsOn}
        serviceDoorOpen={serviceDoorOpen}
      />
      <ServiceTrolley room={r} />
      <ServiceTrayRack />
      {!cutaway ? <Ceiling room={r} wood={wood} /> : null}
      {!cutaway ? (
        <group
          name="East wall clock"
          position={[r.width - 0.035, 3.85, 13.2]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.245, 0.245, 0.035, 32]} />
            <meshStandardMaterial
              color="#8c9991"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <circleGeometry args={[0.217, 32]} />
            <meshStandardMaterial color="#eee9d8" />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh
              key={i}
              position={[
                Math.sin((i * Math.PI) / 6) * 0.188,
                Math.cos((i * Math.PI) / 6) * 0.188,
                0.026,
              ]}
              rotation={[0, 0, (-i * Math.PI) / 6]}
            >
              <boxGeometry args={[0.009, 0.028, 0.004]} />
              <meshStandardMaterial color="#48554e" />
            </mesh>
          ))}
          <mesh position={[0.053, 0.035, 0.03]} rotation={[0, 0, -0.95]}>
            <boxGeometry args={[0.015, 0.145, 0.008]} />
            <meshStandardMaterial color="#334139" />
          </mesh>
          <mesh position={[-0.024, 0.071, 0.032]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.012, 0.17, 0.009]} />
            <meshStandardMaterial color="#334139" />
          </mesh>
        </group>
      ) : null}
      {lightsOn
        ? [3.5, 8, 12.5].map((z) => (
            <pointLight
              key={z}
              position={[r.width * 0.53, 4.55, z]}
              intensity={42}
              distance={14}
              decay={2}
              color="#fff0d4"
            />
          ))
        : null}
    </group>
  );
};
