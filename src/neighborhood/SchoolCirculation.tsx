import { useEffect, useMemo } from "react";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { schoolCirculationLayout } from "./schoolCirculationLayout";
export const SchoolCirculation=({data}:{data:NeighborhoodData})=>{
  const geometry=useMemo(()=>groundSurfaceGeometry(data,schoolCirculationLayout(data).patches,.003),[data]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} receiveShadow name="Themed south and east frontage paths and clear south-gate approach"><meshStandardMaterial vertexColors roughness={.96}/></mesh>;
};
