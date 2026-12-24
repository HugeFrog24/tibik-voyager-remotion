export const SCHOOL_BUILDING_ID = "DEST_DESTLIKA0000SG35";
export type RoofPoint = [number, number, number];

/** Hall envelope corners from the site's LoD2 RoofSurfaces 11 and 34.
 * Ten repeated bays and the small shell relief are image-based reconstructions.
 * No generic type dimensions replace these measured footprints and roof slopes.
 */
export const SCHOOL_HALL_ROOFS = [
  { name: "West hall", corners: [
    [-12.897, 16.892, -18.075], [-1.121, 16.093, -18.402],
    [-0.537, 16.092, 0.007], [-12.348, 16.893, 0.335],
  ] as RoofPoint[], innerEdge: 1, bays: 10 },
  { name: "East hall", corners: [
    [38.003, 16.093, -19.487], [50.320, 16.893, -19.844],
    [50.825, 16.893, -1.409], [38.510, 16.093, -1.048],
  ] as RoofPoint[], innerEdge: 0, bays: 10 },
];

export const hallRoofPoint = (hall: typeof SCHOOL_HALL_ROOFS[number], u: number, v: number, relief = true): RoofPoint => {
  const [a, b, c, d] = hall.corners;
  const p = a.map((n, i) => (1 - v) * ((1 - u) * n + u * b[i]) + v * ((1 - u) * d[i] + u * c[i])) as RoofPoint;
  if (relief) {
    const bay = v === 1 ? 1 : (v * hall.bays) % 1;
    // Narrow trough curvature and a much shallower counter-curvature along span.
    p[1] += 0.025 + 0.28 * (2 * bay - 1) ** 2 + 0.09 * Math.sin(Math.PI * u);
  }
  return p;
};

export const isDetailedHallRoofTriangle = (positions: number[], offset: number) => {
  const p = [0, 1, 2].map((axis) => (positions[offset + axis] + positions[offset + 3 + axis] + positions[offset + 6 + axis]) / 3);
  return SCHOOL_HALL_ROOFS.some((hall) => {
    const [a, b, , d] = hall.corners;
    const bx = b[0] - a[0], bz = b[2] - a[2], dx = d[0] - a[0], dz = d[2] - a[2];
    const px = p[0] - a[0], pz = p[2] - a[2], det = bx * dz - bz * dx;
    const u = (px * dz - pz * dx) / det, v = (bx * pz - bz * px) / det;
    return u > -0.01 && u < 1.01 && v > -0.01 && v < 1.01 && Math.abs(p[1] - hallRoofPoint(hall, u, v, false)[1]) < 0.03;
  });
};

// Surveyed vertical roof steps, corresponding to the type's upper window bands.
export const SCHOOL_CLERESTORIES = [
  { from: [-8.940, 15.770, -19.620], to: [45.470, 15.770, -21.140], height: 1.38, outward: 1 },
  { from: [-8.320, 17.360, 1.890], to: [46.100, 17.360, 0.420], height: 1.48, outward: -1 },
] as { from: RoofPoint; to: RoofPoint; height: number; outward: number }[];
