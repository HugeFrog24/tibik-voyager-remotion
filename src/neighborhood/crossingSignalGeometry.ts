import { CylinderGeometry, ExtrudeGeometry, Shape } from "three";
import { SIGNAL_HEAD_PROFILE } from "./zscherbenerSignalsLayout.ts";

export const signalHousingGeometry = (
  kind: keyof typeof SIGNAL_HEAD_PROFILE,
) => {
  const { width: w, height: h } = SIGNAL_HEAD_PROFILE[kind],
    r = 0.028;
  const s = new Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 1,
    curveSegments: 4,
    steps: 1,
  });
  return g.translate(0, 0, -0.08);
};

/** Open upper/side shade. No end caps: a front ray must reach the lens. */
export const signalVisorGeometry = (radius: number) => {
  const g = new CylinderGeometry(
    radius * 1.1,
    radius * 1.1,
    0.21,
    24,
    1,
    true,
    Math.PI * 0.35,
    Math.PI * 1.3,
  );
  return g.rotateX(Math.PI / 2).translate(0, 0, 0.2);
};
