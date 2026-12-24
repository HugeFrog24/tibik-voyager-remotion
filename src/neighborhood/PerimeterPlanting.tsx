import { useMemo } from "react";
import type { NeighborhoodData } from "./neighborhoodData";
import { perimeterPlantingLayout } from "./perimeterPlantingLayout";
import { FoliagePlants, type FoliagePlant } from "./SchoolFoliage";
export const PerimeterPlanting = ({ data }: { data: NeighborhoodData }) => {
  const plants = useMemo(() => {
    const layout = perimeterPlantingLayout(data);
    return [
      ...layout.trees.map((t) => ({ ...t, id: `perimeter-${t.id}` })),
      ...layout.shrubs.map((s, i) => ({
        id: `perimeter-shrub-${i}`,
        position: s.position,
        height: s.height,
        crownRadius: s.radius,
        shrub: true,
      })),
    ] as FoliagePlant[];
  }, [data]);
  return (
    <FoliagePlants
      plants={plants}
      name="Dense west, south and east tree belts, clear of the south car gate"
    />
  );
};
