/** Shared value shapes; this module has no runtime dependencies. */

export type FacadeBox = {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
};

export type GroundPoint = [number, number];

export type FoliagePlant = {
  id: string;
  position: readonly [number, number, number];
  height: number;
  crownRadius: number;
  shrub?: boolean;
  color?: string;
  windScale?: number;
};
