import { useSchoolData } from "./useSchoolData";
import { RenderGeometryAudit } from "./RenderGeometryAudit";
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
import { PCFShadowMap, PerspectiveCamera, Object3D } from "three";
import { aquariumShotCamera } from "./aquariumLayout";
import {
  schoolAulaShotCamera,
  schoolAulaBalconyCamera,
} from "./schoolAulaShotLayout";
import { AquariumFocus } from "./AquariumFocus";
import { SOCIAL_SAFE_FRAME } from "../socialSafeFrame";
import { useSchoolStoryTime } from "./SchoolStoryTime";
import { solarLighting } from "./solarLighting";
import type { NeighborhoodData } from "./neighborhoodData";
import { AulaDiningFrog } from "./AulaDiningFrog";
import { AulaInterior } from "./AulaInterior";
import { aulaRegistration, aulaWorldPoint, type AulaView } from "./aulaLayout";
import { SchoolFacadePanel } from "./SchoolCourtyardFacades";
import { SceneReflections } from "./SceneReflections";
import { SchoolNorthHallway } from "./SchoolNorthHallway";
import { SchoolWestHallway } from "./SchoolWestHallway";
import { westHallLayout, WEST_HALL } from "./westHallLayout";
import { courtyardPanels } from "./schoolCourtyardLayout";
import { SchoolFoliageProvider } from "./SchoolFoliage";
import { SchoolFilmSky } from "./AtmosphericSky";
import { serviceWalkDoorOpen } from "./aulaConnectionLayout";

const AulaCamera = ({
  data,
  view,
  aquariumShot,
  aulaShot,
}: {
  data: NeighborhoodData;
  view: AulaView;
  aquariumShot: boolean;
  aulaShot: boolean | "balcony";
}) => {
  const { camera } = useThree();
  const frame = useCurrentFrame(),
    { fps, width, height } = useVideoConfig();
  useLayoutEffect(() => {
    const r = aulaRegistration(data),
      c = aquariumShot
        ? aquariumShotCamera(data, frame / fps)
        : aulaShot === "balcony"
          ? schoolAulaBalconyCamera(r, frame / fps)
          : aulaShot
            ? schoolAulaShotCamera(r, frame / fps)
            : aulaCameras(r, view, frame / fps);
    camera.position.copy(aulaWorldPoint(r, c.eye));
    camera.up.set(0, 1, 0);
    camera.lookAt(aulaWorldPoint(r, c.target));
    if (aquariumShot) {
      const handheld = aquariumShotCamera(data, frame / fps);
      camera.rotateY(handheld.yaw);
      camera.rotateX(handheld.pitch);
      camera.rotateZ(handheld.roll);
    }
    if (camera instanceof PerspectiveCamera) {
      camera.fov = c.fov;
      if (aquariumShot || aulaShot)
        camera.setViewOffset(
          width,
          height,
          (0.5 - SOCIAL_SAFE_FRAME.centerX) * width,
          (0.5 - SOCIAL_SAFE_FRAME.centerY) * height,
          width,
          height,
        );
      else if (camera.view?.enabled) camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    if (aulaShot) camera.layers.enable(1);
    else camera.layers.disable(1);
  }, [camera, data, view, frame, fps, aquariumShot, aulaShot, width, height]);
  return null;
};

export const AulaScene = ({
  view,
  lightsOn,
  showLegend,
  serviceDoorOpen = 1,
  aquariumShot = false,
  aulaShot = false,
  depthOfField = true,
}: {
  view: AulaView;
  lightsOn: boolean;
  showLegend: boolean;
  serviceDoorOpen?: number;
  aquariumShot?: boolean;
  aulaShot?: boolean | "balcony";
  depthOfField?: boolean;
}) => {
  const { width, height } = useVideoConfig();
  const data = useSchoolData("Loading the registered west Aula", "Aula data");
  const r = useMemo(() => (data ? aulaRegistration(data) : null), [data]);
  const story = useSchoolStoryTime(),
    sunTarget = useMemo(() => new Object3D(), []);
  const sun =
    (aquariumShot || aulaShot) && story && data
      ? solarLighting(
          story.instant,
          data.center.lat,
          data.center.lon,
          data.gridNorthConvergenceDegrees,
        )
      : null;
  const focus = r ? aulaWorldPoint(r, [r.width + 1.4, 1.3, 8.7]) : null;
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
          <SchoolFoliageProvider
            data={data}
            timeOffset={story?.animationOffset ?? 0}
          >
            <color
              attach="background"
              args={[view === "map" ? "#e8e5db" : "#dce5e4"]}
            />
            {!plan ? (
              <SchoolFilmSky data={data} instant={story?.instant} />
            ) : null}
            <AulaCamera
              data={data}
              view={view}
              aquariumShot={aquariumShot}
              aulaShot={aulaShot}
            />
            <ambientLight
              intensity={plan ? (kitchen ? 0.8 : 1.2) : kitchen ? 0.35 : 0.48}
              color={kitchen ? "#f0f8ff" : "#fff8e7"}
            />
            <hemisphereLight
              args={[
                "#e4f0f3",
                kitchen ? "#a3b2b4" : "#9d8760",
                aulaShot
                  ? (sun?.hemisphereIntensity ?? 0.65)
                  : kitchen
                    ? 0.35
                    : 0.65,
              ]}
            />
            {sun && focus ? (
              <primitive object={sunTarget} position={focus} />
            ) : null}
            <directionalLight
              position={
                sun && focus
                  ? focus.clone().addScaledVector(
                      {
                        x: sun.direction[0],
                        y: sun.direction[1],
                        z: sun.direction[2],
                      },
                      15,
                    )
                  : aulaWorldPoint(r, [-9, 15, 7])
              }
              {...(sun ? { target: sunTarget } : {})}
              intensity={sun?.directIntensity ?? 2.2}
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
              time={story?.instant}
              stageBeams={Boolean(aulaShot)}
              stageBeamTimeOffset={aulaShot === "balcony" ? 8 : 0}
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
            {aulaShot ? <AulaDiningFrog room={r} /> : null}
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
            <SceneReflections
              probePosition={
                aquariumShot
                  ? aulaWorldPoint(r, [
                      westHallLayout(data).west + 1.1,
                      1.35,
                      WEST_HALL.aquariumZ,
                    ])
                  : aulaShot === "balcony"
                    ? aulaWorldPoint(r, schoolAulaBalconyCamera(r, 0).eye)
                    : aulaShot
                      ? aulaWorldPoint(r, [r.width / 2, 1.5, 7.25])
                      : undefined
              }
            />
            {aquariumShot && depthOfField ? (
              <AquariumFocus data={data} />
            ) : null}
            <RenderGeometryAudit />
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
