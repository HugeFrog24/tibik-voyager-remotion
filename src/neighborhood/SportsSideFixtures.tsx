import { useMemo } from "react";
import { LitterBin } from "./LitterBin";
import type { NeighborhoodData } from "./neighborhoodData";
import { PlayBoxes } from "./SchoolPlayground";
import { ManholeCover } from "./SchoolNorthFacade";
import { sportsSideFixturesLayout } from "./sportsSideFixturesLayout";

export const SportsSideFixtures = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => sportsSideFixturesLayout(data), [data]);
  return (
    <group name="Aerial-aligned school-side bin bench and gravel-field cover">
      <group name="School-side bench facing east toward the sports field">
        <PlayBoxes boxes={model.bench.boxes} />
      </group>
      <LitterBin
        position={model.bin.position}
        name="Open litter bin left of the school-side bench"
      />
      <group name="Flush gravel-field manhole with gray lid and circular collar">
        <ManholeCover cover={model.cover} lidColor="#85847a" />
      </group>
    </group>
  );
};
