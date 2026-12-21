import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  simulate,
  type Impact,
  type PhysicsSettings,
  type Simulation,
} from "./physics";

export type MovieProps = PhysicsSettings & {
  title: string;
  subtitle: string;
  outputWidth: number;
  outputHeight: number;
  outputFps: number;
};

const CameraRig = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { camera } = useThree();
  useLayoutEffect(() => {
    const angle = -0.08 + (frame / fps) * 0.035;
    const zoom = 1.35 * Math.max(1, 16 / 9 / (width / height));
    camera.position.set(
      9.8 * zoom * Math.sin(0.7 + angle),
      0.8 + 6.15 * zoom,
      9.8 * zoom * Math.cos(0.7 + angle),
    );
    camera.lookAt(0, 0.8, 0);
  }, [camera, frame, fps, width, height]);
  return null;
};

const Arena = () => (
  <>
    <mesh receiveShadow position={[0, -0.22, 0]}>
      <cylinderGeometry args={[4.65, 4.85, 0.42, 96]} />
      <meshStandardMaterial color="#182638" metalness={0.76} roughness={0.36} />
    </mesh>
    <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[4.36, 4.43, 96]} />
      <meshBasicMaterial color="#6e9db4" transparent opacity={0.55} />
    </mesh>
    <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[2.23, 2.25, 96]} />
      <meshBasicMaterial color="#456d80" transparent opacity={0.48} />
    </mesh>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.95, 0.965, 96]} />
      <meshBasicMaterial color="#456d80" transparent opacity={0.42} />
    </mesh>
    <mesh position={[0, -0.37, 0]}>
      <cylinderGeometry args={[5.0, 5.1, 0.12, 96]} />
      <meshStandardMaterial color="#0a1726" metalness={0.85} roughness={0.3} />
    </mesh>
    <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[4.83, 0.045, 10, 96]} />
      <meshStandardMaterial
        color="#a4e8ff"
        emissive="#4ba8c9"
        emissiveIntensity={1.2}
      />
    </mesh>
  </>
);

const Bodies = ({ simulation }: { simulation: Simulation }) => {
  const frame = useCurrentFrame();
  const bodies =
    simulation.frames[Math.min(frame, simulation.frames.length - 1)];
  return (
    <>
      {bodies.map((body) => (
        <mesh key={body.id} castShadow position={body.position}>
          <sphereGeometry args={[body.radius, 64, 48]} />
          <meshStandardMaterial
            color={body.color}
            metalness={0.72}
            roughness={0.19}
            emissive={body.color}
            emissiveIntensity={0.07}
          />
        </mesh>
      ))}
    </>
  );
};

const ImpactRipples = ({ impacts }: { impacts: Impact[] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {impacts.map((impact, index) => {
        const age = frame / fps - impact.time;
        if (age < 0 || age > 0.73) return null;
        return (
          <mesh
            key={index}
            position={impact.position}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={0.2 + age * 1.95}
          >
            <ringGeometry args={[0.75, 0.81, 64]} />
            <meshBasicMaterial
              color="#a8e8fa"
              transparent
              opacity={(1 - age / 0.73) * 0.45 * impact.strength}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </>
  );
};

const Scene = ({ simulation }: { simulation: Simulation }) => {
  const { width, height } = useVideoConfig();
  const shadowSize = Math.min(
    4096,
    2 ** Math.ceil(Math.log2(Math.max(width, height))),
  );
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 45, near: 0.1, far: 1000 }}
      shadows
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={["#081320"]} />
      <fog attach="fog" args={["#081320", 15, 30]} />
      <CameraRig />
      <ambientLight intensity={0.75} color="#b9d8ee" />
      <directionalLight
        castShadow
        position={[3, 9, 6]}
        intensity={3.1}
        color="#fff0d9"
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />
      <pointLight
        position={[-5, 3, -2]}
        intensity={40}
        color="#50b9eb"
        distance={14}
      />
      <pointLight
        position={[4, 5, -4]}
        intensity={30}
        color="#ef9d6c"
        distance={14}
      />
      <Arena />
      <Bodies simulation={simulation} />
      <ImpactRipples impacts={simulation.impacts} />
    </ThreeCanvas>
  );
};

const Overlay = ({
  title,
  subtitle,
}: Pick<MovieProps, "title" | "subtitle">) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const compact = width / height < 1.3;
  const scale = Math.min(width / (compact ? 1080 : 1920), height / 1080);
  const margin = 86 * scale;
  const introOpacity = interpolate(frame, [0, 0.7 * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroOpacity = interpolate(frame, [6.8 * fps, 7.7 * fps], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        color: "#e9f4f8",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: compact
            ? "linear-gradient(180deg, rgba(4,12,23,.8), transparent 48%)"
            : "linear-gradient(90deg, rgba(4,12,23,.66), transparent 49%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 72 * scale,
          left: margin,
          width: compact ? width - 2 * margin : 720 * scale,
          opacity: introOpacity * outroOpacity,
        }}
      >
        <div
          style={{
            fontSize: 21 * scale,
            letterSpacing: 7 * scale,
            color: "#79c9e6",
            fontWeight: 700,
          }}
        >
          TIBIK / VOYAGER
        </div>
        <Interactive.Div
          name="Movie title"
          style={{
            fontSize: 104 * scale,
            letterSpacing: -6 * scale,
            fontWeight: 800,
            lineHeight: 0.98,
            marginTop: 31 * scale,
            whiteSpace: "pre-line",
          }}
        >
          {title}
        </Interactive.Div>
        <Interactive.Div
          name="Subtitle"
          style={{
            fontSize: 27 * scale,
            letterSpacing: 2 * scale,
            color: "#b2c9d2",
            marginTop: 30 * scale,
          }}
        >
          {subtitle}
        </Interactive.Div>
      </div>
      <div
        style={{
          position: "absolute",
          left: margin,
          bottom: 69 * scale,
          right: margin,
          display: "flex",
          flexDirection: compact ? "column" : "row",
          gap: 12 * scale,
          justifyContent: "space-between",
          fontSize: 17 * scale,
          letterSpacing: 3 * scale,
          color: "#91afbe",
        }}
      >
        <span>01 — IMPACT STUDY</span>
        <span>GRAVITY · COLLISION · MOMENTUM</span>
      </div>
    </AbsoluteFill>
  );
};

export const Movie = (props: MovieProps) => {
  const { fps, durationInFrames } = useVideoConfig();
  const { gravity, restitution, friction } = props;
  const simulation = useMemo(
    () => simulate(fps, durationInFrames, { gravity, restitution, friction }),
    [fps, durationInFrames, gravity, restitution, friction],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#081320" }}>
      <Scene simulation={simulation} />
      <Overlay title={props.title} subtitle={props.subtitle} />
    </AbsoluteFill>
  );
};
