import { useMemo } from "react";
import type { NeighborhoodData } from "./neighborhoodData";
import { schoolLitterBinsLayout } from "./schoolLitterBinsLayout";
import { LitterBin } from "./LitterBin";

export const SchoolLitterBins = ({ data }: { data: NeighborhoodData }) => {
  const bins = useMemo(() => schoolLitterBinsLayout(data), [data]);
  return (
    <group name="Seven user-marked school litter bins">
      {bins.map((bin) => (
        <LitterBin
          key={bin.id}
          position={bin.position}
          rotationY={bin.rotationY}
          name={`School litter bin ${bin.marker}: ${bin.zone}`}
        />
      ))}
    </group>
  );
};
