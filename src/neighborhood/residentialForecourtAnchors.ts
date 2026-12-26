/** Independently picked DOP20 vehicle centres (native 2500px raster), not
 * positions projected from the model. Pixel interpretation tolerance ~0.6m.
 * Occupancy/model/paint are representative, not owner or trim identification. */
export const RESIDENTIAL_CAR_ANCHORS = [
  [1578, 1549, "up", "#e2e4dc"],
  [1597, 1550, "golf", "#c2c6c2"],
  [1622, 1551, "a3", "#a4abb0"],
  [1712, 1551, "golf", "#405c6a"],
  [1727, 1555, "qashqai", "#879aab"],
  [1754, 1552, "up", "#b44e36"],
  [1770, 1552, "a3", "#b8b8aa"],
  [1879, 1554, "bmw3", "#46535a"],
  [1905, 1552, "octavia", "#e0e4df"],
  [2003, 1554, "up", "#d8dfdf"],
  [2038, 1558, "golf", "#c6d0d5"],
] as const;

/** Ground-view interpretations, not accurately surveyed fixture centres. */
export const RESIDENTIAL_REFUSE_CENTERS = [
  [96.7, 68.9],
  [111.8, 68.9],
  [160.15, 68.9],
] as const;
