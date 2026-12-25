import { CanvasTexture, SRGBColorSpace } from "three";

export const vehiclePlateTexture = (text: string) => {
  const c = document.createElement("canvas");
  c.width = 520;
  c.height = 110;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e4e6d9";
  ctx.fillRect(0, 0, 520, 110);
  ctx.strokeStyle = "#222b2c";
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 512, 102);
  ctx.fillStyle = "#204e83";
  ctx.fillRect(8, 8, 42, 94);
  ctx.fillStyle = "#f2d85b";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.arc(29 + Math.sin(a) * 11, 31 + Math.cos(a) * 11, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "white";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("D", 20, 86);
  ctx.fillStyle = "#172022";
  ctx.font = "bold 66px monospace";
  ctx.textAlign = "center";
  ctx.fillText(text, 286, 80);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};
