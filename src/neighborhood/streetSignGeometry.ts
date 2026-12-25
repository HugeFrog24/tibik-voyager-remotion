import { ExtrudeGeometry, Shape, ShapeGeometry } from "three";
import type { StreetSignKind } from "./zscherbenerSignsLayout.ts";

/** Physical sheet silhouette and separately printed front. Back caps remain metal. */
export const streetSignGeometry = (
  kind: StreetSignKind,
  width: number,
  height: number,
) => {
  const s = new Shape(),
    w = width / 2,
    h = height / 2;
  if (["no-stopping", "no-parking"].includes(kind)) {
    s.absellipse(0, 0, w, h, 0, Math.PI * 2, false, 0);
  } else if (kind === "priority") {
    s.moveTo(0, h);
    s.lineTo(w, 0);
    s.lineTo(0, -h);
    s.lineTo(-w, 0);
    s.closePath();
  } else if (kind === "children" || kind === "yield") {
    const flip = kind === "yield" ? -1 : 1;
    s.moveTo(0, h * flip);
    s.lineTo(-w, -h * flip);
    s.lineTo(w, -h * flip);
    s.closePath();
  } else {
    const r = Math.min(0.025, height / 8);
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
  }
  const body = new ExtrudeGeometry(s, {
    depth: 0.004,
    bevelEnabled: false,
    curveSegments: 24,
  });
  body.translate(0, 0, -0.002);
  const face = new ShapeGeometry(s, 24),
    p = face.getAttribute("position"),
    uv = face.getAttribute("uv");
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, 0.5 + p.getX(i) / width, 0.5 + p.getY(i) / height);
  body.computeBoundingBox();
  face.computeBoundingBox();
  return { body, face };
};
