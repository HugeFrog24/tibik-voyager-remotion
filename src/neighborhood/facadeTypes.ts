import type { Vector3 } from "three";
import type { SchoolFacadeSource } from "./neighborhoodData.ts";

export type CourtyardOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  panes: number;
  outline?: [number, number][];
  transoms?: number[];
  sill?: boolean;
  paneFractions?: number[];
  recess?: number;
  omitBottomFrame?: boolean;
  layout?: "four-over-two" | "entrance-three-over-four";
};
export type FacadePanel = {
  source: SchoolFacadeSource;
  origin: Vector3;
  tangent: Vector3;
  normal: Vector3;
  polygon: [number, number][];
  bounds: { left: number; right: number; bottom: number; top: number };
  openings: CourtyardOpening[];
};
