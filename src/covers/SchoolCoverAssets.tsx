import { ThreeCanvas } from "@remotion/three";
import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Box3, Vector3, type Group, PerspectiveCamera } from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { PlushFrogRig } from "../frog/PlushFrogRig";
import { HalleNeighborhoodScene } from "../neighborhood/HalleNeighborhoodScene";
import { AulaInterior } from "../neighborhood/AulaInterior";
import {
  aulaRegistration,
  aulaWorldPoint,
  type AulaRegistration,
} from "../neighborhood/aulaLayout";
import { aulaStagePerformerRoot } from "../neighborhood/aulaStagePerformerLayout";
import { useSchoolData } from "../neighborhood/useSchoolData";

const CoverCamera = () => {
  const { camera } = useThree();
  const frog = useRef<Group>(null);
  useLayoutEffect(() => {
    if (!frog.current || !(camera instanceof PerspectiveCamera)) return;
    frog.current.updateWorldMatrix(true, true);
    const box = new Box3().setFromObject(frog.current);
    const center = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    const distance =
      Math.max(size.y / (2 * tangent), size.x / (2 * tangent * camera.aspect)) *
      1.14;
    camera.position
      .copy(center)
      .add(new Vector3(0.12, 0.025, 1).normalize().multiplyScalar(distance));
    camera.lookAt(center);
    camera.updateMatrixWorld();
  }, [camera]);
  return (
    <group ref={frog}>
      <PlushFrogRig pose="wave" timeSeconds={1.8} showRibbon settling={false} />
    </group>
  );
};

/** Fixed pose/time and the existing rig: no generated replacement character. */
export const SchoolCoverFrogAsset = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <ThreeCanvas
        width={width}
        height={height}
        gl={{ alpha: true, antialias: true }}
        camera={{ fov: 36, near: 0.1, far: 100 }}
      >
        <CoverCamera />
        <ambientLight color="#fff8ed" intensity={1.8} />
        <directionalLight
          color="#fff1dc"
          intensity={3.1}
          position={[-4, 6, 9]}
        />
        <directionalLight
          color="#b9defa"
          intensity={1.25}
          position={[5, 3, -4]}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** A deliberately framed facade plate, independent of the movie camera. */
export const SchoolCoverFacadeAsset = ({
  fieldOfView = 44,
  azimuth = 177,
}: {
  fieldOfView?: number;
  azimuth?: number;
}) => (
  <HalleNeighborhoodScene
    azimuth={azimuth}
    altitude={10.8}
    distance={18}
    fieldOfView={fieldOfView}
    focusX={9.03}
    focusZ={-27}
    targetHeight={10.6}
    orbit={false}
    showTrees={false}
    showLabels={false}
    showAttribution={false}
  />
);

const CoverStageCamera = ({
  room,
  poseSeconds,
}: {
  room: AulaRegistration;
  poseSeconds: number;
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const actor = aulaStagePerformerRoot(room, poseSeconds);
    camera.position.copy(
      aulaWorldPoint(room, [actor.x + 0.85, 1.05, actor.z - 1.85]),
    );
    camera.lookAt(aulaWorldPoint(room, [actor.x, 1.95, actor.z]));
    camera.rotateZ(-0.24);
    camera.layers.enable(1);
    camera.updateMatrixWorld();
  }, [camera, room, poseSeconds]);
  return null;
};

/** Same stage, performer rig, microphone and ray-tested beams as the movie. */
export const SchoolCoverStageAsset = ({
  poseSeconds = 2.2,
}: {
  poseSeconds?: number;
}) => {
  const { width, height } = useVideoConfig();
  const data = useSchoolData(
    "Loading school cover stage",
    "School cover stage",
  );
  const room = data ? aulaRegistration(data) : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#112d42" }}>
      {data && room ? (
        <ThreeCanvas
          width={width}
          height={height}
          camera={{ fov: 40.5, near: 0.025, far: 100 }}
          shadows
        >
          <color attach="background" args={["#112d42"]} />
          <CoverStageCamera room={room} poseSeconds={poseSeconds} />
          <ambientLight color="#fff8e7" intensity={0.48} />
          <hemisphereLight args={["#e4f0f3", "#9d8760", 0.65]} />
          <directionalLight
            position={aulaWorldPoint(room, [room.width / 2, 9, 6])}
            intensity={2.2}
            color="#fff4df"
          />
          <AulaInterior
            data={data}
            lightsOn
            stageBeams
            stageBeamTimeOffset={poseSeconds}
            time={new Date("2022-07-15T13:00:00+02:00")}
          />
        </ThreeCanvas>
      ) : null}
    </AbsoluteFill>
  );
};
