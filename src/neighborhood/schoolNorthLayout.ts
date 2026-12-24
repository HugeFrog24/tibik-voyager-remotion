import type { FacadeBox } from "./sceneTypes.ts";
import { SCHOOL_GLASS_DOOR_HANDLE_COLOR } from "./schoolDoorHardware.ts";
export type RailSegment = {
  from: [number, number, number];
  to: [number, number, number];
  radius: number;
};
export type EntranceRock = {
  position: [number, number, number];
  scale: [number, number, number];
  seed: number;
};

/** Surveyed north entrance frontage, in the neighborhood's metre coordinates.
 * +X runs east along the wall; -Z points out toward Oebisfelder Weg.
 * The 7.437 m frontage is from CityGML, not a standardized building module.
 */
export const SCHOOL_NORTH = {
  origin: [9.028, 8.247, -29.208] as [number, number, number],
  yaw: Math.atan2(0.209, 7.434),
  wallZ: 3.19,
  westEnd: -18.2,
  eastEnd: 36.2,
  portalWidth: 7.437,
  muralWidth: 6.5,
  muralHeight: 3,
  muralBottom: 4.65,
  // Photo-derived lower, middle and upper openings; no DIN/TGL defaults.
  windowRows: [
    { bottom: 0.3, height: 1.24 },
    { bottom: 2.58, height: 1.48 },
    { bottom: 5.12, height: 1.55 },
  ],
  panePitch: 0.82,
  stepCount: 14,
  stairRise: 2.12,
  treadDepth: 0.3,
  midLanding: 0.5,
  stairTopZ: -1.02,
  stairWidth: 7.12,
};

/** Image-derived center on the local north-up DOP20 crop (20 cm/pixel).
 * Position uncertainty is about one pixel; cover dimensions are photo estimates.
 */
const NORTH_APPROACH_COVER = {
  aerialPixel: [1296.8, 1064.2] as const,
  aerialSizePixels: 2500,
  cropSizeMeters: 500,
  radius: 0.31,
  collarRadius: 0.43,
};

/** Paving boundaries interpreted from DOP20, aligned with the surveyed facade.
 * Tile sizes/bond are scaled photographic estimates, not DIN/TGL defaults.
 */
export const ENTRANCE_PAVING = {
  sidewalkFront: -11.15,
  sidewalkBack: -9.05,
  stairFoot:
    SCHOOL_NORTH.stairTopZ -
    SCHOOL_NORTH.stepCount * SCHOOL_NORTH.treadDepth -
    SCHOOL_NORTH.midLanding,
  slabHalfWidth: SCHOOL_NORTH.stairWidth / 2,
  surfaceHeight: 0.035,
};

/** User-corrected compact bicycle pads beside the stairs, behind the yellow rocks. */
export const NORTH_BIKE_PARKING = {
  centersX: [-5.35, 5.35] as const,
  padHalfWidth: 1.1,
  padFrontZ: -7.65,
  padBackZ: -3.4,
  firstHoopZ: -7.3,
  hoopPitch: 0.98,
};

/** Dark square bollards with yellow cube caps across the western side access. */
export const NORTH_SIDE_ACCESS = {
  leftX: -24.0,
  rightX: -17.8,
  frontZ: -9.05,
  backZ: -1.7,
  bollardX: [-23.3, -21.7, -20.1, -18.5] as const,
  bollardZ: -8.0,
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const toSchoolNorthLocal = (x: number, y: number, z: number) => {
  const c = Math.cos(SCHOOL_NORTH.yaw),
    s = Math.sin(SCHOOL_NORTH.yaw);
  const dx = x - SCHOOL_NORTH.origin[0],
    dz = z - SCHOOL_NORTH.origin[2];
  return [
    c * dx - s * dz,
    y - SCHOOL_NORTH.origin[1],
    s * dx + c * dz,
  ] as const;
};

export const isDetailedNorthTriangle = (p: number[], offset: number) => {
  const a = toSchoolNorthLocal(p[offset], p[offset + 1], p[offset + 2]);
  const b = toSchoolNorthLocal(p[offset + 3], p[offset + 4], p[offset + 5]);
  const c = toSchoolNorthLocal(p[offset + 6], p[offset + 7], p[offset + 8]);
  const normalZ = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const centerZ = (a[2] + b[2] + c[2]) / 3;
  // Remove north-facing source infill only where explicit wall/openings replace it.
  // The low vestibule front (wall 33) now has its own paired-door replacement.
  // Preserve its side returns and unrelated courtyard walls.
  return (
    normalZ < -0.001 &&
    (Math.abs(centerZ - SCHOOL_NORTH.wallZ) < 0.16 || Math.abs(centerZ) < 0.13)
  );
};

export const schoolNorthLayout = (
  ground: (x: number, z: number) => number = () => 0,
) => {
  const walls: FacadeBox[] = [],
    frames: FacadeBox[] = [],
    glass: FacadeBox[] = [],
    details: FacadeBox[] = [];
  const bikeStands: FacadeBox[] = [];
  const bollards: FacadeBox[] = [];
  const rocks: EntranceRock[] = [];
  const rails: RailSegment[] = [];
  const add = (
    list: FacadeBox[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) => {
    list.push({ position: [x, y, z], scale: [w, h, d], color });
  };
  const plaster = "#d8d8d1",
    frame = "#e4e6df",
    reveal = "#9ba3a0";
  const { wallZ, windowRows, panePitch } = SCHOOL_NORTH;
  const wings = [
    [SCHOOL_NORTH.westEnd, -3.72],
    [3.72, SCHOOL_NORTH.eastEnd],
  ];
  for (const [left, right] of wings) {
    let bottom = 0;
    for (const row of windowRows) {
      add(
        walls,
        (left + right) / 2,
        (bottom + row.bottom) / 2,
        wallZ + 0.08,
        right - left,
        row.bottom - bottom,
        0.22,
        plaster,
      );
      const count = Math.floor((right - left - 0.28) / panePitch);
      const span = count * panePitch;
      const start = (left + right - span) / 2;
      for (const [a, b] of [
        [left, start],
        [start + span, right],
      ]) {
        add(
          walls,
          (a + b) / 2,
          row.bottom + row.height / 2,
          wallZ + 0.08,
          b - a,
          row.height,
          0.22,
          plaster,
        );
      }
      add(
        frames,
        start + span / 2,
        row.bottom - 0.025,
        wallZ - 0.04,
        span + 0.1,
        0.09,
        0.36,
        frame,
      );
      add(
        frames,
        start + span / 2,
        row.bottom + row.height + 0.025,
        wallZ - 0.01,
        span + 0.1,
        0.08,
        0.28,
        frame,
      );
      for (let i = 0; i < count; i++) {
        const x = start + (i + 0.5) * panePitch;
        // A few pale panes suggest the different curtains seen in the photograph.
        const tint = (i * 13 + Math.round(row.bottom * 10)) % 11;
        const color = tint < 2 ? "#b3c0c4" : tint < 6 ? "#6e8592" : "#4d6370";
        add(
          glass,
          x,
          row.bottom + row.height / 2,
          wallZ + 0.075,
          panePitch - 0.095,
          row.height - 0.12,
          0.045,
          color,
        );
        add(
          frames,
          x - panePitch / 2 + 0.025,
          row.bottom + row.height / 2,
          wallZ - 0.04,
          0.055,
          row.height,
          0.18,
          frame,
        );
        if (i % 6 === 0)
          add(
            details,
            x - panePitch / 2 - 0.055,
            row.bottom + row.height / 2,
            wallZ - 0.09,
            0.035,
            row.height + 0.1,
            0.03,
            reveal,
          );
      }
      add(
        frames,
        start + span,
        row.bottom + row.height / 2,
        wallZ - 0.04,
        0.055,
        row.height,
        0.18,
        frame,
      );
      bottom = row.bottom + row.height;
    }
    add(
      walls,
      (left + right) / 2,
      (bottom + 7.9) / 2,
      wallZ + 0.08,
      right - left,
      7.9 - bottom,
      0.22,
      plaster,
    );
    add(
      details,
      (left + right) / 2,
      7.94,
      wallZ + 0.03,
      right - left + 0.06,
      0.1,
      0.36,
      "#525c5f",
    );
  }
  // Raised entrance: full-height piers, projecting artwork beam and deep soffit.
  for (const x of [-3.49, 3.49])
    add(walls, x, 3.95, 0.76, 0.46, 7.9, 1.7, plaster);
  add(walls, 0, 6.2, 0.73, 7.02, 3.28, 1.7, "#deded6");
  add(walls, 0, 4.54, 0.75, 6.65, 0.2, 1.75, "#c2c7c1");
  add(details, 0, 7.93, 0.75, 7.67, 0.12, 2.0, "#424d52");
  add(details, 0, 4.59, -0.14, 6.72, 0.07, 0.13, "#7d8582");
  // Recessed door wall; the exterior entry opening stays genuinely open.
  const threshold = SCHOOL_NORTH.stairRise;
  add(walls, -2.4, threshold + 1.14, 1.57, 1.65, 2.28, 0.2, "#c9ccc4");
  // The new close reference resolves an actual recessed mail slot in this pier.
  const mailX = 2.73,
    mailY = threshold + 1.0,
    mailW = 0.68,
    mailH = 0.19;
  for (const [a, b] of [
    [1.575, mailX - mailW / 2],
    [mailX + mailW / 2, 3.225],
  ]) {
    add(
      walls,
      (a + b) / 2,
      threshold + 1.14,
      1.57,
      b - a,
      2.28,
      0.2,
      "#c9ccc4",
    );
  }
  for (const [a, b] of [
    [threshold, mailY - mailH / 2],
    [mailY + mailH / 2, threshold + 2.28],
  ]) {
    add(walls, mailX, (a + b) / 2, 1.57, mailW, b - a, 0.2, "#c9ccc4");
  }
  add(
    details,
    mailX,
    mailY,
    1.63,
    mailW - 0.03,
    mailH - 0.02,
    0.025,
    "#343b38",
  );
  add(details, mailX, mailY + 0.018, 1.55, 0.56, 0.085, 0.025, "#bcc1b7");
  add(details, mailX, mailY - 0.038, 1.535, 0.54, 0.012, 0.018, "#4a524b");
  for (const side of [-1, 1]) {
    add(
      details,
      mailX + side * (mailW / 2 + 0.018),
      mailY,
      1.445,
      0.038,
      mailH + 0.06,
      0.04,
      "#929b90",
    );
    add(
      details,
      mailX,
      mailY + side * (mailH / 2 + 0.018),
      1.445,
      mailW + 0.075,
      0.038,
      0.04,
      "#929b90",
    );
  }
  add(walls, 0, 4.34, 1.57, 3.18, 0.3, 0.2, "#c9ccc4");
  for (let leaf = 0; leaf < 3; leaf++) {
    const x = (leaf - 1) * 1.02;
    // Real stiles/rails and a solid lower leaf: no opaque slab behind upper glass.
    for (const sign of [-1, 1])
      add(
        frames,
        x + sign * 0.4575,
        threshold + 1.04,
        1.42,
        0.065,
        2.08,
        0.1,
        "#adb7b3",
      );
    for (const y of [0.035, 0.86, 2.045])
      add(frames, x, threshold + y, 1.42, 0.98, 0.07, 0.1, "#adb7b3");
    add(frames, x, threshold + 0.42, 1.42, 0.85, 0.84, 0.07, "#adb7b3");
    add(glass, x, threshold + 1.43, 1.35, 0.81, 1.07, 0.035, "#3e5157");
    if (leaf !== 1) {
      const handleX = Math.sign(x) * 1.4;
      add(
        details,
        handleX,
        threshold + 1.0,
        1.26,
        0.042,
        0.35,
        0.04,
        SCHOOL_GLASS_DOOR_HANDLE_COLOR,
      );
      for (const offset of [-0.15, 0.15])
        add(
          details,
          handleX,
          threshold + 1.0 + offset,
          1.305,
          0.042,
          0.04,
          0.09,
          SCHOOL_GLASS_DOOR_HANDLE_COLOR,
        );
    }
  }
  add(details, 2.45, 3.8, 1.43, 1.34, 0.61, 0.06, "#929b90");
  // Doorbell and camera/intercom panel sit beside the glazing below the plaque.
  add(details, 1.82, 3.22, 1.43, 0.18, 0.43, 0.055, "#d2d7cb");
  add(details, 2.04, 3.25, 1.435, 0.12, 0.24, 0.05, "#a5afa4");
  add(details, 2.04, 3.24, 1.4, 0.075, 0.095, 0.026, "#bfc9b9");
  for (let grille = 0; grille < 5; grille++)
    add(
      details,
      1.82,
      3.15 + grille * 0.012,
      1.397,
      0.11,
      0.004,
      0.012,
      "#778479",
    );
  for (const y of [3.05, 3.1])
    add(details, 1.82, y, 1.395, 0.055, 0.025, 0.018, "#7d8c80");
  for (const side of [-1, 1])
    rails.push({
      from: [side * 1.72, threshold + 0.84, 1.43],
      to: [side * 3.45, threshold + 0.84, 1.43],
      radius: 0.028,
    });
  // Fourteen risers interpreted from the photo, with its wider middle landing.
  const rise = SCHOOL_NORTH.stairRise / SCHOOL_NORTH.stepCount;
  const run =
    SCHOOL_NORTH.stepCount * SCHOOL_NORTH.treadDepth + SCHOOL_NORTH.midLanding;
  const bottomZ = SCHOOL_NORTH.stairTopZ - run;
  const steps: { front: number; height: number }[] = [];
  add(
    walls,
    0,
    -0.08,
    (bottomZ + 1.56) / 2,
    SCHOOL_NORTH.stairWidth + 0.06,
    0.22,
    1.56 - bottomZ,
    "#969e94",
  );
  for (let i = 0; i < SCHOOL_NORTH.stepCount; i++) {
    const front =
      bottomZ +
      i * SCHOOL_NORTH.treadDepth +
      (i >= 7 ? SCHOOL_NORTH.midLanding : 0);
    const height = (i + 1) * rise;
    add(
      walls,
      0,
      height / 2,
      front + SCHOOL_NORTH.treadDepth / 2,
      SCHOOL_NORTH.stairWidth,
      height,
      SCHOOL_NORTH.treadDepth,
      i < 7 ? "#a4a59d" : "#b9bcb4",
    );
    add(
      details,
      0,
      height - 0.012,
      front - 0.015,
      SCHOOL_NORTH.stairWidth + 0.04,
      0.035,
      0.07,
      [0, 6, 7, 13].includes(i) ? "#d9b928" : "#c8cbc2",
    );
    steps.push({ front, height });
  }
  const midZ = bottomZ + 7 * SCHOOL_NORTH.treadDepth;
  add(
    walls,
    0,
    (7 * rise) / 2,
    midZ + SCHOOL_NORTH.midLanding / 2,
    SCHOOL_NORTH.stairWidth,
    7 * rise,
    SCHOOL_NORTH.midLanding,
    "#b4b8af",
  );
  add(
    walls,
    0,
    threshold / 2,
    0.27,
    SCHOOL_NORTH.stairWidth,
    threshold,
    2.58,
    "#afb4ab",
  );
  add(
    details,
    0,
    threshold + 0.015,
    0.26,
    SCHOOL_NORTH.stairWidth,
    0.035,
    2.58,
    "#c8cec5",
  );
  // Pale blue side guards and the two narrow central handrails.
  const railLine = (x: number, offset: number) => {
    const points = [
      [x, offset + rise, bottomZ],
      [x, offset + rise * 7, midZ],
      [x, offset + rise * 7, midZ + SCHOOL_NORTH.midLanding],
      [x, offset + threshold, SCHOOL_NORTH.stairTopZ],
      [x, offset + threshold, 1.16],
    ] as [number, number, number][];
    for (let i = 1; i < points.length; i++)
      rails.push({ from: points[i - 1], to: points[i], radius: 0.027 });
    for (let i = 0; i < steps.length; i += Math.abs(x) > 3 ? 1 : 3) {
      rails.push({
        from: [x, steps[i].height, steps[i].front],
        to: [x, steps[i].height + offset, steps[i].front],
        radius: Math.abs(x) > 3 ? 0.014 : 0.022,
      });
    }
    rails.push({
      from: [x, threshold, 1.16],
      to: [x, threshold + offset, 1.16],
      radius: 0.023,
    });
  };
  [-3.6, 3.6, -0.2, 0.2].forEach((x) => railLine(x, 0.98));
  [-3.6, 3.6].forEach((x) => railLine(x, 0.59));
  // Folded platform lift on the side seen at the right of the entrance photo.
  add(details, -3.05, threshold + 0.73, 0.7, 0.22, 1.3, 0.6, "#7093b2");
  // Blue conical lamps flanking the stair.
  for (const x of [-4.7, 4.7]) {
    rails.push({ from: [x, 0.05, -4.1], to: [x, 4.35, -4.1], radius: 0.045 });
  }
  // Four weathered rectangular steel hoops on each side, as in the north photo.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      // The aerial shows two banks running back toward the facade.
      const x = NORTH_BIKE_PARKING.centersX[side < 0 ? 0 : 1],
        z = NORTH_BIKE_PARKING.firstHoopZ + i * NORTH_BIKE_PARKING.hoopPitch;
      const floor = ground(x, z);
      for (const dx of [-0.28, 0.28])
        add(
          bikeStands,
          x + dx,
          floor + 0.385,
          z,
          0.047,
          0.77,
          0.055,
          "#55534e",
        );
      add(bikeStands, x, floor + 0.77, z, 0.607, 0.047, 0.055, "#605e56");
    }
  }
  // The reference has two yellow painted boulders on each side of the approach.
  for (const x of NORTH_SIDE_ACCESS.bollardX) {
    const z = NORTH_SIDE_ACCESS.bollardZ,
      base = ground(x, z) + ENTRANCE_PAVING.surfaceHeight;
    add(bollards, x, base + 0.009, z, 0.24, 0.018, 0.24, "#8d9085");
    add(bollards, x, base + 0.43, z, 0.14, 0.86, 0.14, "#474d4d");
    add(bollards, x, base + 0.945, z, 0.17, 0.17, 0.17, "#ddbf34");
  }
  const rockLocations = [
    {
      x: -5.136,
      z: -8.039,
      scale: [0.49, 0.28, 0.36] as [number, number, number],
      seed: 1,
    },
    {
      x: -4.004,
      z: -8.007,
      scale: [0.35, 0.2, 0.3] as [number, number, number],
      seed: 2,
    },
    {
      x: 5.907,
      z: -8.296,
      scale: [0.5, 0.29, 0.38] as [number, number, number],
      seed: 3,
    },
    {
      x: 4.575,
      z: -8.367,
      scale: [0.36, 0.22, 0.31] as [number, number, number],
      seed: 4,
    },
  ];
  for (const rock of rockLocations)
    rocks.push({
      position: [rock.x, ground(rock.x, rock.z) + rock.scale[1] * 0.45, rock.z],
      scale: rock.scale,
      seed: rock.seed,
    });
  const {
    aerialPixel,
    aerialSizePixels,
    cropSizeMeters,
    radius,
    collarRadius,
  } = NORTH_APPROACH_COVER;
  const worldX = (aerialPixel[0] / aerialSizePixels - 0.5) * cropSizeMeters;
  const worldZ = (aerialPixel[1] / aerialSizePixels - 0.5) * cropSizeMeters;
  const [coverX, , coverZ] = toSchoolNorthLocal(worldX, 0, worldZ);
  // Follow the measured paving slope so the cover and concrete collar stay flush.
  const cover = {
    position: [
      coverX,
      ground(coverX, coverZ) + ENTRANCE_PAVING.surfaceHeight - 0.003,
      coverZ,
    ] as [number, number, number],
    normal: [
      -(
        ground(coverX + collarRadius, coverZ) -
        ground(coverX - collarRadius, coverZ)
      ) /
        (2 * collarRadius),
      1,
      -(
        ground(coverX, coverZ + collarRadius) -
        ground(coverX, coverZ - collarRadius)
      ) /
        (2 * collarRadius),
    ] as [number, number, number],
    radius,
    collarRadius,
  };
  return {
    walls,
    frames,
    glass,
    details,
    rails,
    steps,
    bottomZ,
    bikeStands,
    bollards,
    rocks,
    cover,
  };
};
