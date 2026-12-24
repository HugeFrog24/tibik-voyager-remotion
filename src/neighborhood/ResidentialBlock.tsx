import { horizontalBasisRotation } from "./sceneGeometry";
import { appendBox } from "./boxLayout";
import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes.ts";
import {
  RESIDENTIAL_STOREY_PITCH,
  residentialPanels,
  residentialRetainedWalls,
  residentialTowers,
  residentialWallGeometry,
  type ResidentialPanel,
  type ResidentialTower,
} from "./residentialLayout";

type Box = FacadeBox & { rotationY?: number };
const geometry = (positions: number[]) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const uv: number[] = [];
  for (let i = 0; i < positions.length; i += 3)
    uv.push((positions[i] + positions[i + 2]) * 0.6, positions[i + 1] * 0.6);
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
const renderGrain = () => {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const n = Math.round(100 + groundNoise(x, y) * 110);
      pixels.set([n, n, n, 255], (y * 128 + x) * 4);
    }
  const texture = new DataTexture(pixels, 128, 128, RGBAFormat);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};
const addressTexture = () => {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#aaa994";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#6e7465";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = "#e4e6d7";
  ctx.font = "500 58px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Zscherbener Str. 3", c.width / 2, c.height / 2);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};
const ResidentialFacade = ({
  panel,
  grain,
  sign,
}: {
  panel: ResidentialPanel;
  grain: DataTexture;
  sign: CanvasTexture;
}) => {
  const model = useMemo(() => {
    const { bottom, top } = panel.bounds,
      stair = panel.source.profile === "glass-stair";
    const frames: Box[] = [],
      glass: Box[] = [],
      interiors: Box[] = [],
      fittings: Box[] = [];
    const add = appendBox;
    panel.openings.forEach((o, index) => {
      const { x, y, width: w, height: h } = o,
        frame = stair ? "#518b96" : "#d8e1df";
      for (const side of [-1, 1]) {
        if (!stair && o.kind === "window") {
          add(
            frames,
            x + side * (w / 2 + 0.035),
            y,
            -0.035,
            0.09,
            h + 0.12,
            0.16,
            "#b3b39d",
          );
          add(
            frames,
            x,
            y + side * (h / 2 + 0.035),
            -0.035,
            w + 0.14,
            0.07,
            0.16,
            "#b3b39d",
          );
        }
        add(
          frames,
          x + side * (w / 2 - 0.027),
          y,
          0.012,
          stair ? 0.075 : 0.054,
          h,
          0.12,
          frame,
        );
        add(
          frames,
          x,
          y + side * (h / 2 - 0.025),
          0.012,
          w,
          stair ? 0.075 : 0.05,
          0.12,
          frame,
        );
      }
      if (o.kind === "vent") {
        add(interiors, x, y, -0.12, w - 0.04, h - 0.04, 0.03, "#4e5854");
        for (let i = 0; i < 6; i++)
          add(
            fittings,
            x - w / 2 + ((i + 0.5) * w) / 6,
            y,
            0.025,
            0.025,
            h - 0.03,
            0.04,
            "#8e9994",
          );
      } else if (stair) {
        add(glass, x, y, -0.07, w - 0.05, h - 0.05, 0.024, "#b4d2d7");
        add(frames, x, bottom + 2.26, 0.018, w, 0.1, 0.13, frame);
        for (
          let level = 2;
          bottom + (level * RESIDENTIAL_STOREY_PITCH) / 2 < top - 0.25;
          level++
        )
          add(
            frames,
            x,
            bottom + (level * RESIDENTIAL_STOREY_PITCH) / 2,
            0.018,
            w,
            0.065,
            0.13,
            frame,
          );
        if (panel.normal.x < 0) {
          add(
            frames,
            x + w * 0.22,
            bottom + 1.15,
            0.025,
            0.065,
            2.2,
            0.14,
            frame,
          );
          add(
            fittings,
            x + w * 0.1,
            bottom + 1.12,
            0.13,
            0.028,
            0.5,
            0.035,
            "#d2d6c6",
          );
          add(
            fittings,
            x - w * 0.38,
            bottom + 0.58,
            0.11,
            0.22,
            0.32,
            0.035,
            "#c2cac4",
          );
          for (let i = 0; i < 4; i++)
            add(
              fittings,
              x - w * 0.38,
              bottom + 0.47 + i * 0.06,
              0.132,
              0.18,
              0.012,
              0.016,
              "#6d7c78",
            );
        }
      } else {
        const pw = w / o.panes;
        for (let pane = 0; pane < o.panes; pane++) {
          const px = x - w / 2 + (pane + 0.5) * pw;
          add(glass, px, y, -0.055, pw - 0.06, h - 0.06, 0.022, "#819fac");
          add(interiors, px, y, -0.26, pw - 0.055, h - 0.06, 0.03, "#53626a");
          if (pane)
            add(
              frames,
              x - w / 2 + pane * pw,
              y,
              0.022,
              0.043,
              h,
              0.14,
              "#e2e8e4",
            );
          const curtainH = h * ((index + pane) % 4 === 0 ? 0.9 : 0.54);
          for (let pleat = 0; pleat < 8; pleat++)
            add(
              interiors,
              px - pw / 2 + 0.045 + ((pleat + 0.5) * (pw - 0.09)) / 8,
              y - h / 2 + curtainH / 2 + 0.03,
              -0.17 + (pleat % 2) * 0.013,
              (pw - 0.09) / 8 + 0.002,
              curtainH,
              0.025,
              pleat % 2 ? "#d9ddd4" : "#bfc9c8",
            );
        }
        add(
          frames,
          x,
          y - h / 2 - 0.025,
          0.06,
          w + 0.17,
          0.055,
          0.23,
          "#d8ddd4",
        );
        if (o.shutter > 0) {
          add(
            fittings,
            x,
            y + h / 2 + 0.06,
            0.07,
            w + 0.09,
            0.12,
            0.16,
            "#c9d0c8",
          );
          const n = Math.ceil((h * o.shutter) / 0.055);
          for (let slat = 0; slat < n; slat++)
            add(
              fittings,
              x,
              y + h / 2 - ((slat + 0.5) * h * o.shutter) / n,
              0.065,
              w - 0.04,
              (h * o.shutter) / n - 0.005,
              0.035,
              slat % 2 ? "#bec8c2" : "#cbd2c9",
            );
        }
      }
    });
    const { wall, base } = residentialWallGeometry(panel);
    const rotation = horizontalBasisRotation(panel.tangent, panel.normal);
    const address =
      panel.source.buildingId === "DEST_DESTLIKA0000SG1v" &&
      panel.source.profile === "glass-stair" &&
      panel.normal.x < 0;
    return {
      wall,
      base,
      rotation,
      frames,
      glass,
      interiors,
      fittings,
      stair,
      address,
    };
  }, [panel]);
  useEffect(
    () => () => {
      model.wall.dispose();
      model.base?.dispose();
    },
    [model],
  );
  return (
    <group
      name={`Residential ${panel.source.profile}, source ${panel.source.buildingId} wall ${panel.source.sourceWallIndex}`}
      position={panel.origin}
      quaternion={model.rotation}
    >
      <mesh geometry={model.wall} castShadow receiveShadow>
        <meshStandardMaterial
          color="#c6cbbb"
          roughness={0.96}
          bumpMap={grain}
          bumpScale={0.0025}
        />
      </mesh>
      {model.base ? (
        <mesh geometry={model.base} receiveShadow>
          <meshStandardMaterial color="#8f9386" roughness={0.96} />
        </mesh>
      ) : null}
      <FacadeBatch boxes={model.interiors} />
      <FacadeBatch boxes={model.frames} />
      <FacadeBatch boxes={model.fittings} />
      <FacadeBatch boxes={model.glass} glass />
      {model.address ? (
        <mesh
          position={[
            (panel.bounds.left + panel.bounds.right) / 2,
            panel.bounds.bottom + 2.43,
            0.09,
          ]}
        >
          <planeGeometry args={[1.3, 0.17]} />
          <meshStandardMaterial map={sign} roughness={0.78} />
        </mesh>
      ) : null}
    </group>
  );
};

const TowerInterior = ({ tower }: { tower: ResidentialTower }) => {
  const model = useMemo(() => {
    const boxes: Box[] = [],
      rails: { a: [number, number, number]; b: [number, number, number] }[] =
        [];
    const point = (
      u: number,
      y: number,
      d: number,
    ): [number, number, number] => [
      tower.center[0] + tower.axis[0] * u + tower.inward[0] * d,
      y,
      tower.center[1] + tower.axis[1] * u + tower.inward[1] * d,
    ];
    const add = (
      u: number,
      y: number,
      d: number,
      w: number,
      h: number,
      depth: number,
      color: string,
    ) =>
      boxes.push({
        position: point(u, y, d),
        scale: [w, h, depth],
        rotationY: -Math.atan2(tower.axis[1], tower.axis[0]),
        color,
      });
    for (let floor = 0; floor < 5; floor++) {
      const y = tower.bottom + 0.85 + floor * RESIDENTIAL_STOREY_PITCH;
      add(
        0,
        y - 0.075,
        0.45,
        Math.min(2.35, tower.width - 0.1),
        0.15,
        1.0,
        "#9ba397",
      );
      if (floor === 4) continue;
      for (let half = 0; half < 2; half++) {
        const startY = y + (half * RESIDENTIAL_STOREY_PITCH) / 2,
          u = half ? 0.55 : -0.55;
        for (let step = 0; step < 10; step++) {
          const t = (step + 0.5) / 10,
            d = half ? 3.25 - t * 2.35 : 0.9 + t * 2.35;
          add(
            u,
            startY + (((step + 1) / 10) * RESIDENTIAL_STOREY_PITCH) / 2 - 0.07,
            d,
            0.9,
            0.14,
            0.25,
            "#a2aaa0",
          );
        }
        add(
          0,
          startY + RESIDENTIAL_STOREY_PITCH / 2 - 0.075,
          half ? 0.45 : 3.7,
          2.3,
          0.15,
          0.9,
          "#9ba397",
        );
        for (const side of [-1, 1]) {
          const ru = u + side * 0.46,
            d0 = half ? 3.25 : 0.9,
            d1 = half ? 0.9 : 3.25;
          rails.push({
            a: point(ru, startY + 0.92, d0),
            b: point(ru, startY + RESIDENTIAL_STOREY_PITCH / 2 + 0.92, d1),
          });
          for (let i = 0; i <= 4; i++) {
            const t = i / 4,
              ry = startY + (t * RESIDENTIAL_STOREY_PITCH) / 2,
              d = d0 + t * (d1 - d0);
            rails.push({ a: point(ru, ry, d), b: point(ru, ry + 0.92, d) });
          }
        }
      }
    }
    return { boxes, rails };
  }, [tower]);
  return (
    <group name="Interpreted stair landings and yellow rails behind the glass">
      <FacadeBatch boxes={model.boxes} />
      {model.rails.map((rail, i) => (
        <FacadeRail key={i} {...rail} color="#b9a44b" />
      ))}
    </group>
  );
};

const ResidentialGrounds = ({
  data,
  towers,
}: {
  data: NeighborhoodData;
  towers: ResidentialTower[];
}) => {
  const model = useMemo(() => {
    const sorted = [...towers].sort((a, b) => a.apex[0] - b.apex[0]),
      zones: [number, number][][] = [];
    const rect = (x0: number, x1: number, z0: number, z1: number) =>
      zones.push([
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ]);
    rect(50.9, 172.7, 65.8, 67.4);
    rect(50.9, 172.7, 70.7, 73.12);
    towers.forEach((t) => rect(t.apex[0] - 2.2, t.apex[0] + 2.2, 67.4, 70.7));
    const paving = groundSurfaceGeometry(
      data,
      zones.map((polygon) => ({
        polygon,
        color: "#919b8c",
        pitch: [0.105, 0.21],
        gap: 0.004,
        stagger: true,
      })),
      0.003,
    );
    const boxes: Box[] = [];
    for (let i = 0; i < sorted.length - 1; i++) {
      const l = sorted[i].apex[0] + 2.5,
        r = sorted[i + 1].apex[0] - 2.5;
      if (r <= l) continue;
      for (let brick = 0; brick < Math.ceil((r - l) / 0.25); brick++) {
        const x = l + ((brick + 0.5) * (r - l)) / Math.ceil((r - l) / 0.25),
          z = 67.55,
          y = terrainSurfaceHeight(data, x, z);
        for (let course = 0; course < 2; course++)
          boxes.push({
            position: [x, y + 0.06 + course * 0.075, z],
            scale: [(r - l) / Math.ceil((r - l) / 0.25) - 0.008, 0.07, 0.22],
            color: "#b6b396",
          });
      }
      for (let shrub = 0; shrub < Math.floor((r - l) / 1.3); shrub++) {
        const x = l + 0.6 + shrub * 1.3,
          z = 69.15,
          y = terrainSurfaceHeight(data, x, z);
        boxes.push({
          position: [x, y + 0.56, z],
          scale: [1.32, 1.12, 0.8],
          color: shrub % 3 ? "#607345" : "#72804c",
        });
      }
    }
    // The clearest panorama entrance has aggregate-concrete refuse screens.
    const x = 160.15,
      z = 68.9,
      floor = terrainSurfaceHeight(data, x, z);
    for (const side of [-1, 1])
      boxes.push({
        position: [x + side * 0.73, floor + 0.85, z],
        scale: [0.16, 1.7, 1.55],
        color: "#8a8878",
      });
    boxes.push({
      position: [x, floor + 0.85, z + 0.7],
      scale: [1.6, 1.7, 0.16],
      color: "#8a8878",
    });
    boxes.push({
      position: [x, floor + 0.72, z - 0.73],
      scale: [1.3, 1.4, 0.07],
      color: "#c4cec7",
    });
    for (let bar = 0; bar < 11; bar++)
      boxes.push({
        position: [x - 0.6 + bar * 0.12, floor + 0.72, z - 0.78],
        scale: [0.012, 1.35, 0.025],
        color: "#8e9b94",
      });
    return { paving, boxes };
  }, [data, towers]);
  useEffect(() => () => model.paving.dispose(), [model]);
  return (
    <group name="Photo-guided north approaches, brick planting edges and refuse screens">
      <mesh geometry={model.paving} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <FacadeBatch boxes={model.boxes} />
    </group>
  );
};

export const ResidentialBlock = ({ data }: { data: NeighborhoodData }) => {
  const panels = useMemo(() => residentialPanels(data), [data]);
  const towers = useMemo(() => residentialTowers(panels), [panels]);
  const retained = useMemo(
    () => geometry(residentialRetainedWalls(data, panels)),
    [data, panels],
  );
  const grain = useMemo(renderGrain, []),
    sign = useMemo(addressTexture, []);
  useEffect(
    () => () => {
      retained.dispose();
      grain.dispose();
      sign.dispose();
    },
    [retained, grain, sign],
  );
  return (
    <group name="Zscherbener Strasse residential row, surveyed shells and photo-guided north facade">
      <mesh geometry={retained} castShadow receiveShadow>
        <meshStandardMaterial
          color="#c6cbbb"
          roughness={0.96}
          bumpMap={grain}
          bumpScale={0.0025}
          side={DoubleSide}
        />
      </mesh>
      {panels.map((panel) => (
        <ResidentialFacade
          key={`${panel.source.buildingId}:${panel.source.sourceWallIndex}`}
          panel={panel}
          grain={grain}
          sign={sign}
        />
      ))}
      {towers.map((tower) => (
        <TowerInterior key={tower.key} tower={tower} />
      ))}
      <ResidentialGrounds data={data} towers={towers} />
    </group>
  );
};
