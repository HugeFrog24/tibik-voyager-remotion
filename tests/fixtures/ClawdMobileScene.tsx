import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  Composition,
  continueRender,
  delayRender,
  cancelRender,
  getInputProps,
  registerRoot,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  MeshBasicMaterial,
  NoToneMapping,
  PerspectiveCamera,
  Vector3,
} from "three";
import { Clawd } from "../../src/characters/Clawd";
import { gymRegistration } from "../../src/neighborhood/schoolGymLayout";
import {
  schoolGymClawdPose,
  schoolGymShotCamera,
} from "../../src/neighborhood/schoolGymShotLayout";
import { schoolDrumLayout } from "../../src/neighborhood/schoolDrumLayout";
import { SOCIAL_SAFE_FRAME } from "../../src/socialSafeFrame";
import type { NeighborhoodData } from "../../src/neighborhood/neighborhoodData";

const ProofCamera = ({
  eye,
  target,
  fov,
}: {
  eye: number[];
  target: number[];
  fov: number;
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.fromArray(eye);
    camera.lookAt(new Vector3(...target));
    if (camera instanceof PerspectiveCamera) {
      camera.fov = fov;
      camera.setViewOffset(
        360,
        640,
        (0.5 - SOCIAL_SAFE_FRAME.centerX) * 360,
        (0.5 - SOCIAL_SAFE_FRAME.centerY) * 640,
        360,
        640,
      );
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }, [camera, eye, target, fov]);
  return null;
};

const Fixture = ({ kind }: { kind: "gym" | "drum" }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    t = frame / fps;
  const [data, setData] = useState<NeighborhoodData | null>(null);
  const [handle] = useState(() =>
    delayRender("Mobile silhouette source geometry"),
  );
  const material = useMemo(
    () => new MeshBasicMaterial({ color: "#ff00ff", toneMapped: false }),
    [],
  );
  useEffect(() => {
    fetch(staticFile("neighborhood/halle-oebisfelder/scene.json"))
      .then((r) => {
        if (!r.ok) throw Error(`Source load ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setData(d);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle]);
  useEffect(() => () => material.dispose(), [material]);
  if (!data) return null;
  const room = gymRegistration(data),
    gym = schoolGymClawdPose(room, t),
    drum = schoolDrumLayout(data, t);
  const c =
    kind === "gym"
      ? schoolGymShotCamera(room, t)
      : {
          eye: drum.eye.toArray(),
          target: drum.target.toArray(),
          fov: drum.fov,
        };
  return (
    <ThreeCanvas
      width={360}
      height={640}
      camera={{ near: 0.025, far: 1000 }}
      gl={{ antialias: true, toneMapping: NoToneMapping }}
      onCreated={({ scene }) => {
        scene.overrideMaterial = material;
      }}
    >
      <color attach="background" args={["#000000"]} />
      <ProofCamera {...c} />
      <group
        position={kind === "gym" ? gym.position : drum.clawdPosition}
        rotation={[0, kind === "gym" ? gym.yaw : drum.clawdYaw, 0]}
      >
        <Clawd
          timeSeconds={t}
          scale={kind === "gym" ? gym.scale : 1.35}
          bounce={
            getInputProps().control
              ? undefined
              : kind === "gym"
                ? gym.bounce
                : drum.clawdBounce
          }
        />
      </group>
    </ThreeCanvas>
  );
};
const Gym = () => <Fixture kind="gym" />;
const Drum = () => <Fixture kind="drum" />;
const Root = () => (
  <>
    <Composition
      id="ClawdGymMobile"
      component={Gym}
      durationInFrames={180}
      fps={30}
      width={360}
      height={640}
    />
    <Composition
      id="ClawdDrumMobile"
      component={Drum}
      durationInFrames={120}
      fps={30}
      width={360}
      height={640}
    />
  </>
);
registerRoot(Root);
