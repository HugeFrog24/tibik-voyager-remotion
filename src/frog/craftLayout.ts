import type { Point3 } from "./rigMath";

export type CraftVariant = "balanced" | "swept" | "voyager";

export const WING_SCALE: Point3 = [2.05, 1.9, 1];
export const WING_ROWS = [-0.72, 0.72] as const;
export const WING_COLUMNS = 3;
/** Local wing-depth separation between the two independent panel banks. */
export const PANEL_BANK_OFFSET = 0.36;
export type PanelBankMode = "single" | "paired";

/** Keep the mast outside the head's full range of animated turns. */
export const ANTENNA_BASE: Point3 = [-1.25, 0.8, -0.38];
export const ANTENNA_ELBOW: Point3 = [-2.43, 3.5, -0.57];
export const ANTENNA_TIP: Point3 = [-2.96, 4.03, -0.57];
export const DISH_STRUT_BASE: Point3 = [1.1, 0.75, -0.53];
export const DISH_STRUT_ELBOW: Point3 = [1.84, 1.29, 0.35];

export const wingSweep = (variant: CraftVariant) =>
  variant === "swept" ? 0.23 : variant === "voyager" ? -0.15 : 0.07;

const wingColumnStep = (variant: CraftVariant, side: -1 | 1) =>
  variant === "voyager"
    ? side === -1
      ? 1.15
      : 0.9
    : variant === "swept"
      ? 1.04
      : 1.0;

export const wingColumnX = (
  variant: CraftVariant,
  side: -1 | 1,
  index: number,
) => side * (0.65 + index * wingColumnStep(variant, side));

export const wingSparLength = (variant: CraftVariant, side: -1 | 1) =>
  0.65 + (WING_COLUMNS - 1) * wingColumnStep(variant, side) + 0.42;

export const dishPosition = (variant: CraftVariant): Point3 =>
  variant === "voyager" ? [2.82, 2.18, 1.42] : [2.74, 2.1, 1.5];

export const dishScale = (variant: CraftVariant) =>
  variant === "voyager" ? 2.1 : 2.0;
