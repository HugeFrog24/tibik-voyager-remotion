export type PlayPoint = [number, number, number];
export type PlayBox = {
  position: PlayPoint;
  scale: PlayPoint;
  color: string;
  material: "wood" | "concrete" | "paint";
  rotationY?: number;
};
export type PlayBar = {
  a: PlayPoint;
  b: PlayPoint;
  radius: number;
  color: string;
  material: "wood" | "rope" | "metal";
};
