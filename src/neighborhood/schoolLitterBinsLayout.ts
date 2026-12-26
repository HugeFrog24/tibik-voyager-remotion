import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { NEST_SWING_BENCH } from "./nestSwingLayout.ts";
import { WEST_YARD_LANTERN } from "./westYardFixtureLayout.ts";

/** User's seven aerial markers, registered to the retained DOP20 plan. */
const SCHOOL_LITTER_BIN_LOCATIONS = [
  {
    marker: 1,
    zone: "west van-side corner",
    center: [WEST_YARD_LANTERN.center[0], WEST_YARD_LANTERN.center[1] + .9],
    rotationY: -Math.PI / 2,
    annotationPoint: [287, 559],
    note: "User correction: aligned with the lantern, south/right of it, outside the Transit's parking approach",
  },
  {
    marker: 2,
    zone: "south west entrance",
    center: [4.4, 26.6],
    rotationY: 0,
    annotationPoint: [373, 611],
    note: "South of the facade and east of the entrance opening",
  },
  {
    marker: 3,
    zone: "south middle entrance",
    center: [22, 26.1],
    rotationY: 0,
    annotationPoint: [487, 609],
    note: "Moved slightly east of the coarse marker to keep both glazed leaves and sidelight clear",
  },
  {
    marker: 4,
    zone: "south east entrance",
    center: [40.1, 25.6],
    rotationY: 0,
    annotationPoint: [605, 605],
    note: "Moved slightly east of the coarse marker to clear the entrance opening",
  },
  {
    marker: 5,
    zone: "beside the south swing bench",
    center: [
      NEST_SWING_BENCH.center[0] - 1.35,
      NEST_SWING_BENCH.center[1] - 0.25,
    ],
    rotationY: Math.PI,
    annotationPoint: [215, 713],
    note: "User explicitly requested the bench side: west end, slightly north for fence clearance; outside the car-gate approach",
  },
  {
    marker: 6,
    zone: "north west path",
    center: [-30.35, -32.95],
    rotationY: 0,
    annotationPoint: [145, 207],
    note: "Inside the north-west fence beside the path",
  },
  {
    marker: 7,
    zone: "north east building corner",
    center: [47.15, -21.9],
    rotationY: Math.PI,
    annotationPoint: [667, 288],
    note: "On the open ground by the north-east teaching-block corner, clear of the hall",
  },
] as const;

export const schoolLitterBinsLayout = (data: NeighborhoodData) =>
  SCHOOL_LITTER_BIN_LOCATIONS.map((b) => ({
    ...b,
    id: `school-litter-bin-${b.marker}`,
    position: [
      b.center[0],
      terrainSurfaceHeight(data, b.center[0], b.center[1]),
      b.center[1],
    ] as [number, number, number],
    aerialPixel: [1250 + 5 * b.center[0], 1250 + 5 * b.center[1]] as [
      number,
      number,
    ],
  }));
