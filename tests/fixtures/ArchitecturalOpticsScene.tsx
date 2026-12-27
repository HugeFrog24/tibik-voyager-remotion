import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import {
  LinearSRGBColorSpace,
  NoToneMapping,
  DoubleSide,
  PCFShadowMap,
} from "three";
import { SceneReflections } from "../../src/neighborhood/SceneReflections";
import { ARCHITECTURAL_OPTICAL_LAYERS } from "../../src/neighborhood/ArchitecturalLightTransport";
const Fixture = () => {
  const frame = useCurrentFrame();
  return (
    <ThreeCanvas
      width={640}
      height={480}
      orthographic
      camera={{ position: [0, 10, 0], up: [0, 0, -1], zoom: 60 }}
      gl={{
        antialias: false,
        outputColorSpace: LinearSRGBColorSpace,
        toneMapping: NoToneMapping,
      }}
      shadows={{ type: PCFShadowMap }}
    >
      <color attach="background" args={["#111111"]} />
      <directionalLight
        position={frame === 4 ? [3, 8, 2] : [0, 8, 2]}
        intensity={0.8}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-near={0.1}
        shadow-camera-far={20}
        shadow-normalBias={0}
        shadow-bias={0}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9, 7]} />
        <meshStandardMaterial color="white" roughness={1} />
      </mesh>
      {/* A receiver above the first pane must remain untinted. */}
      <mesh
        position={[-2.3, 3, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[0.25, 0.25]} />
        <meshStandardMaterial color="white" roughness={1} />
      </mesh>
      <group name="Architectural wall test">
        {(frame === 2 || frame === 3
          ? [
              [-2, 2],
              ...Array.from(
                { length: frame === 2 ? ARCHITECTURAL_OPTICAL_LAYERS + 1 : 9 },
                (_, j) => [0, 1.2 + j * 0.2],
              ),
            ]
          : [
              [-2, 2],
              [0, 2],
              [0, 3],
            ]
        ).map(([x, y], i) => (
          <mesh
            key={`${i}-${frame === 1 && i === 0 ? "box" : "sheet"}`}
            castShadow={frame === 1 && i === 0}
            position={[x, y, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            {i === 0 && frame === 1 ? (
              <boxGeometry args={[1.2, 1.2, 0.006]} />
            ) : (
              <planeGeometry args={[1.2, 1.2]} />
            )}
            <meshPhysicalMaterial
              color="#80c4ff"
              transmission={1}
              opacity={1}
              ior={1.52}
              thickness={0.006}
              attenuationColor="#d8ebe5"
              attenuationDistance={1.5}
              side={DoubleSide}
              colorWrite={false}
              depthWrite={false}
            />
          </mesh>
        ))}
        <mesh position={[2, 2, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <planeGeometry args={[1.2, 1.2]} />
          <meshStandardMaterial
            color="black"
            colorWrite={false}
            depthWrite={false}
          />
        </mesh>
      </group>
      <SceneReflections />
    </ThreeCanvas>
  );
};
const Root = () => (
  <Composition
    id="ArchitecturalOpticsFixture"
    component={Fixture}
    durationInFrames={6}
    fps={30}
    width={640}
    height={480}
  />
);
registerRoot(Root);
