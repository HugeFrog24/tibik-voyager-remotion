import { type FC, useEffect, useLayoutEffect, useMemo } from "react";
import { useLoader, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BufferGeometry, Color, Float32BufferAttribute, Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

export type VoyagerProps = {
  outputWidth: number;
  outputHeight: number;
  outputFps: number;
  showCaption: boolean;
};

const VoyagerModel = () => {
  const gltf = useLoader(
    GLTFLoader,
    staticFile("models/voyager-nasa.glb"),
    (loader) => {
      const draco = new DRACOLoader();
      draco.setDecoderPath(staticFile("draco/"));
      loader.setDRACOLoader(draco);
    },
  );
  const model = useMemo(() => {
    const copy = gltf.scene.clone(true);
    copy.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return copy;
  }, [gltf.scene]);

  // The NASA model is authored with the dish axis along Y. This turn gives the
  // dish, bus, magnetometer boom, RTG boom and science platform a readable silhouette.
  return (
    <group rotation={[0, -Math.PI / 2, 0.3]}>
      <primitive object={model} />
    </group>
  );
};

const Starfield = () => {
  const geometry = useMemo(() => {
    let seed = 1977;
    const random = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const positions: number[] = [];
    const colors: number[] = [];
    const palette = ["#ffffff", "#b6d5ff", "#8ab4e9", "#f6dfbd"];
    for (let i = 0; i < 1400; i++) {
      const z = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const radius = 65 + random() * 35;
      const xy = Math.sqrt(1 - z * z) * radius;
      positions.push(xy * Math.cos(angle), z * radius, xy * Math.sin(angle));
      const color = new Color(palette[Math.floor(random() * palette.length)]);
      colors.push(color.r, color.g, color.b);
    }
    const stars = new BufferGeometry();
    stars.setAttribute("position", new Float32BufferAttribute(positions, 3));
    stars.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return stars;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial
        size={1.6}
        sizeAttenuation={false}
        vertexColors
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </points>
  );
};

const CameraRig = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { camera } = useThree();
  useLayoutEffect(() => {
    const progress = Math.min(1, frame / (8 * fps));
    const aspectZoom = Math.max(1, 16 / 9 / (width / height));
    const radius = (15 - 3.5 * progress) * aspectZoom;
    const angle = 0.2 + progress * 0.12;
    const targetX = -3.6 + progress * 1.6;
    const targetY = 1.2;
    camera.position.set(
      targetX + radius * Math.sin(angle),
      targetY - (5.5 - 0.5 * progress) * aspectZoom,
      radius * Math.cos(angle),
    );
    camera.lookAt(targetX, targetY, 0);
  }, [camera, frame, fps, width, height]);
  return null;
};

const Space = () => {
  const { width, height } = useVideoConfig();
  const shadowSize = Math.min(
    4096,
    2 ** Math.ceil(Math.log2(Math.max(width, height))),
  );
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 43, near: 0.1, far: 250 }}
      shadows
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={["#020611"]} />
      <CameraRig />
      <Starfield />
      <ambientLight color="#b9c9e6" intensity={1.15} />
      <directionalLight
        castShadow
        color="#fff3d8"
        intensity={3.5}
        position={[-12, -9, 15]}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <directionalLight
        color="#5f9fd9"
        intensity={1.2}
        position={[9, 10, -8]}
      />
      <directionalLight
        color="#ffead1"
        intensity={1.45}
        position={[6, -6, 12]}
      />
      <VoyagerModel />
    </ThreeCanvas>
  );
};

const Caption = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const compact = width / height < 1.3;
  const scale = Math.min(width / (compact ? 1080 : 1920), height / 1080);
  const opacity = interpolate(frame / fps, [0, 0.8, 6.9, 7.8], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        fontFamily: "Arial, sans-serif",
        color: "#edf1ee",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: compact
            ? "linear-gradient(180deg, rgba(1,5,14,.62), transparent 35%)"
            : "linear-gradient(90deg, rgba(1,5,14,.55), transparent 44%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 80 * scale,
          top: 72 * scale,
          right: 80 * scale,
          opacity,
        }}
      >
        <div
          style={{
            fontSize: 17 * scale,
            letterSpacing: 7 * scale,
            color: "#b3cde5",
            fontWeight: 700,
          }}
        >
          INTERSTELLAR MISSION · 1977
        </div>
        <Interactive.Div
          name="Voyager title"
          style={{
            fontSize: 82 * scale,
            letterSpacing: 2 * scale,
            fontWeight: 800,
            marginTop: 16 * scale,
          }}
        >
          VOYAGER 1
        </Interactive.Div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 80 * scale,
          right: 80 * scale,
          bottom: 58 * scale,
          fontSize: 15 * scale,
          letterSpacing: 3 * scale,
          color: "#a4b8c5",
          opacity,
        }}
      >
        HIGH-GAIN ANTENNA · SCIENCE PLATFORM · MAGNETOMETER BOOM
      </div>
    </AbsoluteFill>
  );
};

export const VoyagerScene: FC<VoyagerProps> = ({ showCaption }) => (
  <AbsoluteFill style={{ backgroundColor: "#020611" }}>
    <Space />
    {showCaption ? <Caption /> : null}
  </AbsoluteFill>
);
