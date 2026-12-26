import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Clawd } from "./Clawd";

const View = ({
  seated,
  cameraYaw,
}: {
  seated: boolean;
  cameraYaw: number;
}) => {
  const { camera } = useThree(),
    frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  const base = seated ? 0.45 : 0;
  useLayoutEffect(() => {
    camera.position.set(
      1.7 * Math.sin(cameraYaw),
      0.7 + base,
      1.7 * Math.cos(cameraYaw),
    );
    camera.lookAt(0, 0.32 + base, 0);
    camera.updateMatrixWorld();
  }, [camera, cameraYaw, base]);
  return (
    <>
      <color attach="background" args={["#eeeee8"]} />
      <ambientLight intensity={1.3} />
      <directionalLight position={[-2, 4, 3]} intensity={2} />
      <group position={[0, base, 0]}>
        <Clawd
          pose={seated ? "seated" : "standing"}
          timeSeconds={frame / fps}
        />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#deded5" />
      </mesh>
      {seated ? (
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.405, 0.1, 0.38]} />
          <meshStandardMaterial color="#c3a274" />
        </mesh>
      ) : null}
    </>
  );
};
const Inner = ({
  seated = false,
  cameraYaw = 0,
}: {
  seated?: boolean;
  cameraYaw?: number;
}) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ near: 0.01, far: 30, fov: 42 }}
      >
        <View seated={seated} cameraYaw={cameraYaw} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export const ClawdRigScene = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    seated: {
      type: "boolean",
      default: false,
      description: "Seated contact pose (metre-scale character)",
      hiddenFromList: false,
    },
    cameraYaw: {
      type: "number",
      default: 0,
      min: -3.1416,
      max: 3.1416,
      step: 0.01,
      description: "Orbit the reusable character",
      hiddenFromList: false,
    },
  },
});
