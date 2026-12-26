import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { streetLampsLayout } from "./zscherbenerStreetLayout.ts";
import {
  easternStreetLamps,
  streetWalkOffset,
} from "./zscherbenerEastStreetLayout.ts";
import type { GroundPoint } from "./sceneTypes.ts";

export type StreetSignKind =
  | "name"
  | "priority"
  | "children"
  | "no-stopping"
  | "no-parking"
  | "no-parking-zone-end"
  | "pedestrian-zone"
  | "bicycle-free"
  | "calmed"
  | "dead-end"
  | "yield"
  | "zone-30"
  | "unresolved-back";
export type StreetSignPlate = {
  kind: StreetSignKind;
  height: number;
  width: number;
  sizeY: number;
  /** Outward normal of the printed front; +Z is south, +X east. */
  yaw: number;
  text?: string;
  doubleFaced?: boolean;
  faded?: boolean;
};
type Site = {
  id: string;
  center: GroundPoint;
  postHeight: number;
  mount?: string;
  plates: StreetSignPlate[];
};
const name = (text: string, height: number, yaw: number): StreetSignPlate => ({
  kind: "name",
  text,
  height,
  yaw,
  width: text.length > 19 ? 1.4 : 1.16,
  sizeY: 0.21,
  doubleFaced: true,
});
const plate = (
  kind: StreetSignKind,
  height: number,
  yaw: number,
  width = 0.6,
  sizeY = width,
): StreetSignPlate => ({ kind, height, yaw, width, sizeY });

/** July 2022 live, rotated Street View. Locations and sizes are photo estimates
 * fitted to the retained street, not centimetre-accurate survey measurements.
 * Unreadable central plate retains only its observed plain metal appearance. */
export const zscherbenerSignsLayout = (data: NeighborhoodData) => {
  const lamps = [...streetLampsLayout(data), ...easternStreetLamps(data)];
  const lamp = (id: string) => {
    const found = lamps.find((l) => l.id === id);
    if (!found) throw new Error(`Missing street-sign support ${id}`);
    return found.center;
  };
  const sites: Site[] = [
    {
      id: "schoenebecker-west-priority",
      center: [-62.0, 59.65],
      postHeight: 2.67,
      plates: [{ ...plate("priority", 2.6, -Math.PI / 2, 0.72), faded: true }],
    },
    {
      id: "am-gastronom-lamp",
      center: lamp("main-4"),
      mount: "main-4",
      postHeight: 0,
      plates: [
        name("Am Gastronom", 3.08, -Math.PI / 2),
        plate("no-stopping", 2.5, Math.PI / 2),
      ],
    },
    {
      id: "am-gastronom-calmed",
      center: [-62.1, 41.5],
      postHeight: 3.2,
      plates: [
        plate("calmed", 3.1, 0, 0.62),
        plate("dead-end", 2.42, 0, 0.45, 0.6),
      ],
    },
    {
      id: "schoenebecker-northeast-names",
      center: [-37.0, 60.3],
      postHeight: 2.82,
      plates: [
        name("Zscherbener Straße", 2.75, 0),
        name("Schönebecker Straße", 2.49, Math.PI / 2),
      ],
    },
    {
      id: "schoenebecker-southwest-names",
      center: [-52.0, 62.2],
      postHeight: 2.82,
      plates: [
        name("Zscherbener Straße", 2.75, 0),
        name("Schönebecker Straße", 2.49, Math.PI / 2),
      ],
    },
    {
      id: "central-lamp-unreadable-back",
      center: lamp("east-main-1"),
      mount: "east-main-1",
      postHeight: 0,
      plates: [plate("unresolved-back", 2.5, -Math.PI / 2, 0.85, 0.26)],
    },
    {
      id: "residential-access-no-parking",
      center: [44.8, 56.4],
      postHeight: 2.7,
      plates: [
        { ...plate("no-parking", 2.5, (-3 * Math.PI) / 4), faded: true },
      ],
    },
    {
      id: "tangermuender-school-warning",
      center: lamp("east-main-5"),
      mount: "east-main-5",
      postHeight: 0,
      plates: [
        plate("children", 3.15, Math.PI / 2, 0.75, 0.65),
        plate("no-stopping", 2.49, Math.PI / 2),
      ],
    },
    {
      id: "tangermuender-northwest-names",
      center: [193.3, 29.3],
      postHeight: 2.85,
      plates: [
        name("Zscherbener Straße", 2.78, 0),
        name("Tangermünder Straße", 2.52, Math.PI / 2),
      ],
    },
    {
      id: "tangermuender-yield",
      center: [195.8, 21.5],
      postHeight: 2.78,
      plates: [plate("yield", 2.7, Math.PI, 0.75, 0.65)],
    },
    {
      id: "tangermuender-zone",
      center: [205.8, 21.8],
      postHeight: 3.0,
      plates: [plate("zone-30", 2.7, 0, 0.6, 0.9)],
    },
    {
      id: "tangermuender-east-priority",
      center: lamp("east-main-6"),
      mount: "east-main-6",
      postHeight: 0,
      plates: [plate("priority", 2.65, Math.PI / 2, 0.72)],
    },
  ];
  const root = ([x, z]: GroundPoint): [number, number, number] => [
    x,
    terrainSurfaceHeight(data, x, z) + streetWalkOffset(x),
    z,
  ];
  const cabinets = [
    {
      id: "schoenebecker-west-box",
      center: [-40.1, 61.4] as GroundPoint,
      width: 0.95,
    },
    {
      id: "schoenebecker-east-box",
      center: [-28.8, 61.5] as GroundPoint,
      width: 1.05,
    },
  ].map((c) => ({
    ...c,
    position: root(c.center),
    yaw: Math.PI,
    height: 1.05,
    depth: 0.43,
  }));
  const bins: GroundPoint[] = [
    [-63.0, 59.6],
    [-22.3, 48.5],
    [171.3, 33.1],
  ];
  return {
    sites: sites.map((s) => ({
      ...s,
      position: s.mount
        ? lamps.find((l) => l.id === s.mount)!.position
        : root(s.center),
    })),
    cabinets,
    bins: bins.map((center) => ({ center, position: root(center) })),
  };
};
