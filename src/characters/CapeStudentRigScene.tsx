import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CapeStudent } from "./CapeStudent";

const View = ({
  seated,
  wave,
  cameraYaw,
}: {
  seated: boolean;
  wave: boolean;
  cameraYaw: number;
}) => {
  const { camera } = useThree(),
    frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  useLayoutEffect(() => {
    camera.position.set(
      2.9 * Math.sin(cameraYaw),
      1.18,
      2.9 * Math.cos(cameraYaw),
    );
    camera.lookAt(0, 0.66, 0);
    camera.updateMatrixWorld();
  }, [camera, cameraYaw]);
  return (
    <>
      <color attach="background" args={["#dbe5e8"]} />
      <hemisphereLight args={["#eff7fc", "#867157", 1.5]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.2} />
      <CapeStudent seated={seated} wave={wave} timeSeconds={frame / fps} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#c6d0d0" />
      </mesh>
      {seated ? (
        <mesh position={[0, 0.427, 0]}>
          <boxGeometry args={[0.405, 0.05, 0.38]} />
          <meshStandardMaterial color="#b98f5b" />
        </mesh>
      ) : null}
    </>
  );
};
const Inner = ({
  seated = false,
  wave = false,
  cameraYaw = 0.12,
}: {
  seated?: boolean;
  wave?: boolean;
  cameraYaw?: number;
}) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ near: 0.01, far: 30, fov: 36 }}
      >
        <View seated={seated} wave={wave} cameraYaw={cameraYaw} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export const CapeStudentRigScene = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    seated: {
      type: "boolean",
      default: false,
      description: "Seated skeleton and lap/cape cloth pose",
      hiddenFromList: false,
    },
    wave: {
      type: "boolean",
      default: false,
      description: "Demonstrate the arm and elbow rig",
      hiddenFromList: false,
    },
    cameraYaw: {
      type: "number",
      default: 0.12,
      min: -3.1416,
      max: 3.1416,
      step: 0.01,
      description: "View the braided character rig from any side",
      hiddenFromList: false,
    },
  },
});
