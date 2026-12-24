import { useSchoolData } from "./useSchoolData";
import { aulaCameras } from "./aulaCameras";
import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  useVideoConfig,
  useCurrentFrame,
} from "remotion";
import { PCFShadowMap } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { AulaInterior } from "./AulaInterior";
import { aulaRegistration, aulaWorldPoint, type AulaView } from "./aulaLayout";
import { SchoolFacadePanel } from "./SchoolCourtyardFacades";
import { SceneReflections } from "./SceneReflections";
import { SchoolNorthHallway } from "./SchoolNorthHallway";
import { SchoolWestHallway } from "./SchoolWestHallway";
import { westHallLayout } from "./westHallLayout";
import { courtyardPanels } from "./schoolCourtyardLayout";
import { SchoolFoliageProvider } from "./SchoolFoliage";
import { serviceWalkDoorOpen } from "./aulaConnectionLayout";

const AulaCamera = ({
  data,
  view,
}: {
  data: NeighborhoodData;
  view: AulaView;
}) => {
  const { camera } = useThree();
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  useLayoutEffect(() => {
    const r = aulaRegistration(data),
      c = aulaCameras(r, view, frame / fps);
    camera.position.copy(aulaWorldPoint(r, c.eye));
    camera.up.set(0, 1, 0);
    camera.lookAt(aulaWorldPoint(r, c.target));
    camera.updateMatrixWorld();
  }, [camera, data, view, frame, fps]);
  return null;
};

export const AulaScene = ({
  view,
  lightsOn,
  showLegend,
  serviceDoorOpen = 1,
}: {
  view: AulaView;
  lightsOn: boolean;
  showLegend: boolean;
  serviceDoorOpen?: number;
}) => {
  const { width, height } = useVideoConfig();
  const data = useSchoolData("Loading the registered west Aula", "Aula data");
  const r = useMemo(() => (data ? aulaRegistration(data) : null), [data]);
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  const kitchen =
    view === "kitchen" || view === "kitchen-map" || view.startsWith("service-");
  const plan =
    view === "map" ||
    view === "kitchen-map" ||
    view === "service-link-map" ||
    view === "west-map";
  const walking = view === "service-walk" || view === "service-return";
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8e5db" }}>
      {data && r ? (
        <ThreeCanvas
          width={width}
          height={height}
          camera={{ near: 0.025, far: 200, fov: aulaCameras(r, view).fov }}
          shadows={{ type: PCFShadowMap }}
        >
          <SchoolFoliageProvider>
            <color
              attach="background"
              args={[view === "map" ? "#e8e5db" : "#dce5e4"]}
            />
            <AulaCamera data={data} view={view} />
            <ambientLight
              intensity={plan ? (kitchen ? 0.8 : 1.2) : kitchen ? 0.35 : 0.48}
              color={kitchen ? "#f0f8ff" : "#fff8e7"}
            />
            <hemisphereLight
              args={[
                "#e4f0f3",
                kitchen ? "#a3b2b4" : "#9d8760",
                kitchen ? 0.35 : 0.65,
              ]}
            />
            <directionalLight
              position={aulaWorldPoint(r, [-9, 15, 7])}
              intensity={2.2}
              color="#fff4df"
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-camera-left={-22}
              shadow-camera-right={22}
              shadow-camera-top={22}
              shadow-camera-bottom={-22}
              shadow-camera-far={75}
              shadow-normalBias={0.012}
              shadow-bias={-0.00005}
            />
            <AulaInterior
              data={data}
              cutaway={plan}
              lightsOn={lightsOn}
              serviceDoorOpen={
                walking
                  ? serviceWalkDoorOpen(
                      r,
                      frame / fps,
                      view === "service-return",
                    )
                  : serviceDoorOpen
              }
            />
            <SchoolNorthHallway
              interiorView={kitchen}
              lightsOn={lightsOn}
              cutaway={plan}
            />
            <SchoolWestHallway data={data} lightsOn={lightsOn} cutaway={plan} />
            {[westHallLayout(data).panel, westHallLayout(data).stair].map(
              (p) => (
                <SchoolFacadePanel
                  key={p.source.sourceWallIndex}
                  panel={p}
                  name="Exact shared west-hall courtyard glazing"
                  twoSided
                />
              ),
            )}
            {courtyardPanels(data.schoolCourtyardFacades, data)
              .filter((p) => [118, 121].includes(p.source.sourceWallIndex))
              .map((p) => (
                <SchoolFacadePanel
                  key={p.source.sourceWallIndex}
                  panel={p}
                  name="Shared courtyard-facing north hallway glazing"
                  twoSided
                />
              ))}
            {view !== "map" ? (
              <SchoolFacadePanel
                panel={r.westGlazing}
                name="Exact shared Aula west glazing"
                frameColor="#557c9c"
                twoSided
              />
            ) : null}
            <SceneReflections />
          </SchoolFoliageProvider>
        </ThreeCanvas>
      ) : null}
      {showLegend ? (
        <Interactive.Div
          name="Aula first prototype legend"
          style={{
            position: "absolute",
            left: 36,
            top: 28,
            padding: "16px 21px",
            backgroundColor: "#f8f6edef",
            fontFamily: "Arial, sans-serif",
            color: "#283a36",
            maxWidth: 410,
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 26 }}>
            Aula · first prototype
          </div>
          <div style={{ fontSize: 18, marginTop: 8 }}>
            North ↑ · stage south · windows west
          </div>
          <div style={{ fontSize: 16, marginTop: 7 }}>
            160 audience seats · 6 dining tables
          </div>
          <div style={{ fontSize: 15, marginTop: 7 }}>
            Balcony and ceiling removed for plan review.
            <br />
            Counts, partitions and balcony level are estimates.
          </div>
        </Interactive.Div>
      ) : null}
    </AbsoluteFill>
  );
};
