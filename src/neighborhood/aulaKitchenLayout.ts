import { AULA_SERVICE, type AulaRegistration } from "./aulaLayout.ts";

/** Sketch-guided working prototype. X east, Z south, same registration as Aula. */
export const AULA_KITCHEN = {
  wash: { x: 6.18, z: -2.28, width: 0.76, length: 2.0, height: 0.91 },
  trays: { x: 9.12, z: -2.48, width: 0.76, length: 2.4, height: 0.91 },
  sink: { z: -1.77, width: 0.53, length: 0.58, depth: 0.24 },
  dishwasher: { z: -2.57, length: 0.62 },
  tile: 0.3,
  fridge: { x: 6.18, z: -3.69, width: 0.76, depth: 0.7, height: 2.02 },
  backstage: {
    west: 6.9,
    east: 10.4,
    back: -6.95,
    front: -4.1,
    height: 2.18,
    openingX: 8.1,
    openingWidth: 1.2,
  },
} as const;
/** @internal Test/build inspection API; retained outside the render graph. */
export const aulaKitchenFit = (r: AulaRegistration) => ({
  width: r.width - AULA_SERVICE.room.eastInset - AULA_SERVICE.room.west,
  depth: AULA_SERVICE.room.front - AULA_SERVICE.room.back,
  centralAisle:
    AULA_KITCHEN.trays.x -
    AULA_KITCHEN.trays.width / 2 -
    AULA_KITCHEN.wash.x -
    AULA_KITCHEN.wash.width / 2,
  hatchApproach:
    AULA_SERVICE.room.front -
    (AULA_KITCHEN.wash.z + AULA_KITCHEN.wash.length / 2),
  corridorApproach:
    r.width -
    AULA_SERVICE.room.eastInset -
    (AULA_KITCHEN.trays.x + AULA_KITCHEN.trays.width / 2),
});
