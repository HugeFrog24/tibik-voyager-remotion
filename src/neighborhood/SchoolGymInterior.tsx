import { horizontalBasisRotation } from "./sceneGeometry";
import { boxAdder } from "./boxLayout";
import { useEffect, useMemo } from "react";
import { CanvasTexture, DoubleSide, SRGBColorSpace } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes.ts";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import { GLASS_MATERIAL } from "./glassMaterials";
import {
  GYM_INTERIOR as G,
  gymCeilingAt,
  gymDoors,
  gymFloorMarkings,
  gymRegistration,
  type GymRegistration,
} from "./schoolGymLayout";

type Box = FacadeBox & { rotationY?: number; rotationZ?: number };
type Wall = "north" | "south" | "west" | "east";

const wallFrame = (r: GymRegistration, wall: Wall) => {
  const { width: w, length: l } = r;
  return wall === "north"
    ? { position: [0, 0, 0] as [number, number, number], angle: 0, span: w }
    : wall === "south"
      ? {
          position: [w, 0, l] as [number, number, number],
          angle: Math.PI,
          span: w,
        }
      : wall === "west"
        ? {
            position: [0, 0, l] as [number, number, number],
            angle: Math.PI / 2,
            span: l,
          }
        : {
            position: [w, 0, 0] as [number, number, number],
            angle: -Math.PI / 2,
            span: l,
          };
};
const localDoor = (r: GymRegistration, wall: Wall) =>
  gymDoors(r)
    .filter((d) => d.wall === wall)
    .map((d) => ({
      ...d,
      u:
        wall === "south"
          ? r.width - d.center
          : wall === "west"
            ? r.length - d.center
            : d.center,
    }));

const Vent = ({
  u,
  y = 2.76,
  width = 1.2,
  depth = 0.045,
}: {
  u: number;
  y?: number;
  width?: number;
  depth?: number;
}) => {
  const boxes = useMemo(() => {
    const b: Box[] = [
      {
        position: [u, y, depth],
        scale: [width + 0.055, 0.16, 0.026],
        color: "#c8cbc2",
      },
      {
        position: [u, y, depth + 0.016],
        scale: [width, 0.112, 0.015],
        color: "#454d48",
      },
    ];
    for (let i = 0; i < 6; i++)
      b.push({
        position: [u, y - 0.05 + i * 0.02, depth + 0.027],
        scale: [width, 0.005, 0.015],
        color: "#92988d",
      });
    for (let i = 1; i < Math.floor(width / 0.09); i++)
      b.push({
        position: [u - width / 2 + i * 0.09, y, depth + 0.029],
        scale: [0.004, 0.11, 0.014],
        color: "#777e73",
      });
    return b;
  }, [u, y, width, depth]);
  return (
    <group name="Recessed ventilation grille and fine metal louvers">
      <FacadeBatch boxes={boxes} />
    </group>
  );
};

const Door = ({
  u,
  width,
  height,
  store = false,
}: {
  u: number;
  width: number;
  height: number;
  store?: boolean;
}) => {
  const boxes = useMemo(() => {
    const b: Box[] = [];
    if (!store)
      for (const side of [-1, 1]) {
        const x = u + (side * width) / 4;
        b.push({
          position: [x, height / 2, 0.055],
          scale: [width / 2 - 0.012, height - 0.015, 0.065],
          color: G.colors.wood,
        });
        b.push({
          position: [u + side * 0.13, 1.05, 0.1],
          scale: [0.19, 0.025, 0.045],
          color: "#747c77",
        });
        for (const y of [0.35, 1.95])
          b.push({
            position: [u + side * (width / 2 - 0.03), y, 0.101],
            scale: [0.018, 0.12, 0.02],
            color: "#8b938b",
          });
      }
    b.push({
      position: [u, height + 0.022, 0.045],
      scale: [width + 0.05, 0.045, 0.1],
      color: "#b59368",
    });
    for (const s of [-1, 1])
      b.push({
        position: [u + s * (width / 2 + 0.015), height / 2, 0.025],
        scale: [0.034, height, 0.08],
        color: "#b09066",
      });
    return b;
  }, [u, width, height, store]);
  return (
    <group
      name={
        store
          ? "Observed open equipment store; only visible recess reconstructed"
          : "Flush wood-clad entrance leaves, metal hinges and handles"
      }
    >
      <FacadeBatch boxes={boxes} />
      {store ? (
        <>
          <mesh position={[u, 1.3, -1.7]}>
            <boxGeometry args={[width, 2.6, 0.06]} />
            <meshStandardMaterial color="#777b6d" />
          </mesh>
          <mesh position={[u, -0.016, -0.85]}>
            <boxGeometry args={[width, 0.025, 1.7]} />
            <meshStandardMaterial color={G.colors.border} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[u + (s * width) / 2, 1.25, -0.85]}>
              <boxGeometry args={[0.05, 2.5, 1.7]} />
              <meshStandardMaterial color="#cdc8b6" />
            </mesh>
          ))}
          <mesh position={[u, 2.5, -0.85]}>
            <boxGeometry args={[width, 0.06, 1.7]} />
            <meshStandardMaterial color="#9e9c8b" />
          </mesh>
          <mesh position={[u, 2.19, -1.66]}>
            <boxGeometry args={[width - 0.24, 0.34, 0.03]} />
            <meshStandardMaterial
              color="#cedbdd"
              emissive="#c6d9db"
              emissiveIntensity={0.18}
            />
          </mesh>
          {[0, 0.38, 0.76].map((z) => (
            <mesh key={z} position={[u, 2.39, -0.2 - z]}>
              <boxGeometry args={[width - 0.1, 0.06, 0.055]} />
              <meshStandardMaterial color="#686b62" />
            </mesh>
          ))}
        </>
      ) : null}
    </group>
  );
};

const ExitSign = ({ u }: { u: number }) => (
  <group name="Illuminated green exit sign" position={[u, 2.55, 0.11]}>
    <mesh>
      <boxGeometry args={[0.31, 0.15, 0.035]} />
      <meshStandardMaterial
        color="#306e4d"
        emissive="#285e44"
        emissiveIntensity={0.3}
      />
    </mesh>
    <mesh position={[-0.075, 0, 0.022]}>
      <boxGeometry args={[0.045, 0.11, 0.006]} />
      <meshBasicMaterial color="#f0f3db" />
    </mesh>
    <mesh position={[0.055, 0, 0.022]}>
      <boxGeometry args={[0.105, 0.018, 0.006]} />
      <meshBasicMaterial color="#f0f3db" />
    </mesh>
    <mesh position={[0.12, 0, 0.025]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[0.035, 0.04, 3]} />
      <meshBasicMaterial color="#f0f3db" />
    </mesh>
  </group>
);

const useGymWoodGrain = () => {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    const pixels = ctx.createImageData(128, 512);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 128; x++) {
        const n =
          244 +
          Math.round(
            4 * Math.sin(x * 1.72 + Math.sin(y * 0.025) * 0.8) +
              2 * Math.sin(x * 0.31 + y * 0.005),
          );
        const i = (y * 128 + x) * 4;
        pixels.data[i] = n;
        pixels.data[i + 1] = n;
        pixels.data[i + 2] = n;
        pixels.data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return map;
};

const WallSkin = ({
  room: r,
  wall,
  windows,
}: {
  room: GymRegistration;
  wall: Wall;
  windows: boolean;
}) => {
  const f = wallFrame(r, wall);
  const panelHeight = windows
    ? Math.min(G.panelHeight, r.windowBottom - 0.06)
    : G.panelHeight;
  const woodMap = useGymWoodGrain();
  const doors = useMemo(() => localDoor(r, wall), [r, wall]);
  const boxes = useMemo(() => {
    const b: Box[] = [],
      add = boxAdder(b);
    const gaps = doors.map((d) => [
      d.u - d.width / 2,
      d.u + d.width / 2,
      d.height,
    ]);
    if (wall === "west") {
      gaps.push([
        r.length * G.westLadderFraction - 0.96,
        r.length * G.westLadderFraction + 0.96,
        panelHeight,
      ]);
      // The opened protective leaves expose white plaster, not an aperture.
      // Overlap the adjoining timber behind its face to keep the backing sealed.
      add(
        r.length * G.westLadderFraction,
        panelHeight / 2,
        -0.07,
        1.96,
        panelHeight,
        0.14,
        G.colors.plaster,
      );
    }
    const pitch = 0.48;
    for (let x = 0; x < f.span; x += pitch) {
      const right = Math.min(f.span, x + pitch),
        center = (x + right) / 2;
      const gap = gaps.find((g) => right > g[0] && x < g[1]);
      // Split exactly at apertures rather than leaving whole missing panel bays.
      const cuts = [
        x,
        right,
        ...gaps.flatMap((g) => [g[0], g[1]]).filter((v) => v > x && v < right),
      ].sort((a, b) => a - b);
      for (let j = 0; j < cuts.length - 1; j++) {
        const l = cuts[j],
          rr = cuts[j + 1],
          u = (l + rr) / 2;
        const g = gaps.find((g) => u > g[0] && u < g[1]);
        const base = g?.[2] ?? 0,
          h = panelHeight - base;
        if (h > 0.001)
          add(
            u,
            (panelHeight + base) / 2,
            -0.017,
            rr - l - 0.004,
            h,
            0.07,
            ["#d0aa78", "#d5af7e", "#cca575", "#d3ad7b"][
              Math.floor(x / pitch) % 4
            ],
          );
      }
      if (!gap) add(center, 0.045, 0.022, right - x, 0.06, 0.018, "#b38b58");
    }
    if (wall !== "east") {
      const height =
        wall === "west" ? r.ceilingWest : gymCeilingAt(r, r.width / 2);
      add(
        f.span / 2,
        (height + panelHeight) / 2,
        -0.07,
        f.span,
        height - panelHeight,
        0.14,
        G.colors.plaster,
      );
    } else if (windows) {
      add(
        f.span / 2,
        (r.windowBottom + panelHeight) / 2,
        -0.06,
        f.span,
        r.windowBottom - panelHeight,
        0.13,
        G.colors.plaster,
      );
      const top = r.windowBottom + r.windowHeight,
        ceil = r.ceilingEast;
      if (ceil > top)
        add(
          f.span / 2,
          (top + ceil) / 2,
          -0.06,
          f.span,
          ceil - top,
          0.13,
          G.colors.plaster,
        );
      for (let i = 0; i <= 10; i++)
        add(
          i * r.windowPitch - G.endInset,
          (top + r.windowBottom) / 2,
          -0.035,
          0.18,
          r.windowHeight,
          0.15,
          "#e0dfd1",
        );
    }
    add(f.span / 2, panelHeight + 0.012, 0.018, f.span, 0.04, 0.055, "#e0d4b8");
    // Narrow sockets and recessed floor-level service access; no invented labels.
    if (wall === "west")
      for (const u of [f.span * 0.17, f.span * 0.62, f.span * 0.85]) {
        add(u, 1.08, 0.04, 0.12, 0.12, 0.018, "#b5b8ad");
        add(u, 1.08, 0.052, 0.075, 0.075, 0.012, "#e2dfd2");
      }
    return b;
  }, [r, wall, windows, f.span, doors, panelHeight]);
  return (
    <group
      name={`${wall} interior wall; footage paneling and services`}
      position={f.position}
      rotation={[0, f.angle, 0]}
    >
      <FacadeBatch
        boxes={boxes.filter((b) =>
          ["#d0aa78", "#d5af7e", "#cca575", "#d3ad7b"].includes(b.color),
        )}
        surfaceMap={woodMap}
      />
      <FacadeBatch
        boxes={boxes.filter(
          (b) =>
            !["#d0aa78", "#d5af7e", "#cca575", "#d3ad7b"].includes(b.color),
        )}
      />
      {doors.map((d) => (
        <Door
          key={d.id}
          u={d.u}
          width={d.width}
          height={d.height}
          store={d.id === "south-store"}
        />
      ))}
      {wall === "west" ? (
        <>
          {G.utilityBayFractions.map((t, i) => (
            <group key={t} name={`Inner-wall white utility bay ${i + 1}`}>
              <mesh position={[f.span * t, 3.15, 0.016]}>
                <boxGeometry args={[f.span * 0.225, 0.62, 0.045]} />
                <meshStandardMaterial color="#edeee6" roughness={0.75} />
              </mesh>
              {[0, 1, 2].map((j) => (
                <Vent
                  key={j}
                  u={f.span * t + (j - 1) * f.span * 0.071}
                  width={f.span * 0.065}
                />
              ))}
            </group>
          ))}
        </>
      ) : (
        Array.from({ length: wall === "east" ? 10 : 7 }, (_, i) => (
          <Vent
            key={i}
            u={(f.span * (i + 0.5)) / (wall === "east" ? 10 : 7)}
            width={f.span / (wall === "east" ? 10 : 7) - 0.14}
            y={wall === "east" ? 2.45 : 2.76}
          />
        ))
      )}
      {(wall === "east" || wall === "west") && doors[0] ? (
        <ExitSign u={doors[0].u} />
      ) : null}
    </group>
  );
};

const Basketball = ({ u }: { u: number }) => {
  const net = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2,
          b = a + Math.PI / 6;
        return {
          a: [u + Math.cos(a) * 0.215, 3.035, 0.98 + Math.sin(a) * 0.215] as [
            number,
            number,
            number,
          ],
          b: [u + Math.cos(b) * 0.115, 2.64, 0.98 + Math.sin(b) * 0.115] as [
            number,
            number,
            number,
          ],
        };
      }),
    [u],
  );
  return (
    <group name="Wall-mounted basket, black-bordered board, red hoop and white net">
      <group name="Folded wall utility rail and latch">
        <FacadeRail
          a={[u - 3.1, 0.95, 0.07]}
          b={[u - 1.0, 0.95, 0.07]}
          radius={0.018}
        />
        <FacadeRail
          a={[u - 1.7, 0.62, 0.07]}
          b={[u - 1.7, 1.3, 0.07]}
          radius={0.018}
        />
      </group>
      <mesh position={[u, 3.59, 0.66]}>
        <boxGeometry args={[1.86, 1.13, 0.055]} />
        <meshStandardMaterial color="#242927" />
      </mesh>
      <mesh position={[u, 3.59, 0.694]}>
        <boxGeometry args={[1.77, 1.04, 0.014]} />
        <meshStandardMaterial color="#e7e9e2" roughness={0.4} />
      </mesh>
      <mesh position={[u, 3.38, 0.706]}>
        <boxGeometry args={[0.6, 0.45, 0.008]} />
        <meshStandardMaterial color="#242927" />
      </mesh>
      <mesh position={[u, 3.38, 0.713]}>
        <boxGeometry args={[0.55, 0.4, 0.008]} />
        <meshStandardMaterial color="#e7e9e2" />
      </mesh>
      <mesh position={[u, 3.05, 0.98]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.014, 8, 48]} />
        <meshStandardMaterial
          color="#b73635"
          roughness={0.55}
          metalness={0.35}
        />
      </mesh>
      <FacadeRail
        a={[u, 3.05, 0.72]}
        b={[u, 3.05, 0.79]}
        color="#b73635"
        radius={0.035}
      />
      {net.map((p, i) => (
        <group key={i}>
          <FacadeRail {...p} color="#e5e3d6" radius={0.0035} />
          <FacadeRail
            a={p.a}
            b={[
              u + Math.cos((i / 12) * Math.PI * 2 - Math.PI / 6) * 0.115,
              2.64,
              0.98 + Math.sin((i / 12) * Math.PI * 2 - Math.PI / 6) * 0.115,
            ]}
            color="#e5e3d6"
            radius={0.0035}
          />
        </group>
      ))}
      {[-0.68, 0.68].map((x) => (
        <group key={x}>
          <FacadeRail
            a={[u + x, 3.0, 0.04]}
            b={[u + x, 4.0, 0.62]}
            radius={0.027}
            color="#747e79"
          />
          <FacadeRail
            a={[u + x, 4.0, 0.04]}
            b={[u + x, 4.0, 0.62]}
            radius={0.027}
            color="#747e79"
          />
        </group>
      ))}
      {[-1.85, 1.85].map((x) => (
        <group
          key={x}
          name="Cream wall loudspeaker"
          position={[u + x, 3.95, 0.11]}
        >
          <mesh>
            <boxGeometry args={[0.22, 0.4, 0.16]} />
            <meshStandardMaterial color="#eee9d9" />
          </mesh>
          <mesh position={[0, 0, 0.085]}>
            <boxGeometry args={[0.15, 0.3, 0.012]} />
            <meshStandardMaterial color="#c3c4b8" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const ClimbingFixtures = ({ room: r }: { room: GymRegistration }) => {
  const f = wallFrame(r, "west"),
    u = r.length * G.westLadderFraction;
  return (
    <>
      <group
        name="West climbing ladder with two protective hinged cover leaves"
        position={f.position}
        rotation={[0, f.angle, 0]}
      >
        {[-0.85, 0, 0.85].map((x) => (
          <mesh key={x} position={[u + x, 3.0, 0.2]}>
            <boxGeometry args={[0.055, 5.9, 0.065]} />
            <meshStandardMaterial color="#b7864d" roughness={0.65} />
          </mesh>
        ))}
        {Array.from({ length: 15 }, (_, i) => (
          <FacadeRail
            key={i}
            a={[u - 0.85, 0.24 + i * 0.4, 0.2]}
            b={[u + 0.85, 0.24 + i * 0.4, 0.2]}
            color="#c69960"
            radius={0.018}
          />
        ))}
        {[-0.68, 0.68].map((x) => (
          <group key={x}>
            <FacadeRail
              a={[u + x, 5.35, 0.04]}
              b={[u + x, 6.0, 0.32]}
              color="#5a5e58"
              radius={0.04}
            />
            <FacadeRail
              a={[u + x, 5.98, 0.02]}
              b={[u + x, 5.98, 0.32]}
              color="#777e78"
              radius={0.026}
            />
          </group>
        ))}
        <FacadeRail
          a={[u - 1.0, 6.03, 0.22]}
          b={[u + 1.0, 6.03, 0.22]}
          radius={0.033}
        />
        {[-1, 1].map((s) => (
          <group
            key={s}
            position={[u + s * 0.97, 0, 0.05]}
            rotation={[0, -s * 1.1, 0]}
          >
            <mesh position={[s * 0.47, 1.3, 0]}>
              <boxGeometry args={[0.94, 2.58, 0.055]} />
              <meshStandardMaterial color="#b7a085" roughness={0.85} />
            </mesh>
            {[-0.45, 0.45].map((x) => (
              <mesh key={x} position={[s * 0.47 + x, 1.3, 0.04]}>
                <boxGeometry args={[0.043, 2.58, 0.025]} />
                <meshStandardMaterial color="#697875" metalness={0.35} />
              </mesh>
            ))}
            {[0.04, 0.59, 1.15, 1.73, 2.3, 2.57].map((y) => (
              <mesh key={y} position={[s * 0.47, y, 0.04]}>
                <boxGeometry args={[0.94, 0.035, 0.025]} />
                <meshStandardMaterial color="#697875" metalness={0.35} />
              </mesh>
            ))}
          </group>
        ))}
        <group
          name="High rectangular ventilation unit with three circular outlets"
          position={[r.length * G.fanFraction, 5.72, 0.1]}
        >
          <mesh>
            <boxGeometry args={[1.65, 0.53, 0.18]} />
            <meshStandardMaterial
              color="#929f9b"
              metalness={0.4}
              roughness={0.55}
            />
          </mesh>
          {[-0.52, 0, 0.52].map((x) => (
            <mesh
              key={x}
              position={[x, 0, 0.098]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.18, 0.18, 0.018, 24]} />
              <meshStandardMaterial color="#57625e" roughness={0.85} />
            </mesh>
          ))}
        </group>
      </group>
      <group
        name="Raised double stall bars beside north-east basket"
        position={[r.width - 1.0, 0, 0.18]}
      >
        {[-0.78, 0, 0.78].map((x) => (
          <mesh key={x} position={[x, 4.53, 0]}>
            <boxGeometry args={[0.052, 3.45, 0.07]} />
            <meshStandardMaterial color="#b08a55" />
          </mesh>
        ))}
        {Array.from({ length: 15 }, (_, i) => (
          <FacadeRail
            key={i}
            a={[-0.78, 2.88 + i * 0.235, 0]}
            b={[0.78, 2.88 + i * 0.235, 0]}
            radius={0.017}
            color="#bb955f"
          />
        ))}
      </group>
    </>
  );
};

const Windows = ({ room: r }: { room: GymRegistration }) => {
  const f = wallFrame(r, "east");
  const boxes = useMemo(() => {
    const b: Box[] = [];
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) * r.windowPitch - G.endInset,
        w = r.windowPitch - 0.22,
        y = r.windowBottom,
        h = r.windowHeight;
      for (const dx of [-w / 2, 0, w / 2])
        b.push({
          position: [u + dx, y + h / 2, 0.015],
          scale: [0.055, h, 0.14],
          color: "#dce2db",
        });
      for (const dy of [0, 1.4, 3.35, h])
        b.push({
          position: [u, y + dy, 0.015],
          scale: [w, 0.06, 0.14],
          color: "#dce2db",
        });
      b.push({
        position: [u, y - 0.055, 0.035],
        scale: [w + 0.1, 0.09, 0.26],
        color: "#d5d9cd",
      });
      b.push({
        position: [u, y + h - 0.035, 0.095],
        scale: [w, 0.08, 0.105],
        color: "#c5c7bb",
      });
      for (let j = 0; j < 5; j++)
        b.push({
          position: [u, y + h - 0.06 - j * 0.014, 0.16],
          scale: [w - 0.06, 0.007, 0.06],
          color: "#d9d8c8",
        });
      b.push({
        position: [u - w / 2 + 0.055, 1.72, 0.095],
        scale: [0.009, 2.45, 0.009],
        color: "#62675d",
      });
      b.push({
        position: [u - w / 2 + 0.055, 0.55, 0.1],
        scale: [0.035, 0.16, 0.03],
        color: "#878b7d",
      });
    }
    return b;
  }, [r]);
  return (
    <group
      name="Ten high window bays, white frames, raised blinds and pull cords"
      position={f.position}
      rotation={[0, f.angle, 0]}
    >
      <FacadeBatch boxes={boxes} />
      {Array.from({ length: 10 }, (_, i) => (
        <mesh
          key={i}
          position={[
            (i + 0.5) * r.windowPitch - G.endInset,
            r.windowBottom + r.windowHeight / 2,
            -0.05,
          ]}
        >
          <boxGeometry
            args={[r.windowPitch - 0.24, r.windowHeight - 0.05, 0.024]}
          />
          <meshPhysicalMaterial {...GLASS_MATERIAL} color="#e0ecdf" />
        </mesh>
      ))}
    </group>
  );
};

const Floor = ({ room: r }: { room: GymRegistration }) => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const c = canvas.getContext("2d")!;
    const pixels = c.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const n = ((Math.imul(i + 37, 2654435761) >>> 16) % 19) - 9;
      for (let j = 0; j < 3; j++) pixels.data[i * 4 + j] = 226 + n;
      pixels.data[i * 4 + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const markings = useMemo(() => gymFloorMarkings(r), [r]);
  const boxes = useMemo<Box[]>(
    () =>
      markings.lines.map((line) => ({
        position: [line.x, 0.006, line.z],
        scale: [line.width, 0.005, line.depth],
        color: line.color,
      })),
    [markings],
  );
  return (
    <group name="Green sports floor, ochre border, white and yellow painted markings">
      <mesh position={[r.width / 2, -0.045, r.length / 2]} receiveShadow>
        <boxGeometry args={[r.width, 0.08, r.length]} />
        <meshPhysicalMaterial
          color={G.colors.border}
          roughness={0.31}
          clearcoat={0.3}
        />
      </mesh>
      <mesh
        position={[r.width / 2, 0, r.length / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry
          args={[r.width - 2 * G.border, r.length - 2 * G.border]}
        />
        <meshPhysicalMaterial
          color={G.colors.floor}
          map={texture}
          roughness={0.26}
          clearcoat={0.35}
          clearcoatRoughness={0.24}
          userData={{ reflectionSurface: true }}
        />
      </mesh>
      <FacadeBatch boxes={boxes} />
      {markings.rings.map(({ x, z, radius }) => (
        <mesh key={z} position={[x, 0.009, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius - 0.0175, radius + 0.0175, 96]} />
          <meshStandardMaterial color={G.colors.yellow} roughness={0.4} />
        </mesh>
      ))}
      {[0.25, 0.75].map((x) => (
        <mesh
          key={x}
          position={[r.width * x, 0.008, r.length / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[0.036, 16]} />
          <meshStandardMaterial color="#92978a" metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
};

const Ceiling = ({
  room: r,
  lightsOn,
}: {
  room: GymRegistration;
  lightsOn: boolean;
}) => {
  const slope = Math.atan2(r.ceilingEast - r.ceilingWest, r.width);
  return (
    <group name="Panelled ceiling with three rows of recessed strip lights">
      <mesh
        position={[r.width / 2, gymCeilingAt(r, r.width / 2), r.length / 2]}
        rotation={[0, 0, slope]}
      >
        <boxGeometry args={[r.width, 0.055, r.length]} />
        <meshStandardMaterial
          color={G.colors.ceiling}
          roughness={0.9}
          side={DoubleSide}
        />
      </mesh>
      {Array.from({ length: Math.ceil(r.width / 0.62) }, (_, i) => {
        const x = (i + 0.5) * 0.62;
        return (
          <mesh
            key={i}
            position={[x, gymCeilingAt(r, x) - 0.031, r.length / 2]}
          >
            <boxGeometry args={[0.008, 0.006, r.length]} />
            <meshStandardMaterial color="#b8bbaf" />
          </mesh>
        );
      })}
      {Array.from({ length: Math.ceil(r.length / 1.2) }, (_, i) => (
        <mesh
          key={i}
          position={[
            r.width / 2,
            gymCeilingAt(r, r.width / 2) - 0.033,
            (i + 0.5) * 1.2,
          ]}
          rotation={[0, 0, slope]}
        >
          <boxGeometry args={[r.width, 0.006, 0.008]} />
          <meshStandardMaterial color="#b8bbaf" />
        </mesh>
      ))}
      {[0.2, 0.5, 0.8].map((x) =>
        Array.from({ length: 6 }, (_, i) => {
          const z = ((i + 0.5) * r.length) / 6;
          return (
            <group
              key={`${x}-${i}`}
              name="Recessed linear luminaire"
              position={[r.width * x, gymCeilingAt(r, r.width * x) - 0.038, z]}
            >
              <mesh>
                <boxGeometry args={[0.16, 0.025, 1.18]} />
                <meshStandardMaterial color="#aaaea4" />
              </mesh>
              <mesh position={[0, -0.018, 0]}>
                <boxGeometry args={[0.125, 0.009, 1.12]} />
                <meshStandardMaterial
                  color="#f1f3ea"
                  emissive="#f5f4e3"
                  emissiveIntensity={lightsOn ? 2 : 0}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        }),
      )}
    </group>
  );
};

/** Shared positioned model: standalone views and the neighborhood use identical fixtures.
 * Loose sports mats, vaulting boxes/horses, balls and people are intentionally absent. */
export const SchoolGymInterior = ({
  data,
  standalone = false,
  cutaway = false,
  lightsOn = false,
}: {
  data: NeighborhoodData;
  standalone?: boolean;
  cutaway?: boolean;
  lightsOn?: boolean;
}) => {
  const room = useMemo(() => gymRegistration(data), [data]);
  const quaternion = useMemo(
    () => horizontalBasisRotation(room.east, room.south),
    [room],
  );
  return (
    <group
      name="Turnhalle permanent interior, corroborated March 2016 footage"
      position={room.origin}
      quaternion={quaternion}
    >
      <Floor room={room} />
      <WallSkin room={room} wall="north" windows={standalone} />
      <WallSkin room={room} wall="west" windows={standalone} />
      {!cutaway ? (
        <>
          <WallSkin room={room} wall="south" windows={standalone} />
          <WallSkin room={room} wall="east" windows={standalone} />
        </>
      ) : null}
      <Basketball u={room.width / 2} />
      <group position={[room.width, 0, room.length]} rotation={[0, Math.PI, 0]}>
        <Basketball u={room.width / 2} />
      </group>
      <ClimbingFixtures room={room} />
      {!cutaway && standalone ? <Windows room={room} /> : null}
      {!cutaway ? <Ceiling room={room} lightsOn={lightsOn} /> : null}
      {lightsOn
        ? [
            [0.3, 0.25],
            [0.7, 0.25],
            [0.3, 0.75],
            [0.7, 0.75],
          ].map(([x, z]) => (
            <pointLight
              key={`${x}-${z}`}
              position={[room.width * x, 5.5, room.length * z]}
              intensity={12}
              distance={13}
              decay={2}
              color="#fff3d4"
            />
          ))
        : null}
    </group>
  );
};
