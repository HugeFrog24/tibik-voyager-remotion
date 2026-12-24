import { useEffect, useMemo } from "react";
import { BlueSchoolLantern } from "./SchoolLantern";
import { ManholeCover } from "./SchoolNorthFacade";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { terrainSurfaceHeight, type NeighborhoodData } from "./neighborhoodData";
import { WEST_YARD_LANTERN, WEST_YARD_MANHOLE } from "./westYardFixtureLayout";

export const WestYardFixtures = ({ data }: { data: NeighborhoodData }) => {
  const [x, z] = WEST_YARD_MANHOLE.center, r = WEST_YARD_MANHOLE.collarRadius;
  const ground = (x: number, z: number) => terrainSurfaceHeight(data, x, z);
  const collar = useMemo(() => groundSurfaceGeometry(data, [{
    polygon: [[x-.5,z-.5],[x+.5,z-.5],[x+.5,z+.5],[x-.5,z+.5]],
    color: "#76716a", pitch: [.085, .065], gap: .004, stagger: true,
  }], .004), [data, x, z]);
  useEffect(() => () => collar.dispose(), [collar]);
  const cover = {
    position: [x, ground(x,z)-.004, z] as [number, number, number],
    normal: [-(ground(x+r,z)-ground(x-r,z))/(2*r),1,-(ground(x,z+r)-ground(x,z-r))/(2*r)] as [number, number, number],
    radius: WEST_YARD_MANHOLE.radius, collarRadius: r,
  };
  const [lx, lz] = WEST_YARD_LANTERN.center;
  return <group name="Photo-guided west-yard lantern and flush inspection cover">
    <BlueSchoolLantern position={[lx, ground(lx,lz), lz]} />
    <mesh geometry={collar} receiveShadow><meshStandardMaterial vertexColors roughness={.98} /></mesh>
    <ManholeCover cover={cover} lidColor="#948f82" />
  </group>;
};
