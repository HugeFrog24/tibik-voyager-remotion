import { useEffect, useMemo } from "react";
import type { NeighborhoodData } from "./neighborhoodData";
import { campusCoverage } from "./campusCoverageLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { createLawnTexture } from "./lawnTexture";
import { WEST_GROUNDS_MATERIALS } from "./schoolWestGroundsLayout";
import { SCHOOL_NORTH } from "./schoolNorthLayout";
import { applyAulaCellarCut } from "./aulaCellarLayout";
import { applyWestGroundHallTerrainCut } from "./westGroundHallLayout";

/** Close reviewed coverage gaps using the existing turf and slab palette.
 * Source survey geometry, existing surface ownership and fixtures are retained. */
export const CampusGroundCoverage = ({ data }: { data: NeighborhoodData }) => {
  const layout = campusCoverage;
  const turf = useMemo(createLawnTexture, []);
  const surfaces = useMemo(
    () => ({
      grass: groundSurfaceGeometry(
        data,
        [...layout.campusGrass, ...layout.northGrass].map((polygon) => ({
          polygon,
          color: "#7b8559",
          pitch: [1000, 1000] as const,
          gap: 0,
        })),
        0.0015,
      ),
      slabs: groundSurfaceGeometry(
        data,
        layout.courtyardPaving.map(({ polygon }) => ({
          polygon,
          color: WEST_GROUNDS_MATERIALS.slab.color,
          pitch: [0.45, 0.45] as const,
          gap: 0.006,
          gridYaw: SCHOOL_NORTH.yaw,
        })),
        0.0025,
      ),
      joints: groundSurfaceGeometry(
        data,
        layout.courtyardPaving.map(({ polygon }) => ({
          polygon,
          color: "#62675d",
          pitch: [1000, 1000] as const,
          gap: 0,
        })),
        0.0007,
      ),
      service: groundSurfaceGeometry(
        data,
        layout.servicePaving.map((polygon) => ({
          polygon,
          color: "#858a7f",
          pitch: [0.105, 0.21] as const,
          gap: 0.005,
          stagger: true,
          gridYaw: SCHOOL_NORTH.yaw,
        })),
        0.003,
      ),
      serviceBed: groundSurfaceGeometry(
        data,
        layout.servicePaving.map((polygon) => ({
          polygon,
          color: "#62675d",
          pitch: [1000, 1000] as const,
          gap: 0,
        })),
        0.0007,
      ),
    }),
    [data, layout],
  );
  useEffect(
    () => () => {
      turf.dispose();
      Object.values(surfaces).forEach((g) => g.dispose());
    },
    [surfaces, turf],
  );
  return (
    <group name="Reviewed setback, inner courtyard and perimeter ground infill">
      {(["serviceBed", "service"] as const).map((name) => (
        <mesh
          key={name}
          geometry={surfaces[name]}
          receiveShadow
          name="Western service hardstanding continuation"
        >
          <meshStandardMaterial
            vertexColors
            roughness={0.96}
            customProgramCacheKey={() => "campus-service-open-access-v1"}
            onBeforeCompile={(shader) => {
              applyAulaCellarCut(shader, data);
              applyWestGroundHallTerrainCut(shader, data);
            }}
          />
        </mesh>
      ))}
      <mesh
        geometry={surfaces.grass}
        receiveShadow
        name="Existing turf extended to retained boundaries"
      >
        <meshStandardMaterial
          map={turf}
          vertexColors
          roughness={1}
          customProgramCacheKey={() => "campus-infill-open-access-v1"}
          onBeforeCompile={(shader) => {
            applyAulaCellarCut(shader, data);
            applyWestGroundHallTerrainCut(shader, data);
          }}
        />
      </mesh>
      <mesh
        geometry={surfaces.joints}
        receiveShadow
        name="Inner court opaque slab joint backing"
      >
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh
        geometry={surfaces.slabs}
        receiveShadow
        name="Inner court terrain-following slabs"
      >
        <meshStandardMaterial
          vertexColors
          roughness={WEST_GROUNDS_MATERIALS.slab.roughness}
        />
      </mesh>
    </group>
  );
};
