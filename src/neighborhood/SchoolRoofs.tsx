import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BoxGeometry, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Object3D, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";
import { terrainHeight, type NeighborhoodData } from "./neighborhoodData";
import { hallRoofPoint, isDetailedHallRoofTriangle, SCHOOL_BUILDING_ID, SCHOOL_CLERESTORIES, SCHOOL_HALL_ROOFS, type RoofPoint } from "./schoolRoofLayout";
import { GLASS_MATERIAL } from "./glassMaterials";
import { clerestoryFrame } from "./schoolClerestoryLayout";

type Beam = { from: RoofPoint; to: RoofPoint; width: number; height: number; color: string };
const Beams = ({ beams }: { beams: Beam[] }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const object = new Object3D();
    beams.forEach((beam, i) => {
      const a = new Vector3(...beam.from), b = new Vector3(...beam.to);
      object.position.copy(a).add(b).multiplyScalar(0.5);
      object.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), b.clone().sub(a).normalize());
      object.scale.set(beam.width, beam.height, a.distanceTo(b));
      object.updateMatrix();
      ref.current!.setMatrixAt(i, object.matrix);
      ref.current!.setColorAt(i, new Color(beam.color));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [beams]);
  return <instancedMesh ref={ref} args={[undefined, undefined, beams.length]} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color="white" roughness={0.78} metalness={0.30} />
  </instancedMesh>;
};

const makeMembrane = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(128, 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 128; x++) {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      const lap = x < 2 || y < 2 ? 10 : 0;
      const shade = 207 + Math.floor((n - Math.floor(n)) * 13) - lap;
      pixels.data.set([shade - 2, shade, shade + 1, 255], (y * 128 + x) * 4);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};

const makeRoofs = (data: NeighborhoodData) => {
  const source = data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs;
  const positions: number[] = [], shellPositions: number[] = [], edges = new Map<string, { a: RoofPoint; b: RoofPoint; count: number }>();
  const key = (p: RoofPoint) => p.map((v) => v.toFixed(3)).join(",");
  for (let i = 0; i < source.length; i += 9) {
    if (isDetailedHallRoofTriangle(source, i)) continue;
    positions.push(...source.slice(i, i + 9));
    const points = [0, 3, 6].map((j) => source.slice(i + j, i + j + 3) as RoofPoint);
    for (let j = 0; j < 3; j++) {
      const a = points[j], b = points[(j + 1) % 3];
      const id = [key(a), key(b)].sort().join("|");
      const edge = edges.get(id);
      if (edge) edge.count++;
      else edges.set(id, { a, b, count: 1 });
    }
  }
  const beams: Beam[] = [];
  for (const edge of edges.values()) {
    if (edge.count !== 1 || new Vector3(...edge.a).distanceTo(new Vector3(...edge.b)) < 0.25) continue;
    beams.push({ from: [edge.a[0], edge.a[1] + 0.035, edge.a[2]], to: [edge.b[0], edge.b[1] + 0.035, edge.b[2]],
      width: 0.12, height: 0.055, color: "#879396" });
  }
  const quad = (a: RoofPoint, b: RoofPoint, c: RoofPoint, d: RoofPoint) => shellPositions.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const hall of SCHOOL_HALL_ROOFS) {
    const across = 24, along = hall.bays * 16;
    for (let j = 0; j < along; j++) {
      for (let i = 0; i < across; i++) {
        // North-up footprint; clockwise top winding yields upward normals.
        quad(hallRoofPoint(hall, i / across, j / along), hallRoofPoint(hall, i / across, (j + 1) / along),
          hallRoofPoint(hall, (i + 1) / across, (j + 1) / along), hallRoofPoint(hall, (i + 1) / across, j / along));
      }
    }
    // Close the undulating fascia down to the measured wall-top envelope.
    for (const side of [0, 1]) {
      for (let j = 0; j < along; j++) {
        const a = hallRoofPoint(hall, side, j / along), b = hallRoofPoint(hall, side, (j + 1) / along);
        const c = hallRoofPoint(hall, side, (j + 1) / along, false), d = hallRoofPoint(hall, side, j / along, false);
        c[1] -= 0.07; d[1] -= 0.07;
        quad(a, b, c, d);
      }
      for (let i = 0; i < across; i++) {
        const a = hallRoofPoint(hall, i / across, side), b = hallRoofPoint(hall, (i + 1) / across, side);
        const c = hallRoofPoint(hall, (i + 1) / across, side, false), d = hallRoofPoint(hall, i / across, side, false);
        c[1] -= 0.07; d[1] -= 0.07;
        quad(a, b, c, d);
      }
    }
    // Narrow joint caps follow each shallow span camber rather than a flat stripe.
    for (let bay = 0; bay <= hall.bays; bay++) {
      for (let i = 0; i < across; i++) {
        const a = hallRoofPoint(hall, i / across, bay / hall.bays), b = hallRoofPoint(hall, (i + 1) / across, bay / hall.bays);
        a[1] += 0.012; b[1] += 0.012;
        beams.push({ from: a, to: b, width: 0.055, height: 0.025, color: "#909c9e" });
      }
    }
    // Low courtyard eave: gutter channel and downpipes at its ends.
    const a = hallRoofPoint(hall, hall.innerEdge, 0, false), b = hallRoofPoint(hall, hall.innerEdge, 1, false);
    const outward = hall.innerEdge === 1 ? 0.12 : -0.12;
    a[0] += outward; b[0] += outward; a[1] -= 0.08; b[1] -= 0.08;
    beams.push({ from: a, to: b, width: 0.20, height: 0.06, color: "#68777b" });
    for (const edge of [-0.105, 0.105]) beams.push({ from: [a[0] + edge, a[1] + 0.045, a[2]],
      to: [b[0] + edge, b[1] + 0.045, b[2]], width: 0.025, height: 0.11, color: "#8d9a9c" });
    for (const p of [a, b]) beams.push({ from: p, to: [p[0], terrainHeight(data, p[0], p[2]) + 0.15, p[2]],
      width: 0.075, height: 0.075, color: "#77888b" });
  }
  const geometry = (p: number[]) => {
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(p, 3));
    const uv: number[] = [];
    for (let i = 0; i < p.length; i += 3) uv.push(p[i] / 1.2, p[i + 2] / 6);
    result.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    result.computeVertexNormals();
    return result;
  };
  return { sheets: geometry(positions), shells: geometry(shellPositions), beams };
};

export const Clerestory = ({ band, clipRange }: { band: typeof SCHOOL_CLERESTORIES[number];clipRange?:[number,number] }) => {
  const {width,center,quaternion,count}=clerestoryFrame(band);
  const left=clipRange?.[0]??-width/2,right=clipRange?.[1]??width/2;
  const croppedWidth=right-left,cropCenter=(left+right)/2;
  const frames = useMemo(() => {
    const box = new BoxGeometry(0.045, band.height - 0.10, 0.10);
    // One static geometry for the full band of narrow mullions.
    const merged = new BufferGeometry(), positions: number[] = [];
    const expanded = box.toNonIndexed(), p = expanded.getAttribute("position");
    for (let i = 0; i <= count; i++) {
      const axis=width*(i/count-.5),a=clipRange?Math.max(left,axis-.0225):axis-.0225,b=clipRange?Math.min(right,axis+.0225):axis+.0225;
      if(b<=a)continue;
      for (let j = 0; j < p.count; j++) positions.push(p.getX(j)*(b-a)/.045+(a+b)/2, p.getY(j), p.getZ(j));
    }
    box.dispose(); expanded.dispose();
    merged.setAttribute("position", new Float32BufferAttribute(positions, 3));
    merged.computeVertexNormals();
    return merged;
  }, [band.height, width, count, left, right, clipRange]);
  useEffect(() => () => frames.dispose(), [frames]);
  return <group name="Raised roof clerestory" position={center} quaternion={quaternion}>
    <mesh receiveShadow position={[cropCenter,0,0]}>
      <boxGeometry args={[croppedWidth, band.height - 0.16, 0.06]} />
      <meshPhysicalMaterial {...GLASS_MATERIAL} />
    </mesh>
    <mesh geometry={frames} castShadow>
      <meshStandardMaterial color="#c2c9c6" roughness={0.73} />
    </mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[cropCenter, side * (band.height / 2 - 0.055), 0]}>
      <boxGeometry args={[croppedWidth + (clipRange?0:.08), 0.10, 0.16]} />
      <meshStandardMaterial color="#a6b0ae" roughness={0.80} />
    </mesh>)}
  </group>;
};

export const SchoolRoofs = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => makeRoofs(data), [data]);
  const blankStep = useMemo(() => {
    const source = data.buildings.find(b => b.id === SCHOOL_BUILDING_ID)!.walls;
    const positions = data.schoolRoofStepFacades.filter(f => !f.glazed).flatMap(f => f.sourceTriangleOffsets.flatMap(offset => source.slice(offset, offset + 9)));
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals(); return geometry;
  }, [data]);
  const membrane = useMemo(makeMembrane, []);
  useEffect(() => () => { model.sheets.dispose(); model.shells.dispose(); }, [model]);
  useEffect(() => () => membrane.dispose(), [membrane]);
  useEffect(() => () => blankStep.dispose(), [blankStep]);
  return <group name="Halle Atrium roof reconstruction">
    <mesh geometry={model.sheets} castShadow receiveShadow>
      <meshStandardMaterial color="#748185" map={membrane} bumpMap={membrane} bumpScale={0.012} roughness={0.91} side={DoubleSide} />
    </mesh>
    <mesh geometry={model.shells} castShadow receiveShadow>
      <meshStandardMaterial color="#7b8b91" map={membrane} bumpMap={membrane} bumpScale={0.008} roughness={0.88} side={DoubleSide} />
    </mesh>
    <Beams beams={model.beams} />
    <mesh geometry={blankStep} castShadow receiveShadow name="Solid white southern roof-level wall, user from-to correction">
      <meshStandardMaterial color="#dadcd2" roughness={0.92} side={DoubleSide} />
    </mesh>
    {SCHOOL_CLERESTORIES.map((band, i) => <Clerestory key={i} band={band} />)}
  </group>;
};
