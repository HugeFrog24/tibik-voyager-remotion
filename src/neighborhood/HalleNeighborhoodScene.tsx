import { ClassroomLanding } from "./ClassroomLanding";
import { CampusGroundCoverage } from "./CampusGroundCoverage";
import { RenderGeometryAudit } from "./RenderGeometryAudit";
import { useSchoolStoryTime } from "./SchoolStoryTime";
import { westGroundHallCamera } from "./westGroundHallCamera";
import { aulaCameras } from "./aulaCameras";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  getInputProps,
  Interactive,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import {
  neighborhoodCamera,
  terrainHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import { SchoolNorthFacade } from "./SchoolNorthFacade";
import { SchoolNorthAlternativeEntrance } from "./SchoolNorthAlternativeEntrance";
import { SchoolNorthSideAccess } from "./SchoolNorthSideAccess";
import { SchoolWasteEnclosure } from "./SchoolWasteEnclosure";
import { SchoolBalancePlayground } from "./SchoolBalancePlayground";
import { SchoolGroundBells } from "./SchoolGroundBells";
import { SchoolPlayHills } from "./SchoolPlayHills";
import { SchoolSports } from "./SchoolSports";
import { SportsTrees } from "./SportsTrees";
import { SchoolLitterBins } from "./SchoolLitterBins";
import { SchoolApronGarden } from "./SchoolApronGarden";
import { SchoolBenchGrove } from "./SchoolBenchGrove";
import { SchoolFanBench } from "./SchoolFanBench";
import { SchoolYardPaint } from "./SchoolYardPaint";
import { SchoolAulaCellar } from "./SchoolAulaCellar";
import { ZebraCrossing } from "./ZebraCrossing";
import { PerimeterFence } from "./PerimeterFence";
import { AstronomicalLighting, SceneSunLight } from "./AstronomicalLighting";
import { SceneReflections } from "./SceneReflections";
import { solarLighting } from "./solarLighting";
import { atmosphereState } from "./atmosphereState";
import { SchoolBellAudio } from "./SchoolBellAudio";
import {
  formatMovieTime,
  movieTimeAtFrame,
  type MovieClockConfig,
} from "./movieClock";
import { applyAulaCellarCut } from "./aulaCellarLayout";
import { PLAY_HILLS, playTunnelPlacement } from "./playHillsLayout";
import {
  sideAccessPanel,
  sideRampClippingPlanes,
} from "./northSideAccessLayout";
import { isDetailedNorthTriangle } from "./schoolNorthLayout";
import { SchoolRoofs } from "./SchoolRoofs";
import { SCHOOL_BUILDING_ID } from "./schoolRoofLayout";
import { SchoolCourtyardFacades } from "./SchoolCourtyardFacades";
import {
  courtyardPanels,
  facadePanel,
  isDetailedCourtyardTriangle,
} from "./schoolCourtyardLayout";
import { eastPanels } from "./schoolEastLayout";
import { SchoolEastFacades } from "./SchoolEastFacades";
import { southPanels } from "./schoolSouthLayout";
import { SchoolSouthFacades } from "./SchoolSouthFacades";
import { westPanels } from "./schoolWestLayout";
import { SchoolWestFacades } from "./SchoolWestFacades";
import { SchoolWestGrounds } from "./SchoolWestGrounds";
import { SchoolCirculation } from "./SchoolCirculation";
import { PerimeterPlanting } from "./PerimeterPlanting";
import { approvedTreeAdditionsLayout } from "./approvedTreeAdditionsLayout";
import { FoliagePlants, SchoolFoliageProvider } from "./SchoolFoliage";
import { blocksSouthGate } from "./schoolGateLayout";
import { SchoolNorthHallway } from "./SchoolNorthHallway";
import { SchoolWestHallway } from "./SchoolWestHallway";
import { SchoolWestGroundHallway } from "./SchoolWestGroundHallway";
import {
  westGroundHallRegistration,
  westGroundWallRemainder,
  WEST_GROUND_BOUNDARY_OFFSETS,
  applyWestGroundHallTerrainCut,
  type GroundHallView,
} from "./westGroundHallLayout";
import { SchoolGymInterior } from "./SchoolGymInterior";
import { ClassroomInterior } from "./ClassroomInterior";
import { AulaInterior } from "./AulaInterior";
import { aulaRegistration, aulaWorldPoint, type AulaView } from "./aulaLayout";
import {
  aulaShellWallRemainder,
  AULA_EAST_DOOR_OFFSETS,
  AULA_NORTH_DOOR_OFFSETS,
  AULA_KITCHEN_BOUNDARY_OFFSETS,
  WEST_HALL_JUNCTION_OFFSETS,
  WEST_STAIR_JUNCTION_OFFSETS,
} from "./aulaShellOpening";
import { classroomBayWallRemainder } from "./classroomShellOpening";
import {
  classroomCameras,
  classroomRegistration,
  classroomWorldPoint,
  type ClassroomView,
} from "./classroomLayout";
import { ZerbsterSouthFacade } from "./ZerbsterSouthFacade";
import { KatharinenStreet } from "./KatharinenStreet";
import { KatharinenFacade } from "./KatharinenFacade";
import { KatharinenAttachedFacade } from "./KatharinenAttachedFacade";
import { KatharinenRearFacade } from "./KatharinenRearFacade";
import {
  katharinenAllContextWalls,
  katharinenRearOwnedFaces,
  KATHARINEN_REAR_BUILDINGS,
} from "./katharinenRearLayout";
import { zerbsterContextWallPositions } from "./zerbsterLayout";
import { ZerbsterRow } from "./ZerbsterRow";
import { zerbsterRowContextWalls } from "./zerbsterRowLayout";
import { northHallwayCamera } from "./northHallwayLayout";
import { serviceWalkDoorOpen } from "./aulaConnectionLayout";
import { AwoBuilding } from "./AwoBuilding";
import { ResidentialBlock } from "./ResidentialBlock";
import { ResidentialForecourt } from "./ResidentialForecourt";
import { MediMobilPavilion } from "./MediMobilPavilion";
import { MEDI_MOBIL_ID } from "./mediMobilLayout";
import { ZscherbenerSealedFacade } from "./ZscherbenerSealedFacade";
import { sealedCellarWells } from "./zscherbenerSealedLayout";
import { sealedRowAllContextWalls } from "./zscherbenerRearLayout";
import { ZscherbenerRearFacade } from "./ZscherbenerRearFacade";
import { ZscherbenerStreet } from "./ZscherbenerStreet";
import { ZscherbenerCrossingSignals } from "./ZscherbenerCrossingSignals";
import { ZscherbenerEastStreet } from "./ZscherbenerEastStreet";
import { ZscherbenerStreetSigns } from "./ZscherbenerStreetSigns";
import { NorthLandscape } from "./NorthLandscape";
import { NorthParking } from "./NorthParking";
import { HundewiesePlanting } from "./HundewiesePlanting";
import { terrainOpeningGeometry } from "./terrainOpeningGeometry";
import { RESIDENTIAL_IDS } from "./residentialLayout";
import { NEST_SWING } from "./nestSwingLayout";
import { AWO_BUILDING_IDS, UTILITY_SHED_ID } from "./awoLayout";
import { UtilityShed } from "./UtilityShed";

import { SchoolArrivalFrog } from "./SchoolArrivalFrog";
import { PlushWalkingFrog } from "../frog/PlushWalkingFrog";
import {
  schoolKatharinenCornerCamera,
  schoolKatharinenDeparturePlan,
} from "./schoolKatharinenCornerLayout";
import {
  schoolDepartureCamera,
  schoolDeparturePlan,
} from "./schoolDepartureLayout";
import { schoolSwingCamera } from "./schoolSwingMotion";
import { schoolSportsShotCamera } from "./schoolSportsShotLayout";
import { schoolCourtyardShotCamera } from "./schoolCourtyardShotLayout";
import { schoolDrumLayout } from "./schoolDrumLayout";
import { SchoolCourtyardDrummer } from "./SchoolCourtyardDrummer";
import { SchoolArrivalClouds } from "./SchoolArrivalClouds";
import { SchoolArrivalCrows } from "./SchoolArrivalCrows";
import { SOCIAL_SAFE_FRAME } from "../socialSafeFrame";
import {
  schoolArrivalCamera,
  schoolEstablishCamera,
  type SchoolArrivalSettings,
} from "./schoolArrivalLayout";

const ASSETS = "neighborhood/halle-oebisfelder/";

export type HalleNeighborhoodProps = {
  arrivalShot?: SchoolArrivalSettings;
  swingShot?: boolean;
  drumShot?: boolean;
  courtyardShot?: boolean;
  sportsShot?: boolean;
  departureShot?: boolean;
  katharinenCornerShot?: boolean;
  establishShot?: boolean | "afternoon";
  socialSafeFrame?: boolean;
  showAttribution?: boolean;
  inspection?: import("./inspectionMetadata").InspectionMetadata;
  azimuth: number;
  altitude: number;
  distance: number;
  orbit: boolean;
  showTrees: boolean;
  showTrampolineTrees?: boolean;
  showLabels: boolean;
  focusX: number;
  focusZ: number;
  targetHeight: number;
  hallway?: boolean;
  hallwayWalk?: boolean;
  classroomView?: Exclude<ClassroomView, "map">;
  aulaView?: Exclude<AulaView, "map">;
  westGroundView?: GroundHallView;
  serviceDoorOpen?: number;
  fieldOfView?: number;
  movieClock?: MovieClockConfig;
  showMovieClock?: boolean;
  schoolBells?: boolean;
  schoolClosureDates?: string[];
};

const useNeighborhood = (coverageAudit: "control" | "red" | undefined) => {
  const [handle] = useState(() =>
    delayRender("Loading local Halle survey data"),
  );
  const [assets, setAssets] = useState<{
    data: NeighborhoodData;
    texture: Texture;
    muralTexture: Texture;
    signTexture: Texture;
  } | null>(null);
  useEffect(() => {
    let active = true;
    let loaded: Texture[] = [];
    Promise.all([
      fetch(staticFile(ASSETS + "scene.json")).then((response) => {
        if (!response.ok)
          throw new Error(`Neighborhood data: HTTP ${response.status}`);
        return response.json() as Promise<NeighborhoodData>;
      }),
      coverageAudit === "red"
        ? Promise.resolve().then(() => {
            // Only the source orthophoto is marked. All modeled materials,
            // clipping shaders and real red props retain their original data.
            const marker = new DataTexture(
              new Uint8Array([255, 0, 0, 255]),
              1,
              1,
            );
            marker.needsUpdate = true;
            return marker;
          })
        : new TextureLoader().loadAsync(staticFile(ASSETS + "orthophoto.jpg")),
      new TextureLoader().loadAsync(staticFile(ASSETS + "mural-stitched.png")),
      new TextureLoader().loadAsync(
        staticFile(ASSETS + "textures/zebra-crossing-sign.png"),
      ),
    ])
      .then(([data, texture, muralTexture, signTexture]) => {
        loaded = [texture, muralTexture, signTexture];
        loaded.forEach((t) => {
          t.colorSpace = SRGBColorSpace;
          t.anisotropy = 8;
        });
        if (active) setAssets({ data, texture, muralTexture, signTexture });
        else loaded.forEach((t) => t.dispose());
      })
      .catch((error: unknown) => {
        if (active) cancelRender(error);
      });
    return () => {
      active = false;
      loaded.forEach((t) => t.dispose());
    };
  }, [coverageAudit]);
  useLayoutEffect(() => {
    if (assets) continueRender(handle);
  }, [assets, handle]);
  return assets;
};

const makeGeometry = (positions: number[], size: number, aerial = true) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  if (aerial) {
    const uv: number[] = [];
    for (let i = 0; i < positions.length; i += 3)
      uv.push(positions[i] / size + 0.5, 0.5 - positions[i + 2] / size);
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  }
  geometry.computeVertexNormals();
  return geometry;
};

const SurveyGeometry = ({
  data,
  texture,
}: {
  data: NeighborhoodData;
  texture: Texture;
}) => {
  const rampCut = useMemo(() => sideRampClippingPlanes(data), [data]);
  const tunnel = useMemo(() => playTunnelPlacement(data), [data]);
  const geometries = useMemo(() => {
    const n = data.terrain.divisions;
    const positions: number[] = [];
    const uv: number[] = [];
    const indices: number[] = [];
    for (let r = 0; r <= n; r++) {
      for (let c = 0; c <= n; c++) {
        positions.push(
          (c / n - 0.5) * data.sizeMeters,
          data.terrain.heights[r * (n + 1) + c],
          (r / n - 0.5) * data.sizeMeters,
        );
        uv.push(c / n, 1 - r / n);
        if (r < n && c < n) {
          const a = r * (n + 1) + c;
          indices.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
        }
      }
    }
    const terrain = makeGeometry(positions, data.sizeMeters, false);
    terrain.setIndex(indices);
    terrain.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    terrain.computeVertexNormals();
    const openedTerrain = terrainOpeningGeometry(
      terrain,
      sealedCellarWells(data).map((w) => w.polygon),
    );
    terrain.dispose();
    return {
      terrain: openedTerrain,
      walls: makeGeometry(
        data.buildings
          .filter(
            (b) =>
              b.id !== "DEST_DESTLIKA0000SG35" &&
              b.id !== MEDI_MOBIL_ID &&
              !AWO_BUILDING_IDS.includes(b.id) &&
              !RESIDENTIAL_IDS.includes(b.id) &&
              b.id !== UTILITY_SHED_ID,
          )
          .flatMap((b) =>
            KATHARINEN_REAR_BUILDINGS.includes(b.id)
              ? katharinenAllContextWalls(b, data)
              : zerbsterContextWallPositions(
                  {
                    ...b,
                    walls: zerbsterRowContextWalls({
                      ...b,
                      walls: sealedRowAllContextWalls(b, data),
                    }),
                  },
                  data,
                ),
          ),
        data.sizeMeters,
        false,
      ),
      school: (() => {
        const source = data.buildings
          .filter((b) => b.id === "DEST_DESTLIKA0000SG35")
          .flatMap((b) => b.walls);
        const positions: number[] = [];
        const courtPanels = courtyardPanels(data.schoolCourtyardFacades);
        const east = eastPanels(data);
        const south = southPanels(data);
        const west = westPanels(data);
        const sideAccess = sideAccessPanel(data);
        const roofSteps = data.schoolRoofStepFacades.map(facadePanel);
        const classroom = classroomRegistration(data);
        const aula = aulaRegistration(data);
        const groundHall = westGroundHallRegistration(data);
        for (let i = 0; i < source.length; i += 9) {
          if (
            !isDetailedNorthTriangle(source, i) &&
            !isDetailedCourtyardTriangle(source, i, courtPanels) &&
            !isDetailedCourtyardTriangle(source, i, east) &&
            !isDetailedCourtyardTriangle(source, i, south) &&
            !isDetailedCourtyardTriangle(source, i, west) &&
            !isDetailedCourtyardTriangle(source, i, [sideAccess]) &&
            !isDetailedCourtyardTriangle(source, i, roofSteps)
          ) {
            const isAula = (
              [
                ...AULA_EAST_DOOR_OFFSETS,
                ...AULA_NORTH_DOOR_OFFSETS,
                ...AULA_KITCHEN_BOUNDARY_OFFSETS,
                ...WEST_HALL_JUNCTION_OFFSETS,
                ...WEST_STAIR_JUNCTION_OFFSETS,
              ] as number[]
            ).includes(i);
            positions.push(
              ...((WEST_GROUND_BOUNDARY_OFFSETS as readonly number[]).includes(
                i,
              )
                ? westGroundWallRemainder(source, i, groundHall)
                : isAula
                  ? aulaShellWallRemainder(source, i, aula)
                  : classroomBayWallRemainder(source, i, classroom)),
            );
          }
        }
        const geometry = makeGeometry(positions, data.sizeMeters, false);
        return geometry;
      })(),
      roofs: makeGeometry(
        data.buildings
          .filter(
            (b) =>
              b.id !== SCHOOL_BUILDING_ID &&
              b.id !== MEDI_MOBIL_ID &&
              !AWO_BUILDING_IDS.includes(b.id) &&
              b.id !== UTILITY_SHED_ID,
          )
          .flatMap((b) => b.roofs),
        data.sizeMeters,
      ),
    };
  }, [data]);
  const clipping = useMemo(
    () => [
      new Plane(new Vector3(1, 0, 0), data.sizeMeters / 2),
      new Plane(new Vector3(-1, 0, 0), data.sizeMeters / 2),
      new Plane(new Vector3(0, 0, 1), data.sizeMeters / 2),
      new Plane(new Vector3(0, 0, -1), data.sizeMeters / 2),
    ],
    [data],
  );
  useEffect(
    () => () => {
      Object.values(geometries).forEach((g) => g.dispose());
    },
    [geometries],
  );
  return (
    <group name="Official LoD2 buildings and DGM1 terrain">
      <mesh geometry={geometries.terrain} receiveShadow>
        <meshStandardMaterial
          map={texture}
          roughness={1}
          clippingPlanes={rampCut}
          clipIntersection
          clipShadows
          customProgramCacheKey={() =>
            "play-hill-cellar-and-west-ground-hall-v3"
          }
          onBeforeCompile={(shader) => {
            shader.uniforms.playTunnelCenter = {
              value: new Vector3(
                PLAY_HILLS.center[0],
                tunnel.pipeY,
                PLAY_HILLS.center[1],
              ),
            };
            shader.vertexShader =
              "varying vec3 vPlayTunnelWorld;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\nvPlayTunnelWorld=(modelMatrix*vec4(transformed,1.0)).xyz;",
              );
            shader.fragmentShader =
              "varying vec3 vPlayTunnelWorld;\nuniform vec3 playTunnelCenter;\n" +
              shader.fragmentShader.replace(
                "#include <clipping_planes_fragment>",
                `#include <clipping_planes_fragment>
            vec3 tunnelDelta=vPlayTunnelWorld-playTunnelCenter;
            if(abs(tunnelDelta.z)<${(PLAY_HILLS.size[1] / 2 + 0.04).toFixed(3)} && dot(tunnelDelta.xy,tunnelDelta.xy)<${((PLAY_HILLS.tunnelRadius + 0.025) ** 2).toFixed(6)}) discard;`,
              );
            applyAulaCellarCut(shader, data);
            applyWestGroundHallTerrainCut(shader, data);
          }}
        />
      </mesh>
      <mesh geometry={geometries.walls} castShadow receiveShadow>
        <meshStandardMaterial
          color="#d7d4ca"
          roughness={0.92}
          side={DoubleSide}
          clippingPlanes={clipping}
          clipShadows
        />
      </mesh>
      <mesh geometry={geometries.school} castShadow receiveShadow>
        <meshStandardMaterial
          color="#d9d8d1"
          roughness={0.92}
          side={DoubleSide}
          clippingPlanes={clipping}
          clipShadows
        />
      </mesh>
      <mesh geometry={geometries.roofs} castShadow receiveShadow>
        <meshStandardMaterial
          map={texture}
          color="#e4e6e5"
          roughness={0.94}
          side={DoubleSide}
          clippingPlanes={clipping}
          clipShadows
        />
      </mesh>
    </group>
  );
};

const Trees = ({ data }: { data: NeighborhoodData }) => {
  const plants = useMemo(
    () =>
      data.trees
        .filter(
          (tree) =>
            !blocksSouthGate(
              tree.position[0],
              tree.position[2],
              tree.crownRadius,
            ) &&
            !NEST_SWING.removedOsmTreeIds.includes(tree.id) &&
            !data.westGroundTrees.some(
              (t) =>
                Math.hypot(
                  t.position[0] - tree.position[0],
                  t.position[2] - tree.position[2],
                ) < 3,
            ),
        )
        .map((t) => ({ ...t, id: `osm-${t.id}` })),
    [data],
  );
  return (
    <FoliagePlants
      plants={plants}
      name="OSM tree locations with DOM1 heights"
    />
  );
};

const ApprovedTreeAdditions = ({ data }: { data: NeighborhoodData }) => {
  const plants = useMemo(() => approvedTreeAdditionsLayout(data), [data]);
  return (
    <FoliagePlants
      plants={plants}
      name="Aerial-registered courtyard and north additions with DOM1 heights"
    />
  );
};

const Camera = (props: HalleNeighborhoodProps & { data: NeighborhoodData }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { camera } = useThree();
  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      if (props.socialSafeFrame)
        camera.setViewOffset(
          width,
          height,
          (0.5 - SOCIAL_SAFE_FRAME.centerX) * width,
          (0.5 - SOCIAL_SAFE_FRAME.centerY) * height,
          width,
          height,
        );
      else if (camera.view?.enabled) camera.clearViewOffset();
    }
    if (
      props.courtyardShot ||
      props.sportsShot ||
      props.departureShot ||
      props.katharinenCornerShot
    ) {
      const view = props.katharinenCornerShot
        ? schoolKatharinenCornerCamera(props.data, frame / fps)
        : props.departureShot
          ? schoolDepartureCamera(props.data, frame / fps)
          : props.sportsShot
            ? schoolSportsShotCamera(props.data, frame / fps)
            : schoolCourtyardShotCamera(props.data, frame / fps);
      if (camera instanceof PerspectiveCamera) {
        camera.fov = view.fov;
        if ("near" in view && typeof view.near === "number")
          camera.near = view.near;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(view.eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target);
      if ("roll" in view && typeof view.roll === "number")
        camera.rotateZ(view.roll);
      camera.updateMatrixWorld();
      return;
    }
    if (props.drumShot) {
      const view = schoolDrumLayout(props.data, frame / fps);
      if (camera instanceof PerspectiveCamera) {
        camera.fov = view.fov;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(view.eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      return;
    }
    if (props.swingShot) {
      const view = schoolSwingCamera(props.data, frame / fps);
      camera.position.copy(view.eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      return;
    }
    if (props.establishShot) {
      const view = schoolEstablishCamera(
        props.data,
        frame / fps,
        props.establishShot === "afternoon",
      );
      camera.position.copy(view.eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      return;
    }
    if (props.arrivalShot) {
      const view = schoolArrivalCamera(
        props.data,
        frame / fps,
        props.arrivalShot,
      );
      if (camera instanceof PerspectiveCamera) {
        camera.near = view.near;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(view.eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      return;
    }
    if (props.westGroundView) {
      const view = westGroundHallCamera(
        props.data,
        props.westGroundView,
        frame / fps,
      );
      camera.position.copy(view.eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      return;
    }
    if (props.aulaView) {
      const room = aulaRegistration(props.data),
        view = aulaCameras(room, props.aulaView, frame / fps);
      camera.position.copy(aulaWorldPoint(room, view.eye));
      camera.up.set(0, 1, 0);
      camera.lookAt(aulaWorldPoint(room, view.target));
      camera.updateMatrixWorld();
      return;
    }
    if (props.classroomView) {
      const room = classroomRegistration(props.data),
        view = classroomCameras(room, props.classroomView);
      camera.position.copy(classroomWorldPoint(room, view.eye));
      camera.up.set(0, 1, 0);
      camera.lookAt(classroomWorldPoint(room, view.target));
      camera.updateMatrixWorld();
      return;
    }
    const view = props.hallway
      ? northHallwayCamera(frame / fps, props.hallwayWalk ?? true)
      : neighborhoodCamera(
          frame / fps,
          props.azimuth,
          props.altitude,
          props.distance,
          props.orbit,
          [props.focusX, props.targetHeight, props.focusZ],
        );
    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
  }, [
    camera,
    frame,
    fps,
    props.arrivalShot,
    props.swingShot,
    props.drumShot,
    props.courtyardShot,
    props.sportsShot,
    props.departureShot,
    props.katharinenCornerShot,
    props.establishShot,
    props.socialSafeFrame,
    width,
    height,
    props.azimuth,
    props.altitude,
    props.distance,
    props.orbit,
    props.focusX,
    props.focusZ,
    props.targetHeight,
    props.hallway,
    props.hallwayWalk,
    props.classroomView,
    props.aulaView,
    props.westGroundView,
    props.data,
  ]);
  return null;
};

export const HalleNeighborhoodScene = (props: HalleNeighborhoodProps) => {
  const requestedAudit = getInputProps().__aerialCoverageAudit;
  const coverageAudit =
    requestedAudit === "control" || requestedAudit === "red"
      ? requestedAudit
      : undefined;
  const { width, height, fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const story = useSchoolStoryTime();
  const movieTime = props.movieClock
    ? movieTimeAtFrame(props.movieClock, frame, fps)
    : (story?.instant ?? null);
  const movieTimestamp = movieTime?.getTime();
  const assets = useNeighborhood(coverageAudit);
  const sun = useMemo(
    () =>
      movieTimestamp !== undefined && assets
        ? atmosphereState(
            new Date(movieTimestamp),
            assets.data.center.lat,
            assets.data.center.lon,
            assets.data.gridNorthConvergenceDegrees,
          )
        : null,
    [movieTimestamp, assets],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#dce6ec" }}>
      {props.movieClock && props.schoolBells ? (
        <SchoolBellAudio
          clock={props.movieClock}
          closures={props.schoolClosureDates}
        />
      ) : null}
      {assets ? (
        <ThreeCanvas
          width={width}
          height={height}
          camera={{
            fov: props.hallway ? 64 : (props.fieldOfView ?? 40),
            near:
              props.arrivalShot ||
              props.swingShot ||
              props.drumShot ||
              props.classroomView?.length ||
              props.aulaView ||
              props.westGroundView
                ? 0.025
                : props.hallway
                  ? 0.04
                  : 1,
            far: 3000,
          }}
          shadows={coverageAudit ? false : { type: PCFShadowMap }}
          onCreated={({ gl }) => {
            gl.localClippingEnabled = true;
          }}
          style={{ width: "100%", height: "100%" }}
        >
          <Camera {...props} data={assets.data} />
          <SchoolFoliageProvider
            data={assets.data}
            sunDirection={sun?.direction}
            sunPower={sun?.directIntensity ?? 2.2}
            timeOffset={
              story?.animationOffset ??
              (props.movieClock
                ? (Date.parse(props.movieClock.start) % 86400000) / 1000
                : 0)
            }
            timeScale={story ? 1 : (props.movieClock?.timeScale ?? 1)}
          >
            {sun ? (
              <AstronomicalLighting
                state={sun}
                distantCloudBank={Boolean(props.departureShot)}
                cloudSeconds={
                  story ? story.animationOffset + frame / fps : undefined
                }
                hallway={props.hallway}
                focus={[props.focusX, props.targetHeight, props.focusZ]}
                distance={props.distance}
              />
            ) : (
              <>
                <color attach="background" args={["#dce6ec"]} />
                <hemisphereLight
                  args={["#e7f2ff", "#8d9275", props.hallway ? 0.85 : 2.2]}
                />
                <SceneSunLight
                  color="#fff1dc"
                  intensity={2.2}
                  direction={[-0.3796, 0.84365, 0.3796]}
                  focus={[props.focusX, props.targetHeight, props.focusZ]}
                  distance={props.distance}
                  hallway={props.hallway}
                />
              </>
            )}
            {props.swingShot ? (
              <hemisphereLight
                name="Swing shot — open-sky and warm sand bounce fill"
                args={["#eaf3ff", "#b3a17b", 1.1 * (sun?.daylight ?? 1)]}
              />
            ) : null}
            <SurveyGeometry {...assets} />
            {props.drumShot ? (
              <SchoolCourtyardDrummer data={assets.data} />
            ) : null}
            {props.katharinenCornerShot ? (
              <PlushWalkingFrog
                plan={schoolKatharinenDeparturePlan(assets.data)}
              />
            ) : null}
            {props.departureShot ? (
              <PlushWalkingFrog plan={schoolDeparturePlan(assets.data)} />
            ) : null}
            {props.arrivalShot ? (
              <SchoolArrivalCrows
                data={assets.data}
                settings={props.arrivalShot}
              />
            ) : null}
            {props.arrivalShot ? (
              <SchoolArrivalFrog
                data={assets.data}
                settings={props.arrivalShot}
              />
            ) : null}
            <AwoBuilding data={assets.data} />
            <ResidentialBlock data={assets.data} />
            <ResidentialForecourt data={assets.data} />
            <MediMobilPavilion data={assets.data} />
            <ZscherbenerSealedFacade data={assets.data} />
            <ZscherbenerRearFacade data={assets.data} />
            <ZscherbenerStreet data={assets.data} sunAltitude={sun?.altitude} />
            <ZscherbenerCrossingSignals data={assets.data} />
            <ZscherbenerEastStreet data={assets.data} />
            <ZscherbenerStreetSigns data={assets.data} />
            <ZerbsterSouthFacade data={assets.data} />
            <KatharinenStreet data={assets.data} />
            <KatharinenFacade data={assets.data} />
            <KatharinenAttachedFacade
              data={assets.data}
              excludeSourceFaces={katharinenRearOwnedFaces}
            />
            <KatharinenRearFacade data={assets.data} />
            <ZerbsterRow data={assets.data} />
            <UtilityShed data={assets.data} />
            <SchoolRoofs data={assets.data} />
            <SchoolCourtyardFacades data={assets.data} />
            <SchoolEastFacades data={assets.data} />
            <SchoolGymInterior
              data={assets.data}
              lightsOn={Boolean(
                movieTime &&
                solarLighting(
                  movieTime,
                  assets.data.center.lat,
                  assets.data.center.lon,
                ).altitude < 4,
              )}
            />
            <ClassroomLanding data={assets.data} />
            <ClassroomInterior
              teaching={Boolean(props.classroomView)}
              time={movieTime ?? undefined}
              data={assets.data}
              lightsOn={Boolean(
                movieTime &&
                solarLighting(
                  movieTime,
                  assets.data.center.lat,
                  assets.data.center.lon,
                ).altitude < 4,
              )}
            />
            <AulaInterior
              time={movieTime ?? undefined}
              data={assets.data}
              lightsOn={Boolean(
                props.aulaView ||
                (movieTime &&
                  solarLighting(
                    movieTime,
                    assets.data.center.lat,
                    assets.data.center.lon,
                  ).altitude < 4),
              )}
              serviceDoorOpen={
                props.aulaView === "service-walk" ||
                props.aulaView === "service-return"
                  ? serviceWalkDoorOpen(
                      aulaRegistration(assets.data),
                      frame / fps,
                      props.aulaView === "service-return",
                    )
                  : (props.serviceDoorOpen ?? 1)
              }
            />
            <SchoolSouthFacades data={assets.data} />
            <SchoolWestFacades data={assets.data} />
            <SchoolWestGrounds
              data={assets.data}
              swingSeconds={props.swingShot ? frame / fps : undefined}
            />
            <SchoolCirculation data={assets.data} />
            {props.showTrees ? <PerimeterPlanting data={assets.data} /> : null}
            {props.showTrees ? (
              <ApprovedTreeAdditions data={assets.data} />
            ) : null}
            <SchoolNorthFacade
              muralTexture={assets.muralTexture}
              data={assets.data}
              muralLit={Boolean(movieTime)}
            />
            <SchoolNorthAlternativeEntrance data={assets.data} />
            <SchoolNorthSideAccess data={assets.data} />
            <SchoolWasteEnclosure data={assets.data} />
            <SchoolBalancePlayground data={assets.data} />
            <SchoolGroundBells data={assets.data} />
            <SchoolPlayHills data={assets.data} />
            <SchoolSports data={assets.data} />
            {props.showTrees || props.showTrampolineTrees ? (
              <SportsTrees data={assets.data} />
            ) : null}
            <SchoolLitterBins data={assets.data} />
            <SchoolApronGarden data={assets.data} />
            <SchoolBenchGrove data={assets.data} />
            <SchoolFanBench data={assets.data} />
            <SchoolYardPaint data={assets.data} />
            <SchoolAulaCellar data={assets.data} />
            <ZebraCrossing
              data={assets.data}
              signTexture={assets.signTexture}
            />
            <PerimeterFence data={assets.data} />
            <HundewiesePlanting data={assets.data} />
            <NorthLandscape data={assets.data} showTrees={props.showTrees} />
            <CampusGroundCoverage data={assets.data} />
            <NorthParking data={assets.data} />
            <SchoolNorthHallway
              interiorView={
                props.hallway || props.aulaView?.startsWith("service-")
              }
              lightsOn={Boolean(
                props.aulaView ||
                (movieTime &&
                  solarLighting(
                    movieTime,
                    assets.data.center.lat,
                    assets.data.center.lon,
                  ).altitude < 4),
              )}
            />
            <SchoolWestHallway
              data={assets.data}
              lightsOn={Boolean(
                props.hallway ||
                props.aulaView ||
                props.westGroundView ||
                (movieTime &&
                  solarLighting(
                    movieTime,
                    assets.data.center.lat,
                    assets.data.center.lon,
                  ).altitude < 4),
              )}
            />
            <SchoolWestGroundHallway
              data={assets.data}
              lightsOn={Boolean(
                props.westGroundView ||
                (movieTime &&
                  solarLighting(
                    movieTime,
                    assets.data.center.lat,
                    assets.data.center.lon,
                  ).altitude < 4),
              )}
            />
            {props.showTrees ? <Trees data={assets.data} /> : null}
            {props.showLabels ? (
              <group position={[0, terrainHeight(assets.data, 0, 0) + 1.5, 0]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[3, 4.2, 48]} />
                  <meshBasicMaterial color="#76d8ff" side={DoubleSide} />
                </mesh>
                <mesh position={[0, 4, 0]}>
                  <cylinderGeometry args={[0.2, 0.2, 8, 8]} />
                  <meshBasicMaterial color="#76d8ff" />
                </mesh>
              </group>
            ) : null}
            {!coverageAudit ? (
              <SceneReflections
                lightingKey={sun?.key}
                linearCapture={Boolean(props.arrivalShot)}
              />
            ) : null}
            {props.arrivalShot ? <SchoolArrivalClouds sun={sun} /> : null}
            <RenderGeometryAudit />
          </SchoolFoliageProvider>
        </ThreeCanvas>
      ) : null}
      {movieTime && props.showMovieClock ? (
        <Interactive.Div
          name="Movie date and local time"
          style={{
            position: "absolute",
            top: 35,
            right: 40,
            color: "#edf1f3",
            backgroundColor: "#16232bd9",
            padding: "12px 18px",
            fontFamily: "Arial, sans-serif",
            fontSize: 24,
          }}
        >
          {formatMovieTime(movieTime)} · Halle
        </Interactive.Div>
      ) : null}
      {props.showLabels ? (
        <Interactive.Div
          name="Neighborhood location"
          style={{
            position: "absolute",
            top: 60,
            left: 66,
            color: "#1b303a",
            fontFamily: "Arial, sans-serif",
            padding: "21px 27px",
            backgroundColor: "#f6faf8ee",
            borderRadius: 4,
          }}
        >
          <div style={{ fontSize: 18, letterSpacing: 4, marginBottom: 9 }}>
            HALLE (SAALE) · NEUSTADT
          </div>
          <div style={{ fontSize: 38, fontWeight: 600 }}>Oebisfelder Weg 2</div>
          <div style={{ fontSize: 20, marginTop: 10, color: "#47606b" }}>
            500 × 500 m · measured geometry study
          </div>
        </Interactive.Div>
      ) : null}
      {props.showAttribution !== false ? (
        <Interactive.Div
          name="Geodata attribution"
          style={{
            position: "absolute",
            bottom: props.socialSafeFrame ? undefined : 30,
            top: props.socialSafeFrame ? "61.5%" : undefined,
            left: props.socialSafeFrame ? "6%" : 40,
            maxWidth: props.socialSafeFrame ? "86%" : undefined,
            color: "#243b43",
            backgroundColor: "#f6faf8e8",
            padding: "10px 15px",
            fontFamily: "Arial, sans-serif",
            fontSize: 16,
            borderRadius: 3,
          }}
        >
          © GeoBasis-DE / LVermGeo ST · dl-de/by-2-0 · © OpenStreetMap
          contributors · ODbL 1.0
          <div style={{ marginTop: 4, fontSize: 14 }}>
            Mural: user-supplied details + Catatine / Wikimedia Commons ·
            photographic composite · CC BY-SA 4.0
          </div>
        </Interactive.Div>
      ) : null}
    </AbsoluteFill>
  );
};
