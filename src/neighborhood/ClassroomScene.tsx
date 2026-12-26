import { useSchoolData } from "./useSchoolData";
import { SchoolFilmSky } from "./AtmosphericSky";
import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { movieTimeAtFrame, type MovieClockConfig } from "./movieClock";
import { PCFShadowMap } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  classroomCameras,
  classroomRegistration,
  classroomWorldPoint,
  type ClassroomView,
} from "./classroomLayout";
import { ClassroomInterior } from "./ClassroomInterior";
import { SceneReflections } from "./SceneReflections";

type Props = {
  view: ClassroomView;
  lightsOn: boolean;
  showLegend: boolean;
  movieClock?: MovieClockConfig;
};
const Camera = ({
  data,
  view,
}: {
  data: NeighborhoodData;
  view: ClassroomView;
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const r = classroomRegistration(data),
      c = classroomCameras(r, view);
    camera.up.copy(
      view === "map" ? r.south.clone().negate() : r.east.clone().set(0, 1, 0),
    );
    camera.position.copy(classroomWorldPoint(r, c.eye));
    camera.lookAt(classroomWorldPoint(r, c.target));
    camera.updateMatrixWorld();
  }, [camera, data, view]);
  return null;
};
export const ClassroomScene = ({
  view,
  lightsOn,
  showLegend,
  movieClock,
}: Props) => {
  const { width, height, fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const time = movieClock
    ? movieTimeAtFrame(movieClock, frame, fps)
    : undefined;
  const data = useSchoolData(
    "Loading registered rooftop classroom",
    "Classroom shell",
  );
  const room = useMemo(
    () => (data ? classroomRegistration(data) : null),
    [data],
  );
  const focus = room
    ? classroomWorldPoint(room, [room.width / 2, 1.8, room.depth / 2])
    : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#e6e5dc" }}>
      {data && room && focus ? (
        <ThreeCanvas
          width={width}
          height={height}
          camera={{
            near: 0.025,
            far: 150,
            fov: classroomCameras(room, view).fov,
          }}
          shadows={{ type: PCFShadowMap }}
        >
          <color
            attach="background"
            args={[view === "map" ? "#e6e5dc" : "#c4d2d2"]}
          />
          {view !== "map" ? <SchoolFilmSky data={data} instant={time} /> : null}
          <Camera data={data} view={view} />
          <ambientLight
            intensity={view === "map" ? 0.9 : 0.55}
            color="#f0efdd"
          />
          <hemisphereLight args={["#e1eff0", "#847456", 0.65]} />
          <directionalLight
            position={[focus.x + 5, focus.y + 8, focus.z + 12]}
            target-position={[focus.x, focus.y, focus.z]}
            intensity={1.35}
            color="#fff3d4"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-9}
            shadow-camera-right={9}
            shadow-camera-top={9}
            shadow-camera-bottom={-9}
            shadow-camera-near={0.5}
            shadow-camera-far={45}
            shadow-bias={-0.00005}
            shadow-normalBias={0.005}
          />
          <ClassroomInterior
            teaching
            time={time}
            data={data}
            standalone
            cutaway={view === "map"}
            lightsOn={lightsOn}
          />
          <SceneReflections />
        </ThreeCanvas>
      ) : null}
      {showLegend ? (
        <Interactive.Div
          name="Classroom reconstruction legend"
          style={{
            position: "absolute",
            left: 16,
            top: 16,
            maxWidth: 310,
            padding: "12px 16px",
            backgroundColor: "#f8f6eee8",
            color: "#283a38",
            fontFamily: "Arial, sans-serif",
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 600 }}>
            Classroom · 4. OG / rooftop
          </div>
          <div style={{ fontSize: 14, marginTop: 8 }}>
            North ↑ · West: chalkboard · South: windows
          </div>
          <div style={{ fontSize: 13, marginTop: 8 }}>
            Shared building geometry · user-corrected 2016 layout
          </div>
        </Interactive.Div>
      ) : null}
    </AbsoluteFill>
  );
};
