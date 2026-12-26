import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PerspectiveCamera, PCFShadowMap, Object3D } from "three";
import { PlushFrogArms } from "../frog/PlushFrogRig";
import { SOCIAL_SAFE_FRAME } from "../socialSafeFrame";
import { useSchoolData } from "./useSchoolData";
import { SchoolStoryTime, useSchoolClockTime } from "./SchoolStoryTime";
import { SchoolScheduledBells } from "./SchoolScheduledBells";
import { schoolFilmShot } from "./schoolFilmSchedule";
import { ClassroomInterior } from "./ClassroomInterior";
import { CLASSROOM_POV, classroomPovLayout } from "./classroomPovLayout";
import { classroomWorldPoint } from "./classroomLayout";
import { horizontalBasisRotation } from "./sceneGeometry";
import { SceneReflections } from "./SceneReflections";
import { solarLighting } from "./solarLighting";
import { SchoolFilmSky } from "./AtmosphericSky";
import type { NeighborhoodData } from "./neighborhoodData";

const View = ({
  data,
  showArms,
}: {
  data: NeighborhoodData;
  showArms: boolean;
}) => {
  const frame = useCurrentFrame(),
    { fps, width, height } = useVideoConfig(),
    { camera } = useThree(),
    time = useSchoolClockTime();
  const p = classroomPovLayout(data, frame / fps),
    r = p.room;
  const sun = solarLighting(
    time,
    data.center.lat,
    data.center.lon,
    data.gridNorthConvergenceDegrees,
  );
  const focus = classroomWorldPoint(r, [r.width / 2, 1.5, r.depth / 2]);
  // Mount the light's target so Three updates its world matrix before shadows.
  const sunTarget = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    camera.position.copy(p.eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(p.target);
    camera.rotateZ(p.roll);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = p.fov;
      camera.setViewOffset(
        width,
        height,
        (0.5 - SOCIAL_SAFE_FRAME.centerX) * width,
        (0.5 - SOCIAL_SAFE_FRAME.centerY) * height,
        width,
        height,
      );
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }, [camera, p.eye, p.target, p.roll, p.fov, width, height]);
  return (
    <>
      <SchoolFilmSky data={data} instant={time} />
      <ambientLight intensity={0.55} color="#f0efdd" />
      <hemisphereLight args={["#e1eff0", "#847456", 0.65]} />
      <primitive object={sunTarget} position={focus} />
      <directionalLight
        position={[
          focus.x + sun.direction[0] * 15,
          focus.y + sun.direction[1] * 15,
          focus.z + sun.direction[2] * 15,
        ]}
        target={sunTarget}
        intensity={sun.directIntensity * 0.65}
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
      <ClassroomInterior data={data} standalone lightsOn teaching time={time} />
      {showArms ? (
        <group
          position={r.origin}
          quaternion={horizontalBasisRotation(r.east, r.south)}
        >
          <group
            position={[p.desk.x, 0, p.desk.z]}
            rotation={[0, p.desk.yaw, 0]}
          >
            <group
              position={p.body}
              rotation={[0, p.rigYaw, 0]}
              scale={CLASSROOM_POV.scale}
            >
              <PlushFrogArms arms={p.arms} handRotations={p.handRotations} />
            </group>
          </group>
        </group>
      ) : null}
      <SceneReflections probePosition={p.reflectionProbe} />
    </>
  );
};
const Inner = ({
  showArms = true,
  playBell = true,
  showAttribution = true,
}: {
  showArms?: boolean;
  playBell?: boolean;
  showAttribution?: boolean;
}) => {
  const data = useSchoolData("Loading seated classroom POV", "Classroom POV"),
    { width, height } = useVideoConfig();
  return (
    <SchoolStoryTime shot="classroom">
      <AbsoluteFill style={{ backgroundColor: "#e6e5dc" }}>
        {playBell ? (
          <SchoolScheduledBells
            offsetSeconds={schoolFilmShot("classroom").at}
          />
        ) : null}
        {data ? (
          <ThreeCanvas
            width={width}
            height={height}
            camera={{ near: 0.025, far: 150, fov: 90 }}
            shadows={{ type: PCFShadowMap }}
          >
            <View data={data} showArms={showArms} />
          </ThreeCanvas>
        ) : null}
        {showAttribution ? (
          <div
            style={{
              position: "absolute",
              left: 24,
              bottom: 22,
              fontFamily: "Arial, sans-serif",
              fontSize: 12,
              color: "#35434a",
              background: "rgba(245,245,236,.85)",
              padding: "5px 8px",
            }}
          >
            © GeoBasis-DE / LVermGeo ST · dl-de/by-2-0 · © OpenStreetMap
            contributors · ODbL
          </div>
        ) : null}
      </AbsoluteFill>
    </SchoolStoryTime>
  );
};
export const SchoolClassroomPOVShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    showArms: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Tibik's shared plush arms, without head or torso",
    },
    playBell: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Scheduled 07:30 bell for standalone playback",
    },
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
  },
});
