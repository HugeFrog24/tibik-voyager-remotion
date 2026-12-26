import { SchoolChairs } from "./SchoolChairs";
import { ClassroomOfficeChair } from "./ClassroomOfficeChair";
import { ClassroomStationery } from "./ClassroomStationery";
import { ClassroomClawd } from "./ClassroomClawd";
import { ClassroomCapeStudent } from "./ClassroomCapeStudent";
import {
  CLASSROOM_CAPE_STUDENT,
  classroomCapeStudentHeadYaw,
} from "./classroomCapeStudentLayout";
import { CLASSROOM_CLAWD } from "./classroomClawdLayout";
import { SchoolWallClock } from "./SchoolWallClock";
import { ClassroomTeachingTools } from "./ClassroomTeachingTools";
import { horizontalBasisRotation } from "./sceneGeometry";
import { appendBox } from "./boxLayout";
import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  ExtrudeGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  DoubleSide,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes.ts";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import { BrailleTypewriter } from "./BrailleTypewriter";
import { MIRROR_MATERIAL } from "./glassMaterials";
import { Clerestory } from "./SchoolRoofs";
import { SCHOOL_CLERESTORIES } from "./schoolRoofLayout";
import {
  CLASSROOM as C,
  CLASSROOM_CHAIR,
  classroomBayAt,
  classroomBoardZ,
  classroomCeilingQuads,
  classroomCeilingAt,
  classroomDesks,
  classroomDoors,
  classroomDoorHardware,
  classroomRegistration,
  classroomStorage,
  classroomSink,
  classroomWallClock,
  classroomSouthJoinery,
  classroomClerestoryClip,
  type ClassroomRegistration,
} from "./classroomLayout";

type Box = FacadeBox & { rotationY?: number; rotationZ?: number };
const add = appendBox;

/** Local generated material maps contain no video pixels or personal content. */
const useSurface = (kind: "floor" | "wood") => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!,
      pixels = ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const hash = ((((x * 73856093) ^ (y * 19349663)) >>> 0) % 101) / 100;
        const v =
          kind === "floor"
            ? 199 + hash * 31 + Math.sin(x * 0.17 + y * 0.09) * 6
            : 208 +
              hash * 10 +
              Math.sin(x * 0.3 + Math.sin(y * 0.025) * 2) * 17;
        const i = (y * 256 + x) * 4;
        pixels.data[i] = v;
        pixels.data[i + 1] = v;
        pixels.data[i + 2] = v;
        pixels.data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(kind === "floor" ? 6 : 1, kind === "floor" ? 5 : 1);
    t.anisotropy = 4;
    return t;
  }, [kind]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
};

const RoomDoor = ({
  r,
  wall,
}: {
  r: ClassroomRegistration;
  wall: "east" | "west";
}) => {
  const d = classroomDoors(r).find((v) => v.wall === wall)!,
    sign = wall === "east" ? -1 : 1;
  const x = wall === "east" ? r.width : 0,
    boxes: Box[] = [];
  add(
    boxes,
    x + sign * 0.012,
    d.height / 2,
    d.center,
    0.047,
    d.height,
    d.width,
    C.colors.blue,
  );
  for (const s of [-1, 1])
    add(
      boxes,
      x + sign * 0.04,
      d.height / 2,
      d.center + s * (d.width / 2 + 0.028),
      0.1,
      d.height + 0.075,
      0.055,
      "#4d528b",
    );
  add(
    boxes,
    x + sign * 0.04,
    d.height + 0.026,
    d.center,
    0.1,
    0.055,
    d.width + 0.11,
    "#4d528b",
  );
  const { handleZ, hingeZ } = classroomDoorHardware(r, wall);
  add(boxes, x + sign * 0.072, 0.99, handleZ, 0.025, 0.17, 0.045, "#bbc2ba");
  add(
    boxes,
    x + sign * 0.108,
    1.04,
    handleZ + sign * 0.045,
    0.04,
    0.027,
    0.12,
    "#d3d4c3",
  );
  for (const y of [0.23, 1.85])
    add(boxes, x + sign * 0.061, y, hingeZ, 0.033, 0.08, 0.028, "#989e96");
  return (
    <group name={d.id}>
      <FacadeBatch boxes={boxes} />
    </group>
  );
};

const Partitions = ({
  r,
  cutaway,
}: {
  r: ClassroomRegistration;
  cutaway: boolean;
}) => {
  const geometries = useMemo(
    () =>
      classroomDoors(r).map((door) => {
        const x = door.wall === "west" ? 0 : r.width;
        const step = classroomBayAt(r, x),
          eps = 0.00001;
        const shape = new Shape();
        // Door is a real opening through the partition, not a painted rectangle.
        const a = -door.center - door.width / 2,
          b = -door.center + door.width / 2;
        shape.moveTo(0, 0);
        shape.lineTo(b, 0);
        shape.lineTo(b, door.height);
        shape.lineTo(a, door.height);
        shape.lineTo(a, 0);
        shape.lineTo(-r.depth, 0);
        shape.lineTo(-r.depth, classroomCeilingAt(r, r.depth, x));
        shape.lineTo(-step, classroomCeilingAt(r, step + eps, x));
        shape.lineTo(-step, classroomCeilingAt(r, step - eps, x));
        shape.lineTo(0, classroomCeilingAt(r, 0, x));
        shape.closePath();
        return {
          wall: door.wall,
          geometry: new ExtrudeGeometry(shape, {
            depth: 0.12,
            bevelEnabled: false,
          }),
        };
      }),
    [r],
  );
  useEffect(
    () => () => geometries.forEach((g) => g.geometry.dispose()),
    [geometries],
  );
  return (
    <group name="Classroom partitions with clear doorway apertures">
      {geometries
        .filter((g) => !cutaway || g.wall === "west")
        .map((g) => (
          <mesh
            key={g.wall}
            position={[g.wall === "west" ? -0.12 : r.width, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            geometry={g.geometry}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={C.colors.wall}
              roughness={0.9}
              side={DoubleSide}
            />
          </mesh>
        ))}
    </group>
  );
};

const RoomFloor = ({ r }: { r: ClassroomRegistration }) => {
  const floorMap = useSurface("floor");
  return (
    <mesh position={[r.width / 2, -0.035, r.depth / 2]} receiveShadow>
      <boxGeometry args={[r.width, 0.07, r.depth]} />
      <meshStandardMaterial
        color={C.colors.floor}
        map={floorMap}
        roughness={0.75}
      />
    </mesh>
  );
};

const ClassroomBlinds = ({ r }: { r: ClassroomRegistration }) => {
  const b: Box[] = [];
  for (const win of r.windows) {
    const { x, bottom: y, width: w, height: h } = win,
      d = r.depth;
    // Inside accessories are separate from the shared, exact external joinery.
    add(b, x, y - 0.045, d - 0.045, w, 0.055, 0.27, "#d9ddd4");
    add(b, x, y + h + 0.09, d - 0.03, w + 0.055, 0.12, 0.13, "#798e9c");
    for (let i = 0; i < 19; i++)
      add(
        b,
        x,
        y + h - 0.035 - i * 0.073,
        d + 0.05,
        w - 0.09,
        0.028,
        0.052,
        i % 3 ? "#768eaa" : "#627e9a",
      );
    add(
      b,
      x + w * 0.46,
      y + h * 0.63,
      d - 0.09,
      0.009,
      h * 0.72,
      0.009,
      "#d7d9ca",
    );
  }
  return (
    <group name="Classroom blue blind slats and interior sills">
      <FacadeBatch boxes={b} />
    </group>
  );
};

const ClassroomSink = ({ time }: { time?: Date }) => {
  const placement = classroomSink(),
    s = { ...placement, x: placement.localX, z: placement.localZ };
  const bowl = useMemo(() => {
    const geometry = new BufferGeometry(),
      vertices: number[] = [],
      indices: number[] = [],
      N = 48;
    const rings = [
      { a: 0.24, b: 0.3, y: 0 },
      { a: 0.185, b: 0.235, y: 0 },
      { a: 0.155, b: 0.195, y: -0.09 },
      { a: 0.045, b: 0.045, y: -0.155 },
      { a: 0.19, b: 0.25, y: -0.18 },
      { a: 0.24, b: 0.3, y: 0 },
    ];
    for (const ring of rings)
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2,
          c = Math.cos(t),
          v = Math.sin(t);
        vertices.push(
          ring.a * Math.sign(c) * Math.sqrt(Math.abs(c)),
          ring.y,
          ring.b * Math.sign(v) * Math.sqrt(Math.abs(v)),
        );
      }
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < N; i++) {
        const a = j * N + i,
          b = j * N + ((i + 1) % N),
          c = (j + 1) * N + i,
          d = (j + 1) * N + ((i + 1) % N);
        indices.push(a, c, b, b, c, d);
      }
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  useEffect(() => () => bowl.dispose(), [bowl]);
  const faucet = useMemo(
    () =>
      new CatmullRomCurve3(
        [
          [0.09, 0.84, s.z],
          [0.09, 1.015, s.z],
          [0.15, 1.065, s.z],
          [0.27, 1.05, s.z],
          [0.3, 0.99, s.z],
        ].map((p) => new Vector3(...p)),
      ),
    [s.z],
  );
  const trap = useMemo(
    () =>
      new CatmullRomCurve3(
        [
          [s.x, 0.68, s.z],
          [s.x, 0.48, s.z],
          [0.245, 0.405, s.z],
          [0.155, 0.43, s.z],
          [0.135, 0.53, s.z],
          [0.025, 0.53, s.z],
        ].map((p) => new Vector3(...p)),
      ),
    [s.x, s.z],
  );
  const boxes: Box[] = [];
  add(
    boxes,
    0.025,
    s.mirrorBottom + s.mirrorHeight / 2,
    s.z,
    0.03,
    s.mirrorHeight + 0.055,
    s.mirrorWidth + 0.055,
    "#b9c5c1",
  );
  add(boxes, 0.035, 0.76, s.z, 0.07, 0.12, 0.44, "#e0e1d7");
  return (
    <group
      name="Northwest washbasin faucet exposed siphon and mirror"
      position={[placement.groupX, 0, 0]}
      rotation={[0, placement.yaw, 0]}
    >
      <FacadeBatch boxes={boxes} />
      <mesh
        geometry={bowl}
        position={[s.x, s.rimHeight, s.z]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#f0f0e2"
          roughness={0.16}
          metalness={0}
          clearcoat={0.6}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[s.x, 0.679, s.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.044, 24]} />
        <meshStandardMaterial
          color="#9ba5a1"
          roughness={0.21}
          metalness={0.9}
        />
      </mesh>
      <mesh position={[s.x, 0.68, s.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.014, 16]} />
        <meshStandardMaterial color="#37423d" />
      </mesh>
      <mesh castShadow>
        <tubeGeometry args={[faucet, 28, 0.014, 10, false]} />
        <meshStandardMaterial
          color="#bcc9c4"
          metalness={0.93}
          roughness={0.17}
        />
      </mesh>
      <mesh castShadow>
        <tubeGeometry args={[trap, 32, 0.021, 10, false]} />
        <meshStandardMaterial
          color="#a6b5b0"
          metalness={0.9}
          roughness={0.23}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[0.09, 0.88, s.z + side * 0.075]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.045, 12]} />
            <meshStandardMaterial
              color="#bac8c1"
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.015, side * 0.025]}>
            <sphereGeometry args={[0.009, 8, 6]} />
            <meshStandardMaterial color={side < 0 ? "#4d74a4" : "#b84d41"} />
          </mesh>
        </group>
      ))}
      <mesh
        position={[0.043, s.mirrorBottom + s.mirrorHeight / 2, s.z]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[s.mirrorWidth, s.mirrorHeight]} />
        <meshPhysicalMaterial {...MIRROR_MATERIAL} />
      </mesh>
      <group
        name="Round analog clock above classroom washbasin mirror"
        position={[...classroomWallClock().center]}
        rotation={[0, classroomWallClock().yaw, 0]}
        scale={classroomWallClock().diameter / 0.49}
      >
        <SchoolWallClock time={time} />
      </group>
    </group>
  );
};

const ClassroomCeiling = ({
  r,
  cutaway,
  lightsOn,
}: {
  r: ClassroomRegistration;
  cutaway: boolean;
  lightsOn: boolean;
}) => {
  const surfaces = useMemo(
    () =>
      classroomCeilingQuads(r).map((quad) => {
        const geometry = new BufferGeometry();
        geometry.setAttribute(
          "position",
          new Float32BufferAttribute(
            [0, 1, 2, 0, 2, 3].flatMap((i) => quad.vertices[i]),
            3,
          ),
        );
        geometry.computeVertexNormals();
        return { kind: quad.kind, geometry };
      }),
    [r],
  );
  useEffect(
    () => () => surfaces.forEach((s) => s.geometry.dispose()),
    [surfaces],
  );
  return (
    <group name="Shared classroom ceiling and fluorescent fixtures">
      {!cutaway
        ? surfaces.map((s) => (
            <mesh
              key={s.kind}
              name={
                s.kind === "low"
                  ? "Lower north entrance bay ceiling"
                  : "High raked classroom ceiling"
              }
              geometry={s.geometry}
              receiveShadow
              castShadow
            >
              <meshStandardMaterial
                color={C.colors.ceiling}
                side={DoubleSide}
                roughness={0.93}
              />
            </mesh>
          ))
        : null}
      {!cutaway
        ? [1.1, 2.7, 4.35].map((offset, i) => {
            const z = classroomBayAt(r) + offset - 0.14;
            const y = classroomCeilingAt(r, z) - 0.13;
            return (
              <group key={i} name="Fluorescent trough row">
                {[1.95, 4.95].map((x) => (
                  <group key={x} position={[x, y, z]}>
                    <mesh>
                      <boxGeometry args={[2.52, 0.12, 0.19]} />
                      <meshStandardMaterial color="#b9c1b9" />
                    </mesh>
                    {[-1, 1].map((s) => (
                      <mesh
                        key={s}
                        position={[0, -0.067, s * 0.045]}
                        rotation={[0, 0, Math.PI / 2]}
                      >
                        <cylinderGeometry args={[0.018, 0.018, 2.39, 10]} />
                        <meshStandardMaterial
                          color="#f6f7e9"
                          emissive="#fff6d8"
                          emissiveIntensity={lightsOn ? 1.1 : 0}
                        />
                      </mesh>
                    ))}
                    {lightsOn ? (
                      <pointLight
                        position={[0, -0.18, 0]}
                        intensity={3.5}
                        distance={5}
                        decay={2}
                        color="#fff6dd"
                      />
                    ) : null}
                    {Array.from({ length: 17 }, (_, j) => (
                      <mesh key={j} position={[-1.2 + j * 0.15, -0.075, 0]}>
                        <boxGeometry args={[0.012, 0.025, 0.2]} />
                        <meshStandardMaterial color="#c7cdc5" />
                      </mesh>
                    ))}
                  </group>
                ))}
              </group>
            );
          })
        : null}
    </group>
  );
};

const RoomShell = ({
  r,
  cutaway,
}: {
  r: ClassroomRegistration;
  cutaway: boolean;
}) => {
  const b: Box[] = [],
    frames: Box[] = [],
    glass: Box[] = [];
  const { width: w, depth: d } = r,
    southH = r.ceilingSouth;
  // North wall is now beyond the open lower-ceiling bay, not under clerestory.
  add(
    b,
    w / 2,
    r.ceilingNorth / 2,
    -0.07,
    w + 0.14,
    r.ceilingNorth,
    0.14,
    C.colors.wall,
  );
  if (!cutaway) {
    let start = 0;
    for (const win of r.windows) {
      const a = Math.max(0, win.x - win.width / 2),
        end = Math.min(w, win.x + win.width / 2);
      if (a > start)
        add(
          b,
          (a + start) / 2,
          southH / 2,
          d + C.inset / 2,
          a - start,
          southH,
          C.inset,
          C.colors.wall,
        );
      add(
        b,
        (a + end) / 2,
        win.bottom / 2,
        d + C.inset / 2,
        end - a,
        win.bottom,
        C.inset,
        C.colors.wall,
      );
      const top = win.bottom + win.height;
      add(
        b,
        (a + end) / 2,
        (top + southH) / 2,
        d + C.inset / 2,
        end - a,
        southH - top,
        C.inset,
        C.colors.wall,
      );
      start = end;
    }
    if (start < w)
      add(
        b,
        (start + w) / 2,
        southH / 2,
        d + C.inset / 2,
        w - start,
        southH,
        C.inset,
        C.colors.wall,
      );
  }
  const joinery = classroomSouthJoinery(r);
  frames.push(...joinery.frames, ...joinery.details);
  glass.push(...joinery.glass);
  add(b, w / 2, 0.055, 0.018, w, 0.11, 0.035, C.colors.skirting);
  if (!cutaway)
    add(b, w / 2, 0.055, d - 0.018, w, 0.11, 0.035, C.colors.skirting);
  return (
    <group name="Registered classroom shell">
      <RoomFloor r={r} />
      <FacadeBatch boxes={b} />
      <FacadeBatch boxes={frames} />
      <FacadeBatch boxes={glass} glass />
      <Partitions r={r} cutaway={cutaway} />
      <RoomDoor r={r} wall="west" />
      <RoomDoor r={r} wall="east" />
    </group>
  );
};

const Chalkboard = ({ r }: { r: ClassroomRegistration }) => {
  const b: Box[] = [],
    z = 2.2,
    bottom = 0.88,
    h = 1.38,
    width = 2.68;
  add(b, 0.055, bottom + h / 2, z, 0.08, h + 0.1, width + 0.1, "#a8b1a6");
  for (const s of [-1, 1]) {
    add(
      b,
      0.106,
      bottom + h / 2,
      z + s * (width / 4 + 0.008),
      0.022,
      h,
      width / 2 - 0.028,
      C.colors.board,
    );
    add(
      b,
      0.125,
      bottom + h / 2,
      z + s * (width / 2 + 0.01),
      0.035,
      h + 0.075,
      0.038,
      "#c7c9b9",
    );
    add(
      b,
      0.125,
      bottom + h / 2 + (s * h) / 2,
      z,
      0.035,
      0.035,
      width,
      "#c7c9b9",
    );
  }
  add(b, 0.125, bottom + h / 2, z, 0.04, h, 0.034, "#aeb4a7");
  // Shallow, bottom-mounted U tray: base, raised front lip and end caps.
  add(b, 0.185, bottom - 0.045, z, 0.14, 0.025, width + 0.18, "#c1c6b6");
  add(b, 0.25, bottom - 0.019, z, 0.012, 0.04, width + 0.18, "#a4afa8");
  for (const side of [-1, 1])
    add(
      b,
      0.185,
      bottom - 0.019,
      z + (side * (width + 0.168)) / 2,
      0.14,
      0.04,
      0.012,
      "#a4afa8",
    );
  add(b, 0.23, bottom - 0.16, z + 0.73, 0.31, 0.16, 0.29, "#a6ada2");
  // Screen remains rolled up, as seen in the west-wall clip.
  add(b, 0.17, bottom + h + 0.18, z, 0.21, 0.15, width + 0.38, "#dfdfd1");
  add(b, 0.25, bottom + h + 0.1, z, 0.018, 0.12, 0.044, "#d3d5c9");
  // Visible white trunking, Schuko sockets and switch plates north of board.
  add(b, 0.045, 1.34, 0.4, 0.06, 0.07, 0.69, "#d9d9c8");
  for (const u of [0.15, 0.28, 0.48, 0.61])
    add(b, 0.082, 1.34, u, 0.055, 0.13, 0.105, "#ebe9da");
  add(b, 0.044, 2.06, 0.08, 0.052, 1.48, 0.055, "#dfdfd0");
  const outlets = [0.48, 0.61];
  return (
    <group
      name="West paired chalkboard and rolled screen"
      position={[0, 0, classroomBoardZ(r) - 2.2]}
    >
      <FacadeBatch boxes={b} />
      <mesh
        name="Yellow chalkboard sponge resting in tray"
        position={[0.18, bottom - 0.01, z - 0.85]}
      >
        <boxGeometry args={[0.085, 0.045, 0.14]} />
        <meshStandardMaterial color="#e4c343" roughness={1} />
      </mesh>
      {outlets.map((u) => (
        <mesh
          key={u}
          position={[0.114, 1.34, u]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <circleGeometry args={[0.031, 14]} />
          <meshStandardMaterial color="#a6aaa0" />
        </mesh>
      ))}
      {/* A small neutral chalk trace, not the temporary France lesson/overlay. */}
      <FacadeRail
        a={[0.124, 1.69, 2.8]}
        b={[0.124, 1.7, 2.4]}
        color="#adc5b0"
        radius={0.002}
      />
    </group>
  );
};

const Storage = ({ r }: { r: ClassroomRegistration }) => {
  const s = classroomStorage(r),
    wood = useSurface("wood"),
    b: Box[] = [],
    hardware: Box[] = [],
    glass: Box[] = [];
  const module = s.width / 3;
  for (let i = 0; i < 3; i++) {
    const a = s.z + i * module,
      end = a + module,
      center = (a + end) / 2;
    add(
      b,
      s.x,
      s.height / 2,
      a + 0.018,
      s.depth,
      s.height,
      0.036,
      C.colors.wood,
    );
    add(
      b,
      s.x,
      s.height / 2,
      end - 0.018,
      s.depth,
      s.height,
      0.036,
      C.colors.wood,
    );
    add(
      b,
      r.width - 0.075,
      s.height / 2,
      center,
      0.035,
      s.height,
      module - 0.04,
      "#bda079",
    );
    for (const y of [0.07, 0.78, 1.28, 1.76, 2.15])
      add(b, s.x, y, center, s.depth, 0.033, module - 0.035, "#c6a06d");
    if (i === 0) {
      for (const sign of [-1, 1])
        add(
          b,
          s.x - s.depth / 2 - 0.015,
          0.39,
          center + (sign * module) / 4,
          0.025,
          0.72,
          module / 2 - 0.014,
          "#bd945f",
        );
      // Generic radio and binders, visible shelf equipment, no branding/text.
      add(hardware, s.x - 0.02, 1.43, center, 0.25, 0.23, 0.43, "#a6aaa6");
      for (const sign of [-1, 1])
        add(
          hardware,
          s.x - 0.161,
          1.43,
          center + sign * 0.145,
          0.01,
          0.14,
          0.12,
          "#535b57",
        );
      for (let j = 0; j < 4; j++)
        add(
          hardware,
          s.x - 0.07,
          0.94,
          end - 0.1 - j * 0.07,
          0.23,
          0.28,
          0.058,
          "#a84334",
        );
      add(hardware, s.x - 0.07, 1.8, a + 0.25, 0.13, 0.035, 0.16, "#8a8067");
      add(hardware, s.x - 0.07, 1.93, a + 0.25, 0.06, 0.24, 0.055, "#c5b88b");
    } else if (i === 1) {
      for (const sign of [-1, 1]) {
        const c = center + (sign * module) / 4,
          ww = module / 2 - 0.024;
        for (const edge of [-1, 1]) {
          add(
            b,
            s.x - s.depth / 2 - 0.024,
            1.1 + edge * 1.025,
            c,
            0.045,
            0.055,
            ww,
            C.colors.wood,
          );
          add(
            b,
            s.x - s.depth / 2 - 0.024,
            1.1,
            c + edge * (ww / 2 - 0.022),
            0.045,
            2.08,
            0.044,
            C.colors.wood,
          );
        }
        add(
          glass,
          s.x - s.depth / 2 - 0.009,
          1.1,
          c,
          0.008,
          1.98,
          ww - 0.09,
          "#83928b",
        );
        add(
          hardware,
          s.x - s.depth / 2 - 0.065,
          0.95,
          c - sign * ww * 0.37,
          0.026,
          0.035,
          0.035,
          "#6b7369",
        );
      }
      for (let j = 0; j < 7; j++)
        add(
          hardware,
          s.x - 0.02,
          0.24 + j * 0.19,
          center,
          0.35,
          0.035,
          module * 0.7,
          "#676c63",
        );
    } else {
      for (const sign of [-1, 1]) {
        add(
          b,
          s.x - s.depth / 2 - 0.02,
          1.1,
          center + (sign * module) / 4,
          0.035,
          2.1,
          module / 2 - 0.014,
          C.colors.wood,
        );
        add(
          hardware,
          s.x - s.depth / 2 - 0.054,
          0.95,
          center + sign * 0.045,
          0.022,
          0.035,
          0.035,
          "#72766b",
        );
      }
    }
  }
  return (
    <group name="East open shelves glazed tray cabinet and cupboard">
      <FacadeBatch boxes={b} surfaceMap={wood} />
      <FacadeBatch boxes={hardware} />
      <FacadeBatch boxes={glass} glass />
    </group>
  );
};

const TaskLamp = ({ equipment = false }: { equipment?: boolean }) => {
  return (
    <group name="Articulated task lamp" position={[0, 0.77, -0.32]}>
      <mesh position={[0.1, 0, 0]}>
        <boxGeometry args={[0.24, 0.035, 0.16]} />
        <meshStandardMaterial color="#454e4b" />
      </mesh>
      <FacadeRail
        a={[0.1, 0, 0]}
        b={[0.2, 0.3, 0]}
        color="#525d59"
        radius={0.014}
      />
      <FacadeRail
        a={[0.2, 0.3, 0]}
        b={[-0.05, 0.53, 0.18]}
        color="#525d59"
        radius={0.014}
      />
      <mesh position={[-0.05, 0.53, 0.18]} rotation={[0.05, 0, 0]}>
        <boxGeometry args={[0.13, 0.043, equipment ? 0.3 : 0.63]} />
        <meshStandardMaterial color="#303936" />
      </mesh>
      <mesh position={[-0.05, 0.505, 0.18]}>
        <boxGeometry args={[0.1, 0.009, equipment ? 0.25 : 0.57]} />
        <meshStandardMaterial
          color="#ecebce"
          emissive="#ffffd1"
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
};

const Desk = ({
  desk,
  lookTarget,
  room,
  teaching,
}: {
  desk: ReturnType<typeof classroomDesks>[number];
  lookTarget: readonly [number, number];
  room: ClassroomRegistration;
  teaching: boolean;
}) => {
  const b: Box[] = [],
    { depth: d, width: w } = desk,
    seatX =
      desk.id === CLASSROOM_CLAWD.deskId
        ? CLASSROOM_CLAWD.seatOffset
        : desk.id === CLASSROOM_CAPE_STUDENT.deskId
          ? CLASSROOM_CAPE_STUDENT.seatOffset
          : desk.kind === "teacher"
            ? CLASSROOM_CHAIR.teacherSeatOffset
            : CLASSROOM_CHAIR.seatOffset;
  add(b, 0, 0.745, 0, d, 0.038, w, C.colors.desktop);
  add(b, 0.01, 0.69, 0, d - 0.07, 0.05, w - 0.06, "#818d85");
  for (const sign of [-1, 1]) {
    add(
      b,
      0.02,
      0.025,
      sign * (w / 2 - 0.105),
      d + 0.04,
      0.05,
      0.055,
      "#8a9590",
    );
    add(b, -0.12, 0.41, sign * (w / 2 - 0.105), 0.047, 0.54, 0.046, "#a5aca5");
    add(b, -0.13, 0.49, sign * (w / 2 - 0.105), 0.06, 0.25, 0.062, "#87958c");
    add(
      b,
      -0.04,
      0.6,
      sign * (w / 2 - 0.055),
      d - 0.1,
      0.025,
      0.018,
      "#a3aba2",
    );
  }
  add(b, -0.03, 0.565, 0, d - 0.12, 0.022, w - 0.12, "#b7bdb0");
  add(b, -d / 2 + 0.035, 0.605, 0, 0.024, 0.08, w - 0.12, "#9aa49a");
  const chair = desk.kind !== "equipment";
  const chairs = useMemo(
    () => [
      {
        x: seatX,
        z:
          desk.id === CLASSROOM_CAPE_STUDENT.deskId
            ? CLASSROOM_CAPE_STUDENT.seatSide
            : 0,
        yaw: -Math.PI / 2,
        id: desk.id,
      },
    ],
    [seatX, desk.id],
  );
  return (
    <group
      position={[desk.x, 0, desk.z]}
      rotation={[0, desk.yaw, 0]}
      name={`Classroom desk ${desk.id}`}
    >
      <FacadeBatch boxes={b} />
      {[-1, 1].map((sign) => (
        <FacadeRail
          key={sign}
          a={[0.24, 0.05, sign * (w / 2 - 0.105)]}
          b={[-0.13, 0.66, sign * (w / 2 - 0.105)]}
          color="#8d9890"
          radius={0.017}
        />
      ))}
      {desk.kind === "teacher" ? (
        <group position={[seatX, 0, 0]}>
          <ClassroomOfficeChair />
        </group>
      ) : chair ? (
        <SchoolChairs placements={chairs} />
      ) : null}
      {desk.lamp ? <TaskLamp equipment={desk.kind === "equipment"} /> : null}
      {desk.kind === "braille" ? <BrailleTypewriter /> : null}
      <ClassroomStationery desk={desk} />
      {desk.id === CLASSROOM_CLAWD.deskId ? (
        <ClassroomClawd room={room} animate={teaching} />
      ) : null}
      {desk.id === CLASSROOM_CAPE_STUDENT.deskId ? (
        <ClassroomCapeStudent
          headYaw={classroomCapeStudentHeadYaw(desk, lookTarget)}
        />
      ) : null}
      {desk.kind === "equipment" ? (
        <group name="Low-vision reading workstation">
          <mesh
            position={[-0.02, 0.92, 0.16]}
            rotation={[0, 0, -0.08]}
            castShadow
          >
            <boxGeometry args={[0.065, 0.36, 0.48]} />
            <meshStandardMaterial color="#354340" roughness={0.55} />
          </mesh>
          <mesh position={[-0.057, 0.92, 0.16]} rotation={[0, 0, -0.08]}>
            <boxGeometry args={[0.009, 0.29, 0.41]} />
            <meshStandardMaterial color="#4a6164" roughness={0.3} />
          </mesh>
          <FacadeRail
            a={[0.06, 0.77, 0.16]}
            b={[0.04, 1.06, 0.16]}
            color="#a3afa5"
            radius={0.022}
          />
          <mesh position={[0.02, 0.8, 0.16]}>
            <boxGeometry args={[0.29, 0.032, 0.47]} />
            <meshStandardMaterial color="#c8d0c3" />
          </mesh>
          <FacadeRail
            a={[0.14, 0.75, 0.3]}
            b={[0.25, 0.25, 0.3]}
            color="#3d4944"
            radius={0.006}
          />
        </group>
      ) : null}
    </group>
  );
};

const NorthDetails = ({
  r,
  cutaway,
}: {
  r: ClassroomRegistration;
  cutaway: boolean;
}) => {
  const b: Box[] = [];
  add(b, 3.55, 1.46, 0.043, 2.9, 1.1, 0.055, "#b19360");
  for (const side of [-1, 1]) {
    add(b, 3.55, 1.46 + side * 0.55, 0.08, 2.98, 0.045, 0.05, "#b78e58");
    add(b, 3.55 + side * 1.47, 1.46, 0.08, 0.045, 1.13, 0.05, "#b78e58");
  }
  add(b, 4.38, 1.49, 0.082, 0.86, 0.88, 0.008, "#477054");
  const pageTilts = [-0.06, 0.07, -0.04, 0.045, -0.075];
  for (let i = 0; i < 5; i++) {
    const px = 2.3 + (i % 3) * 0.42 + [0.01, -0.025, 0.02, -0.02, 0.015][i];
    const py =
      1.18 + Math.floor(i / 3) * 0.48 + [0.02, -0.015, 0.03, -0.025, 0.005][i];
    add(b, px, py, 0.086, 0.25, 0.36, 0.005, "#e9eadf");
    b[b.length - 1].rotationZ = pageTilts[i];
    add(
      b,
      px - 0.162 * Math.sin(pageTilts[i]),
      py + 0.162 * Math.cos(pageTilts[i]),
      0.094,
      0.009,
      0.009,
      0.006,
      i % 2 ? "#a84e43" : "#4e677a",
    );
  }
  const pierZ = classroomBayAt(r, r.width) + 0.06;
  add(b, r.width - 0.05, 3.03, pierZ, 0.05, 0.37, 0.38, "#d1d7ce");
  add(b, r.width - 0.045, 1.34, pierZ, 0.05, 0.07, 0.22, "#d9d9ca");
  add(b, r.width - 0.2, 1.45, 0.18, 0.27, 0.25, 0.2, "#dfdfce");
  add(b, 5.83, 1.65, 0.09, 1.08, 0.09, 0.08, "#9a9e90");
  for (let i = 0; i < 5; i++)
    add(b, 5.43 + i * 0.2, 1.6, 0.14, 0.025, 0.1, 0.08, "#686f67");
  const cubes: Box[] = [];
  if (!cutaway)
    for (const offset of [0.23, 2.7, 4.91]) {
      const z = classroomBayAt(r) + offset - 0.14;
      const y = classroomCeilingAt(r, z) - 0.32;
      add(cubes, r.width - 0.5, y + 0.09, z, 0.035, 0.18, 0.035, "#d6b857");
      add(cubes, r.width - 0.5, y - 0.04, z, 0.17, 0.17, 0.17, "#303e43");
      add(cubes, r.width - 0.59, y - 0.04, z, 0.008, 0.12, 0.12, "#dcce7d");
    }
  return (
    <group name="North noticeboard utilities and visible ceiling fixtures">
      <FacadeBatch boxes={b} />
      <FacadeBatch boxes={cubes} />
      <mesh
        position={[r.width - 0.08, 3.03, pierZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <circleGeometry args={[0.135, 24]} />
        <meshStandardMaterial color="#bac3b9" />
      </mesh>
    </group>
  );
};

const BayStructure = ({
  r,
  cutaway,
}: {
  r: ClassroomRegistration;
  cutaway: boolean;
}) => {
  const z = classroomBayAt(r),
    low = r.lowCeiling.c + (r.lowCeiling.a * r.width) / 2 + r.lowCeiling.b * z;
  const boxes: Box[] = [];
  if (!cutaway) {
    add(boxes, r.width / 2, low - 0.07, z, r.width, 0.14, 0.2, C.colors.wall);
    // Narrow east pier beside the door/cabinet junction, visible in WA0017 0s.
    add(
      boxes,
      r.width - 0.08,
      r.ceilingHigh / 2,
      classroomBayAt(r, r.width) + 0.06,
      0.16,
      r.ceilingHigh,
      0.16,
      C.colors.wall,
    );
  }
  return (
    <group name="Open lower-ceiling bay and east transition pier">
      <FacadeBatch boxes={boxes} />
    </group>
  );
};

export const ClassroomInterior = ({
  data,
  cutaway = false,
  standalone = false,
  lightsOn = true,
  time,
  teaching = false,
}: {
  data: NeighborhoodData;
  cutaway?: boolean;
  standalone?: boolean;
  lightsOn?: boolean;
  time?: Date;
  teaching?: boolean;
}) => {
  const r = useMemo(() => classroomRegistration(data), [data]);
  const northClip = useMemo(() => classroomClerestoryClip(r), [r]);
  const rotation = useMemo(() => horizontalBasisRotation(r.east, r.south), [r]);
  return (
    <>
      <group
        position={r.origin}
        quaternion={rotation}
        name="4th/rooftop-level video-reconstructed classroom"
      >
        {/* Whole-neighborhood mode reuses existing exterior window/roof meshes. */}
        {standalone ? (
          <RoomShell r={r} cutaway={cutaway} />
        ) : (
          <>
            <RoomFloor r={r} />
            <mesh
              position={[r.width / 2, r.ceilingNorth / 2, -0.07]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[r.width + 0.14, r.ceilingNorth, 0.14]} />
              <meshStandardMaterial color={C.colors.wall} />
            </mesh>
          </>
        )}
        <ClassroomCeiling r={r} cutaway={cutaway} lightsOn={lightsOn} />
        <BayStructure r={r} cutaway={cutaway} />
        <Chalkboard r={r} />
        <ClassroomSink time={time} />
        <ClassroomTeachingTools />
        <ClassroomBlinds r={r} />
        <Storage r={r} />
        <NorthDetails r={r} cutaway={cutaway} />
        {classroomDesks(r).map((d) => (
          <Desk
            desk={d}
            room={r}
            teaching={teaching}
            key={d.id}
            lookTarget={[0.8, classroomBoardZ(r) + 0.42]}
          />
        ))}
        {!standalone ? (
          <>
            <Partitions r={r} cutaway={cutaway} />
            {classroomDoors(r).map((d) => (
              <RoomDoor r={r} wall={d.wall} key={d.id} />
            ))}
          </>
        ) : null}
      </group>
      {standalone && !cutaway ? (
        <Clerestory band={SCHOOL_CLERESTORIES[1]} clipRange={northClip} />
      ) : null}
    </>
  );
};
