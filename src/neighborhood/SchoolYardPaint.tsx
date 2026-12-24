import { groundRectangle } from "./sceneGeometry";
import { useEffect, useMemo } from "react";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";

/** Faded colors and opposite striped corners interpreted from the marked aerial. */
const SCHOOL_YARD_PAINT = {
  fieldX: [
    [-33.5, -28.3],
    [-26.8, -21.3],
  ],
  fieldZ: [
    [14, 19],
    [20.5, 26],
  ],
  blueGray: "#8b9b9b",
  rose: "#9d827c",
  stripe: "#6d7773",
};
export const SchoolYardPaint = ({ data }: { data: NeighborhoodData }) => {
  const geometry = useMemo(() => {
    const c = SCHOOL_YARD_PAINT;
    const rect = groundRectangle;
    const panels = c.fieldX.flatMap(([a, b]) =>
      c.fieldZ.map(([d, e]) => ({
        polygon: rect(a, b, d, e),
        color: c.blueGray,
        pitch: [0.5, 0.5] as const,
        gap: 0.006,
      })),
    );
    const accents = [
      {
        polygon: rect(-24.2, -21.3, 14, 16.9),
        color: c.rose,
        pitch: [0.5, 0.5] as const,
        gap: 0.006,
      },
    ];
    const stripes: {
      polygon: [number, number][];
      color: string;
      pitch: readonly [number, number];
      gap: number;
    }[] = [];
    for (const [x, z] of [
      [-33.5, 14],
      [-24.2, 23.1],
    ]) {
      accents.push({
        polygon: rect(x, x + 2.9, z, z + 2.9),
        color: "#969d93",
        pitch: [0.5, 0.5],
        gap: 0.006,
      });
      for (let i = 0; i < 6; i++)
        stripes.push({
          polygon: rect(
            x + 0.17,
            x + 2.73,
            z + 0.18 + i * 0.44,
            z + 0.38 + i * 0.44,
          ),
          color: c.stripe,
          pitch: [20, 20],
          gap: 0,
        });
    }
    return {
      panels: groundSurfaceGeometry(data, panels, 0.0045),
      accents: groundSurfaceGeometry(data, accents, 0.0055),
      stripes: groundSurfaceGeometry(data, stripes, 0.0065),
    };
  }, [data]);
  useEffect(
    () => () => {
      Object.values(geometry).forEach((g) => g.dispose());
    },
    [geometry],
  );
  return (
    <group name="Faded painted yard squares and opposite striped corners">
      {Object.entries(geometry).map(([name, g]) => (
        <mesh key={name} geometry={g} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
};
