import { useEffect, useMemo } from "react";
import { BufferGeometry, Color, DataTexture, Float32BufferAttribute, RepeatWrapping, RGBAFormat } from "three";
import { ENTRANCE_PAVING, NORTH_BIKE_PARKING, NORTH_SIDE_ACCESS } from "./schoolNorthLayout";
import { SCHOOL_PATH_THEME } from "./schoolPathTheme";

type Rect = { x0: number; x1: number; z0: number; z1: number };
type Ground = (x: number, z: number) => number;
type Tile = Rect & { color: string; top: number; gap: number; bevel: number };
const noise = (x: number, z: number) => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// Rectangular cuts retain the slab bond around the smaller stone manhole bed.
const subtract = (a: Rect, b: Rect): Rect[] => {
  const x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1);
  const z0 = Math.max(a.z0, b.z0), z1 = Math.min(a.z1, b.z1);
  if (x0 >= x1 || z0 >= z1) return [a];
  return [
    { ...a, x1: x0 }, { ...a, x0: x1 },
    { x0, x1, z0: a.z0, z1: z0 }, { x0, x1, z0: z1, z1: a.z1 },
  ].filter((r) => r.x1 - r.x0 > 0.012 && r.z1 - r.z0 > 0.012);
};

const buildPaving = (ground: Ground, cover: readonly number[]) => {
  const tiles: Tile[] = [], beds: Rect[] = [];
  const { surfaceHeight, sidewalkFront, sidewalkBack, stairFoot, slabHalfWidth } = ENTRANCE_PAVING;
  const coverBed = { x0: cover[0] - 0.58, x1: cover[0] + 0.58, z0: cover[2] - 0.58, z1: cover[2] + 0.58 };
  const zone = (rect: Rect, width: number, length: number, color: string, stagger = false, exclusion?: Rect,
    top = surfaceHeight, gap = 0.005, bevel = 0.003) => {
    beds.push(rect);
    for (let row = 0, z = rect.z0; z < rect.z1 - 0.001; row++, z += length) {
      const shift = stagger && row % 2 ? width / 2 : 0;
      for (let x = rect.x0 - shift; x < rect.x1 - 0.001; x += width) {
        const cell = { x0: Math.max(rect.x0, x), x1: Math.min(rect.x1, x + width), z0: z, z1: Math.min(rect.z1, z + length) };
        if (cell.x1 - cell.x0 < 0.015 || cell.z1 - cell.z0 < 0.015) continue;
        for (const cut of exclusion ? subtract(cell, exclusion) : [cell]) tiles.push({ ...cut, color, top, gap, bevel });
      }
    }
  };

  // Layout follows the aerial; bond and material changes follow the ground photo.
  zone({ x0: -26, x1: 30, z0: sidewalkFront, z1: sidewalkBack }, 0.105, 0.21, "#7d8179", true);
  zone({ x0:NORTH_SIDE_ACCESS.leftX,x1:NORTH_SIDE_ACCESS.rightX,z0:NORTH_SIDE_ACCESS.frontZ,z1:NORTH_SIDE_ACCESS.backZ },.105,.21,"#858a7f",true);
  zone({ x0: -slabHalfWidth, x1: slabHalfWidth, z0: sidewalkBack, z1: stairFoot },
    slabHalfWidth * 2 / 14, slabHalfWidth * 2 / 14, SCHOOL_PATH_THEME.center, false, coverBed, surfaceHeight, 0.007, 0.004);
  for (const side of [-1, 1]) {
    zone({ x0: side < 0 ? -4.25 : slabHalfWidth, x1: side < 0 ? -slabHalfWidth : 4.25,
      z0: sidewalkBack, z1: -3.4 }, 0.085, 0.10, SCHOOL_PATH_THEME.edge, true);
    const center = NORTH_BIKE_PARKING.centersX[side < 0 ? 0 : 1];
    zone({ x0: center - NORTH_BIKE_PARKING.padHalfWidth, x1: center + NORTH_BIKE_PARKING.padHalfWidth,
      z0: NORTH_BIKE_PARKING.padFrontZ, z1: stairFoot }, 0.105, 0.21, "#858a7f", true);
    zone({ x0: side < 0 ? center - NORTH_BIKE_PARKING.padHalfWidth : 4.25,
      x1: side < 0 ? -4.25 : center + NORTH_BIKE_PARKING.padHalfWidth,
      z0: stairFoot, z1: NORTH_BIKE_PARKING.padBackZ }, 0.105, 0.21, "#858a7f", true);
  }
  zone(coverBed, 0.085, 0.085, "#827f73", true);
  zone({ x0: -26, x1: 30, z0: sidewalkFront - 0.15, z1: sidewalkFront }, 0.95, 0.15,
    "#969c92", false, undefined, surfaceHeight + 0.055, 0.006, 0.01);

  const positions: number[] = [], colors: number[] = [], uvs: number[] = [];
  const quad = (corners: [number, number, number][], color: Color) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...corners[i]);
      colors.push(color.r, color.g, color.b);
      uvs.push(corners[i][0] * 8, corners[i][2] * 8);
    }
  };
  const point = (x: number, z: number, height: number): [number, number, number] => [x, ground(x, z) + height, z];
  for (const tile of tiles) {
    const g = tile.gap / 2, b = tile.bevel;
    const x0 = tile.x0 + g, x1 = tile.x1 - g, z0 = tile.z0 + g, z1 = tile.z1 - g;
    if (x1 - x0 <= 2 * b || z1 - z0 <= 2 * b) continue;
    const tint = 0.94 + noise(tile.x0, tile.z0) * 0.11 + 0.025 * Math.sin(tile.x0 * 0.8 + tile.z0 * 1.3);
    const color = new Color(tile.color).multiplyScalar(tint);
    const outer = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
    const inner = [[x0 + b, z0 + b], [x0 + b, z1 - b], [x1 - b, z1 - b], [x1 - b, z0 + b]];
    quad(inner.map(([x, z]) => point(x, z, tile.top)), color);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const a = outer[i], c = outer[j], d = inner[i], e = inner[j];
      quad([point(a[0], a[1], tile.top - b), point(c[0], c[1], tile.top - b),
        point(e[0], e[1], tile.top), point(d[0], d[1], tile.top)], color.clone().multiplyScalar(0.94));
      quad([point(a[0], a[1], 0.01), point(c[0], c[1], 0.01),
        point(c[0], c[1], tile.top - b), point(a[0], a[1], tile.top - b)], color.clone().multiplyScalar(0.84));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();

  // A separate joint bed hides the aerial's baked shadows beneath the new paving.
  const basePositions: number[] = [];
  for (const rect of beds) {
    for (let x = rect.x0; x < rect.x1; x += 0.25) {
      for (let z = rect.z0; z < rect.z1; z += 0.25) {
        const corners = [[x, z], [x, Math.min(rect.z1, z + 0.25)],
          [Math.min(rect.x1, x + 0.25), Math.min(rect.z1, z + 0.25)], [Math.min(rect.x1, x + 0.25), z]];
        for (const i of [0, 1, 2, 0, 2, 3]) basePositions.push(...point(corners[i][0], corners[i][1], 0.012));
      }
    }
  }
  const bed = new BufferGeometry();
  bed.setAttribute("position", new Float32BufferAttribute(basePositions, 3));
  bed.computeVertexNormals();
  return { geometry, bed };
};

export const SchoolEntrancePaving = ({ ground, cover }: { ground: Ground; cover: readonly number[] }) => {
  const paving = useMemo(() => buildPaving(ground, cover), [ground, cover]);
  const grain = useMemo(() => {
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) {
      const v = 100 + Math.round(noise(i % 64, Math.floor(i / 64)) * 55);
      pixels.set([v, v, v, 255], i * 4);
    }
    const texture = new DataTexture(pixels, 64, 64, RGBAFormat);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useEffect(() => () => { paving.geometry.dispose(); paving.bed.dispose(); }, [paving]);
  useEffect(() => () => grain.dispose(), [grain]);
  return <group name="Photo-matched entrance paving and paths">
    <mesh geometry={paving.bed} receiveShadow>
      <meshStandardMaterial color="#64675e" roughness={1} />
    </mesh>
    <mesh geometry={paving.geometry} receiveShadow>
      <meshStandardMaterial vertexColors bumpMap={grain} bumpScale={0.005} roughness={0.96} />
    </mesh>
    {[2.5, 0.8, -2.5].map((x) => <group key={x} position={[x, ground(x, ENTRANCE_PAVING.stairFoot - 0.32) + ENTRANCE_PAVING.surfaceHeight + 0.003, ENTRANCE_PAVING.stairFoot - 0.32]}>
      <mesh receiveShadow>
        <boxGeometry args={[1.10, 0.008, 0.28]} />
        <meshStandardMaterial color="#545c58" roughness={0.86} metalness={0.25} />
      </mesh>
      {Array.from({ length: 19 }, (_, i) => <mesh key={i} position={[(i - 9) * 0.054, 0.006, 0]}>
        <boxGeometry args={[0.019, 0.005, 0.25]} />
        <meshStandardMaterial color="#8a9187" roughness={0.73} metalness={0.35} />
      </mesh>)}
    </group>)}
  </group>;
};
