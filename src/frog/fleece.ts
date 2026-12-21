import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const FROG_COLORS = {
  olive: "#5c7140",
  oliveShadow: "#405529",
  cream: "#e8dcc0",
  creamShadow: "#cbb996",
  eyeFur: "#f3eddf",
  mouth: "#cf2635",
  iris: "#168e95",
  pupil: "#101418",
} as const;

const cache = new Map<string, CanvasTexture>();

/** A deterministic fleece tile; fine direction-changing fibres keep the
 * silhouette soft at different export resolutions without a photo bake. */
export const fleeceTexture = (base: string, seed: number) => {
  const key = `${base}:${seed}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create fleece texture");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  let state = seed >>> 0;
  const random = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < 34000; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const length = 2.5 + random() * 5;
    const angle = -0.5 + random();
    const light = random() > 0.51;
    ctx.strokeStyle = light
      ? `rgba(255,243,210,${0.035 + random() * 0.08})`
      : `rgba(26,35,17,${0.04 + random() * 0.08})`;
    ctx.lineWidth = 0.55 + random() * 0.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.sin(angle) * length * 0.65 + (random() - 0.5) * 3, y + length * 0.45, x + Math.sin(angle) * length, y + length);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1.05, 1.05);
  texture.anisotropy = 8;
  cache.set(key, texture);
  return texture;
};
