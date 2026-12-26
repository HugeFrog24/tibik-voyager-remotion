import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PerspectiveCamera, PCFShadowMap } from "three";
import { useSchoolData } from "./useSchoolData";
import { SchoolStoryTime } from "./SchoolStoryTime";
import { ClassroomInterior } from "./ClassroomInterior";
import { ClassroomLanding } from "./ClassroomLanding";
import { classroomDoorCamera } from "./classroomLandingLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import { SchoolFilmSky } from "./AtmosphericSky";
import { SceneReflections } from "./SceneReflections";
import { SOCIAL_SAFE_FRAME } from "../socialSafeFrame";

const Camera = ({
  data,
  inspection,
}: {
  data: NeighborhoodData;
  inspection: boolean;
}) => {
  const { camera } = useThree(),
    frame = useCurrentFrame(),
    { fps, width, height } = useVideoConfig();
  useLayoutEffect(() => {
    const view = classroomDoorCamera(data, frame / fps, inspection);
    camera.position.copy(view.eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(view.target);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = view.fov;
      if (!inspection)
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
  }, [camera, data, inspection, frame, fps, width, height]);
  return null;
};
const DoorInner = ({
  inspection = false,
  showAttribution = true,
}: {
  inspection?: boolean;
  showAttribution?: boolean;
}) => {
  const data = useSchoolData(
      "Loading registered classroom stair landing",
      "Classroom landing",
    ),
    { width, height } = useVideoConfig();
  return (
    <SchoolStoryTime shot="door">
      <AbsoluteFill style={{ backgroundColor: "#deded3" }}>
        {data ? (
          <ThreeCanvas
            width={width}
            height={height}
            camera={{ near: 0.025, far: 100, fov: 52 }}
            shadows={{ type: PCFShadowMap }}
          >
            <SchoolFilmSky data={data} />
            <Camera data={data} inspection={inspection} />
            <ambientLight intensity={0.85} />
            <hemisphereLight args={["#eef0e5", "#8a8577", 0.65]} />
            <directionalLight
              position={[16, 24, 7]}
              intensity={1.1}
              color="#fff3d4"
            />
            <ClassroomInterior data={data} lightsOn />
            <ClassroomLanding data={data} />
            <SceneReflections />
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
export const SchoolClassroomDoorShot = Interactive.create({
  Component: DoorInner,
  layout: "absolute-fill",
  schema: {
    inspection: {
      type: "boolean",
      default: false,
      hiddenFromList: false,
      description: "Wide, fixed inspection of the same registered landing",
    },
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Show source credits in the standalone inspection",
    },
  },
});
