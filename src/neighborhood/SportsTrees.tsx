import { useMemo } from "react";
import type { NeighborhoodData } from "./neighborhoodData";
import { FoliagePlants } from "./SchoolFoliage";
import { sportsTreesLayout } from "./sportsTreesLayout";
import { trampolineTreesLayout } from "./trampolineTreesLayout";

export const SportsTrees = ({ data }: { data: NeighborhoodData }) => {
  const plants = useMemo(() => [...sportsTreesLayout(data), ...trampolineTreesLayout(data)], [data]);
  return (
    <FoliagePlants
      plants={plants}
      name="Sports-field crowns and marked trampoline planting with deterministic leaf wind"
    />
  );
};
