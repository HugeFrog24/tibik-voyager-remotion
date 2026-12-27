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
  Mesh,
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
import { terrainSurfaceHeight } from "../../src/neighborhood/neighborhoodData";

/** Inspect actual rendered leg vertices, including the scene's world scale. */
const ClearanceProof = ({
  data,
  kind,
}: {
  data: NeighborhoodData;
  kind: "gym" | "drum";
}) => {
  const { scene, camera } = useThree(),
    frame = useCurrentFrame();
  useLayoutEffect(() => {
    scene.updateMatrixWorld(true);
    let minimumMetres = Infinity,
      minimumPixels = Infinity,
      soles = 0;
    scene.traverseVisible((object) => {
      if (
        !(object instanceof Mesh) ||
        object.name !== "Elastic legs with planted soles"
      )
        return;
      const position = object.geometry.getAttribute("position");
      let minimumY = Infinity;
      for (let i = 0; i < position.count; i++)
        minimumY = Math.min(minimumY, position.getY(i));
      for (let i = 0; i < position.count; i++) {
        if (Math.abs(position.getY(i) - minimumY) > 1e-6) continue;
        const p = new Vector3()
          .fromBufferAttribute(position, i)
          .applyMatrix4(object.matrixWorld);
        const ground =
          kind === "gym" ? 0 : terrainSurfaceHeight(data, p.x, p.z) + 0.003;
        const floor = new Vector3(p.x, ground, p.z);
        minimumMetres = Math.min(minimumMetres, p.y - ground);
        minimumPixels = Math.min(
          minimumPixels,
          (p.clone().project(camera).y - floor.project(camera).y) * 320,
        );
        soles++;
      }
    });
    if (!soles) throw Error("Missing actual elastic soles in mobile proof");
    console.log(
      "CLAWD_MOBILE_CLEARANCE:" +
        JSON.stringify({ kind, frame, minimumMetres, minimumPixels, soles }),
    );
  }, [scene, camera, data, kind, frame]);
  return null;
};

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
      {!getInputProps().control ? (
        <ClearanceProof data={data} kind={kind} />
      ) : null}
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
