import { type FC, useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { PlushFrogRig, type FrogPose } from "./PlushFrogRig";

export type FrogRigSceneProps = {
  outputWidth: number;
  outputHeight: number;
  outputFps: number;
  pose: FrogPose;
  showRibbon: boolean;
  cameraYaw?: number;
};

const Camera = ({ cameraYaw = 0 }: { cameraYaw?: number }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { camera } = useThree();
  useLayoutEffect(() => {
    const seconds = frame / fps;
    const aspect = width / height;
    const portraitFit = Math.max(1, 0.67 / aspect);
    const angle = cameraYaw - 0.07 + 0.13 * Math.min(1, seconds / 8);
    const distance = 10.9 * portraitFit;
    camera.position.set(distance * Math.sin(angle), 0.36, distance * Math.cos(angle));
    camera.lookAt(0, 0.42, 0);
  }, [camera, cameraYaw, frame, fps, width, height]);
  return null;
};

export const FrogRigScene: FC<FrogRigSceneProps> = ({ pose, showRibbon, cameraYaw }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const seconds = frame / fps;
  const shadowSize = Math.min(4096, 2 ** Math.ceil(Math.log2(Math.max(width, height))));
  return (
    <AbsoluteFill style={{ backgroundColor: "#d8d1c5" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 36, near: 0.1, far: 100 }}
        shadows
        style={{ width: "100%", height: "100%" }}
      >
        <color attach="background" args={["#d8d1c5"]} />
        <Camera cameraYaw={cameraYaw} />
        <ambientLight color="#fff8ec" intensity={1.65} />
        <directionalLight
          castShadow
          color="#fff0db"
          intensity={2.2}
          position={[-4, 8, 8]}
          shadow-mapSize={[shadowSize, shadowSize]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0003}
          shadow-radius={4}
        />
        <directionalLight color="#d6e8c8" intensity={0.8} position={[5, 4, -4]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.38, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <shadowMaterial color="#59604c" transparent opacity={0.26} />
        </mesh>
        <PlushFrogRig pose={pose} timeSeconds={seconds} showRibbon={showRibbon} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
