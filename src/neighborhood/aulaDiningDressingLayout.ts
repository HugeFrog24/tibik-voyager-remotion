import { aulaDining, type AulaRegistration } from "./aulaLayout.ts";
import { groundNoise } from "./groundSurfaceGeometry.ts";

export const AULA_TABLE_TOP = 0.7685;
export const aulaDiningDressingLayout = (room: AulaRegistration) => {
  const thermoses = aulaDining(room).tables.map((table, i) => ({
    id: `${table.id}-thermos`,
    table,
    u: (groundNoise(i + 4, 11) - 0.5) * 0.22,
    v:
      table.id === "dining-6"
        ? -0.64 + (groundNoise(i, 9) - 0.5) * 0.16
        : (groundNoise(i + 2, 8) > 0.5 ? 1 : -1) *
          (0.18 + 0.45 * groundNoise(i + 2, 8)),
    yaw: groundNoise(i + 2, 19) * Math.PI * 2,
  }));
  const meal = [
    { kind: "plate", u: 0.035, v: 0.49, width: 0.265, length: 0.265 },
    { kind: "bowl", u: -0.19, v: 0.14, width: 0.16, length: 0.16 },
    { kind: "cup", u: 0.19, v: -0.03, width: 0.115, length: 0.09 },
    { kind: "fork", u: 0.025, v: 0.275, width: 0.22, length: 0.022 },
    { kind: "knife", u: 0.06, v: 0.735, width: 0.22, length: 0.025 },
    { kind: "spoon", u: -0.15, v: -0.055, width: 0.16, length: 0.035 },
    { kind: "napkins", u: -0.16, v: 0.86, width: 0.14, length: 0.15 },
  ].map((item, i) => ({
    ...item,
    u: item.u + (groundNoise(i, 3) - 0.5) * 0.012,
    v: item.v + (groundNoise(i, 5) - 0.5) * 0.012,
    yaw:
      (groundNoise(i + 3, 17) > 0.5 ? 1 : -1) *
      (0.1 + groundNoise(i, 4) * 0.16),
  }));
  return {
    thermoses,
    meal,
    hero: aulaDining(room).tables.find((t) => t.id === "dining-6")!,
  };
};
