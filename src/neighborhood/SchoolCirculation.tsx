import { useEffect, useMemo } from "react";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { schoolCirculationLayout } from "./schoolCirculationLayout";
export const SchoolCirculation=({data}:{data:NeighborhoodData})=>{
  const geometry=useMemo(()=>{
    const model=schoolCirculationLayout(data);
    return {paths:groundSurfaceGeometry(data,model.patches,.003),yardBed:groundSurfaceGeometry(data,model.eastYard.backing,.0007),pads:groundSurfaceGeometry(data,model.junctionPads,.0036),crosses:groundSurfaceGeometry(data,model.junctions,.0045)};
  },[data]);
  useEffect(()=>()=>{geometry.paths.dispose();geometry.yardBed.dispose();geometry.pads.dispose();geometry.crosses.dispose();},[geometry]);
  return <group name="Themed school frontage and play-area paths with pale intersection crosses">
    <mesh geometry={geometry.yardBed} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
    <mesh geometry={geometry.paths} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
    <mesh geometry={geometry.pads} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
    <mesh geometry={geometry.crosses} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
  </group>;
};
