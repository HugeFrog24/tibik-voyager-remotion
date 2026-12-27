import { useSchoolData } from "./useSchoolData";
import { RenderGeometryAudit } from "./RenderGeometryAudit";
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
import type { NeighborhoodData } from "./neighborhoodData";
import { gymCameras, gymRegistration, gymWorldPoint } from "./schoolGymLayout";
import { SchoolGymInterior } from "./SchoolGymInterior";
import { SceneReflections } from "./SceneReflections";
import { Clawd } from "../characters/Clawd";
import { schoolGymClawdPose } from "./schoolGymShotLayout";
import { schoolGymShotCamera } from "./schoolGymShotLayout";
import { SOCIAL_SAFE_FRAME } from "../socialSafeFrame";
import { useSchoolStoryTime } from "./SchoolStoryTime";
import { solarLighting } from "./solarLighting";
import { SchoolFilmSky } from "./AtmosphericSky";

type GymSceneProps = {
  view: "north" | "south" | "wall" | "map";
  lightsOn: boolean;
  showLegend: boolean;
  movieShot?: boolean;
};

const GymCamera = ({
  data,
  view,
  movieShot,
}: {
  data: NeighborhoodData;
  view: GymSceneProps["view"];
  movieShot: boolean;
}) => {
  const { camera } = useThree();
  const frame = useCurrentFrame(),
    { fps, width, height } = useVideoConfig();
  useLayoutEffect(() => {
    const r = gymRegistration(data),
      c = movieShot ? schoolGymShotCamera(r, frame / fps) : gymCameras(r, view);
    camera.position.copy(gymWorldPoint(r, c.eye));
    camera.up.set(0, 1, 0);
    camera.lookAt(gymWorldPoint(r, c.target));
    if (camera instanceof PerspectiveCamera) {
      camera.fov = c.fov;
      if (movieShot)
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
  }, [camera, data, view, movieShot, frame, fps, width, height]);
  return null;
};

const GymClawd = ({ room }: { room: ReturnType<typeof gymRegistration> }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    pose = schoolGymClawdPose(room, frame / fps);
  const eastYaw = Math.atan2(room.east.z, room.east.x);
  return (
    <group
      name="Clawd hopping on the clear Turnhalle court"
      position={gymWorldPoint(room, pose.position)}
      rotation={[0, -eastYaw + pose.yaw, 0]}
    >
      <Clawd
        timeSeconds={frame / fps}
        scale={pose.scale}
        bounce={pose.bounce}
      />
    </group>
  );
};

export const SchoolGymScene = ({
  view,
  lightsOn,
  showLegend,
  movieShot = false,
}: GymSceneProps) => {
  const { width, height } = useVideoConfig();
  const data = useSchoolData(
    "Loading registered Turnhalle shell",
    "Turnhalle data",
  );
  const room = useMemo(() => (data ? gymRegistration(data) : null), [data]);
  const story = useSchoolStoryTime(),
    sunTarget = useMemo(() => new Object3D(), []);
  const sun =
    movieShot && story && data
      ? solarLighting(
          story.instant,
          data.center.lat,
          data.center.lon,
          data.gridNorthConvergenceDegrees,
        )
      : null;
  const focus = room
    ? gymWorldPoint(room, [room.width / 2, 2, room.length / 2])
    : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#e7e6df" }}>
      {data && room && focus ? (
        <ThreeCanvas
          width={width}
          height={height}
          camera={{
            near: 0.035,
            far: 250,
            fov: view === "map" ? 43 : view === "wall" ? 72 : 70,
          }}
          shadows={{ type: PCFShadowMap }}
        >
          <color
            attach="background"
            args={[view === "map" ? "#e7e6df" : "#d5e0dd"]}
          />
          {view !== "map" ? <SchoolFilmSky data={data} /> : null}
          <GymCamera data={data} view={view} movieShot={movieShot} />
          <ambientLight
            intensity={view === "map" ? 1.0 : 0.35}
            color="#f0f0dc"
          />
          <hemisphereLight
            args={["#e4f0f2", "#8a8067", sun?.hemisphereIntensity ?? 0.5]}
          />
          {sun ? <primitive object={sunTarget} position={focus} /> : null}
          <directionalLight
            position={
              sun
                ? [
                    focus.x + sun.direction[0] * 20,
                    focus.y + sun.direction[1] * 20,
                    focus.z + sun.direction[2] * 20,
                  ]
                : [focus.x + 18, focus.y + 20, focus.z - 8]
            }
            {...(sun
              ? { target: sunTarget }
              : { "target-position": [focus.x, focus.y, focus.z] })}
            intensity={sun?.directIntensity ?? 1.1}
            color="#ffefcf"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-15}
            shadow-camera-right={15}
            shadow-camera-top={15}
            shadow-camera-bottom={-15}
            shadow-camera-near={0.5}
            shadow-camera-far={75}
            shadow-bias={-0.00005}
            shadow-normalBias={0.013}
          />
          <SchoolGymInterior
            data={data}
            standalone
            cutaway={view === "map"}
            lightsOn={lightsOn}
          />
          {movieShot ? <GymClawd room={room} /> : null}
          <SceneReflections
            probePosition={
              movieShot
                ? gymWorldPoint(room, schoolGymShotCamera(room, 0).eye)
                : undefined
            }
          />
          <RenderGeometryAudit />
        </ThreeCanvas>
      ) : null}
      {showLegend ? (
        <Interactive.Div
          name="Turnhalle map legend"
          style={{
            position: "absolute",
            left: 45,
            top: 34,
            fontFamily: "Arial, sans-serif",
            color: "#283a38",
            backgroundColor: "#f6f4eceb",
            padding: "20px 26px",
            borderRadius: 3,
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 600 }}>
            Turnhalle · March 2016
          </div>
          <div style={{ fontSize: 19, marginTop: 8 }}>
            West: corridor and climbing wall · East: high windows
          </div>
          <div style={{ fontSize: 17, marginTop: 8 }}>
            Permanent fixtures · dimensions interpreted from footage and the
            surveyed shell
          </div>
        </Interactive.Div>
      ) : null}
    </AbsoluteFill>
  );
};
