import { useEffect, useMemo } from "react";
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { UTILITY_SHED_ID } from "./awoLayout";

const timberTexture = () => {
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const colors = ["#8e7352", "#806344", "#997d58", "#876d4e", "#786345", "#917858", "#826b4d", "#9a805e"];
  for (let board = 0; board < 8; board++) {
    ctx.fillStyle = colors[board]; ctx.fillRect(board * 32, 0, 32, 512);
    ctx.fillStyle = "#51442f"; ctx.fillRect(board * 32, 0, 1.5, 512);
    for (let grain = 0; grain < 13; grain++) {
      ctx.strokeStyle = grain % 3 === 0 ? "#b59a6e55" : "#4e402d33"; ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let y = 0; y <= 512; y += 8) {
        const x = board * 32 + 3 + grain * 2.1 + Math.sin(y / 61 + board * 3 + grain) * 1.3;
        if (y) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping; texture.anisotropy = 8;
  return texture;
};

export const UtilityShed = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => {
    const building = data.buildings.find(b => b.id === UTILITY_SHED_ID)!;
    const geometry = (positions: number[], walls: boolean) => {
      const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(positions, 3));
      if (walls) {
        const uv: number[] = [];
        for (let i = 0; i < positions.length; i += 9) {
          const a = new Vector3(...positions.slice(i, i + 3) as [number, number, number]);
          const b = new Vector3(...positions.slice(i + 3, i + 6) as [number, number, number]);
          const c = new Vector3(...positions.slice(i + 6, i + 9) as [number, number, number]);
          const normal = b.sub(a).cross(c.sub(a));
          for (let j = 0; j < 9; j += 3) uv.push((Math.abs(normal.x) > Math.abs(normal.z) ? positions[i + j + 2] : positions[i + j]) / 0.96, positions[i + j + 1] / 2.0);
        }
        g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
      }
      g.computeVertexNormals(); return g;
    };
    return { walls: geometry(building.walls, true), roof: geometry(building.roofs, false), timber: timberTexture() };
  }, [data]);
  useEffect(() => () => { model.walls.dispose(); model.roof.dispose(); model.timber.dispose(); }, [model]);
  return <group name="User-identified wooden utility storage shed, measured footprint">
    <mesh geometry={model.walls} castShadow receiveShadow><meshStandardMaterial map={model.timber} roughness={0.96} side={DoubleSide} /></mesh>
    <mesh geometry={model.roof} castShadow receiveShadow><meshStandardMaterial color="#39443b" roughness={0.97} side={DoubleSide} /></mesh>
  </group>;
};
