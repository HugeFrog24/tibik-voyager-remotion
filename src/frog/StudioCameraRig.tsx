import { useEffect, useMemo } from "react";
import { AdditiveBlending, DataTexture, LinearFilter, Path, Quaternion, RGBAFormat, Shape, Vector3 } from "three";
import { STUDIO_CAMERA_CENTER, STUDIO_CAMERA_SCALE, type StudioCameraDesign } from "./studioCameraLayout";
import type { Point3 } from "./rigMath";

const graphite = "#202b34";
const black = "#11191e";
const steel = "#798992";
const silver = "#b3bfc1";

const makeGlowTexture = () => {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - size / 2) / (size / 2);
      const dy = (y + 0.5 - size / 2) / (size / 2);
      const falloff = Math.pow(Math.max(0, 1 - Math.hypot(dx, dy)), 2.2);
      const index = (y * size + x) * 4;
      pixels[index] = 255;
      pixels[index + 1] = 42;
      pixels[index + 2] = 30;
      pixels[index + 3] = Math.round(falloff * 255);
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

const Block = ({ at, size, color = graphite, metalness = 0.45 }: {
  at: Point3; size: Point3; color?: string; metalness?: number;
}) => <mesh position={at} castShadow receiveShadow>
  <boxGeometry args={size} />
  <meshStandardMaterial color={color} metalness={metalness} roughness={0.38} />
</mesh>;

const Rod = ({ from, to, radius = 0.025, color = steel }: {
  from: Point3; to: Point3; radius?: number; color?: string;
}) => {
  const start = useMemo(() => new Vector3(...from), [from]);
  const end = useMemo(() => new Vector3(...to), [to]);
  const line = useMemo(() => end.clone().sub(start), [start, end]);
  const middle = useMemo(() => start.clone().add(end).multiplyScalar(0.5), [start, end]);
  const rotation = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), line.clone().normalize()), [line]);
  return <mesh position={middle} quaternion={rotation} castShadow>
    <cylinderGeometry args={[radius, radius, line.length(), 12]} />
    <meshStandardMaterial color={color} metalness={0.76} roughness={0.31} />
  </mesh>;
};

const MatteBoxBack = ({ lensRadius }: { lensRadius: number }) => {
  const shape = useMemo(() => {
    const back = new Shape();
    back.moveTo(-0.50, -0.42);
    back.lineTo(0.50, -0.42);
    back.lineTo(0.50, 0.42);
    back.lineTo(-0.50, 0.42);
    back.closePath();

    const opening = new Path();
    opening.absarc(0, 0, lensRadius * 1.01, 0, Math.PI * 2, true);
    back.holes.push(opening);
    return back;
  }, [lensRadius]);

  return <mesh position={[0, 0, 1.005]} castShadow receiveShadow>
    <extrudeGeometry args={[shape, { depth: 0.065, bevelEnabled: false, curveSegments: 48 }]} />
    <meshStandardMaterial color={black} metalness={0.28} roughness={0.46} />
  </mesh>;
};

const RecordingIndicator = ({ at, seconds }: { at: Point3; seconds: number }) => {
  const texture = useMemo(makeGlowTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const phase = (seconds + 0.18) % 1.25;
  const fadeIn = Math.min(1, phase / 0.05);
  const fadeOut = Math.max(0, Math.min(1, (0.94 - phase) / 0.08));
  const blink = Math.min(fadeIn, fadeOut);
  const pulse = blink * (0.82 + 0.18 * Math.sin(seconds * 4.2));

  return <group position={at}>
    <Block at={[0, -0.035, -0.07]} size={[0.21, 0.13, 0.15]} color={black} />
    <mesh position={[0, 0, 0.015]}>
      <sphereGeometry args={[0.065, 20, 12]} />
      <meshStandardMaterial color="#5b1715" emissive="#ff3425" emissiveIntensity={4.0 * blink} roughness={0.3} />
    </mesh>
    <pointLight position={[0, 0, 0.08]} color="#ff2a1c" intensity={1.1 * pulse} distance={0.75} decay={2} />
    <sprite position={[0, 0, 0.10]} scale={[1.30 + 0.15 * pulse, 1.30 + 0.15 * pulse, 1]}>
      <spriteMaterial map={texture} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} opacity={0.72 * pulse} />
    </sprite>
    <sprite position={[0, 0, 0.11]} scale={[0.32, 0.32, 1]}>
      <spriteMaterial map={texture} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} opacity={0.75 * pulse} />
    </sprite>
  </group>;
};

const Lens = ({ length = 0.72, radius = 0.32, hood = true }: {
  length?: number; radius?: number; hood?: boolean;
}) => <group>
  <mesh position={[0, 0, 0.68]} rotation={[Math.PI / 2, 0, 0]} castShadow>
    <cylinderGeometry args={[radius * 1.04, radius, length, 48]} />
    <meshStandardMaterial color={black} metalness={0.62} roughness={0.29} />
  </mesh>
  {[0.42, 0.71, 0.94].map((z, index) => <mesh key={z} position={[0, 0, z]}>
    <torusGeometry args={[radius * (index === 2 ? 1.06 : 1.02), 0.018, 8, 48]} />
    <meshStandardMaterial color={index === 1 ? "#bca45d" : steel} metalness={0.85} roughness={0.23} />
  </mesh>)}
  <mesh position={[0, 0, 1.14]}>
    <circleGeometry args={[radius * 0.85, 48]} />
    <meshPhysicalMaterial color="#102e3c" metalness={0.34} roughness={0.07} clearcoat={1} clearcoatRoughness={0.03} />
  </mesh>
  <mesh position={[0, 0, 1.142]}>
    <ringGeometry args={[radius * 0.72, radius * 0.84, 48]} />
    <meshStandardMaterial color="#31566a" metalness={0.72} roughness={0.14} />
  </mesh>
  <mesh position={[0.06, 0.08, 1.145]}>
    <circleGeometry args={[radius * 0.11, 24]} />
    <meshBasicMaterial color="#6e9aad" transparent opacity={0.35} />
  </mesh>
  {hood ? <group>
    <MatteBoxBack lensRadius={radius} />
    <group position={[0, 0, 1.10]}>
      <Block at={[0, 0.42, 0]} size={[1.06, 0.065, 0.20]} color={black} />
      <Block at={[0, -0.42, 0]} size={[1.06, 0.065, 0.20]} color={black} />
      <Block at={[-0.50, 0, 0]} size={[0.065, 0.85, 0.20]} color={black} />
      <Block at={[0.50, 0, 0]} size={[0.065, 0.85, 0.20]} color={black} />
    </group>
  </group> : null}
</group>;

const BroadcastCamera = ({ seconds }: { seconds: number }) => <group>
  <Block at={[0, 0, -0.12]} size={[0.96, 0.78, 1.22]} color="#c3c6bd" metalness={0.36} />
  <Block at={[0, 0.29, -0.19]} size={[0.93, 0.25, 1.05]} color={graphite} />
  <Block at={[0, -0.31, -0.66]} size={[0.70, 0.42, 0.30]} color={black} />
  <Block at={[-0.49, 0.02, -0.21]} size={[0.018, 0.46, 0.73]} color="#69757b" />
  {[-0.44, -0.32, -0.20, -0.08].map((z) => <Block key={z} at={[-0.505, -0.08, z]} size={[0.012, 0.12, 0.025]} color={black} />)}
  <Block at={[-0.505, 0.12, -0.37]} size={[0.013, 0.13, 0.22]} color="#243b47" />
  <Lens length={0.82} radius={0.34} />
  <Block at={[-0.37, 0.55, -0.37]} size={[0.48, 0.12, 0.56]} color={black} />
  <Block at={[-0.52, 0.61, -0.27]} size={[0.43, 0.33, 0.08]} color={graphite} />
  <Block at={[-0.52, 0.61, -0.22]} size={[0.34, 0.23, 0.01]} color="#22455a" metalness={0.2} />
  <Block at={[0.38, 0.16, -0.20]} size={[0.018, 0.31, 0.50]} color="#3d4c50" />
  {[0, 1, 2].map((index) => <mesh key={index} position={[0.40, 0.22 - index * 0.11, -0.38]} rotation={[0, 0, Math.PI / 2]}>
    <cylinderGeometry args={[0.035, 0.035, 0.04, 16]} />
    <meshStandardMaterial color={silver} metalness={0.75} roughness={0.25} />
  </mesh>)}
  <RecordingIndicator at={[-0.48, 0.34, 0.47]} seconds={seconds} />
</group>;

const CinemaCamera = ({ seconds }: { seconds: number }) => <group>
  <Block at={[0, 0, -0.16]} size={[0.82, 0.74, 0.98]} color={graphite} />
  <Block at={[0, 0.02, -0.71]} size={[0.75, 0.68, 0.25]} color={black} />
  <Block at={[0.43, 0, -0.16]} size={[0.06, 0.80, 1.18]} color={steel} />
  <Block at={[-0.43, 0, -0.16]} size={[0.06, 0.80, 1.18]} color={steel} />
  <Lens length={0.78} radius={0.35} />
  {[-0.25, 0.25].map((x) => <Rod key={x} from={[x, -0.44, -0.74]} to={[x, -0.44, 1.18]} radius={0.022} color={silver} />)}
  <Block at={[0, -0.48, -0.10]} size={[0.82, 0.10, 1.33]} color={black} />
  <Rod from={[-0.34, 0.46, -0.53]} to={[-0.34, 0.69, -0.53]} radius={0.025} />
  <Rod from={[0.34, 0.46, -0.53]} to={[0.34, 0.69, -0.53]} radius={0.025} />
  <Rod from={[-0.34, 0.69, -0.53]} to={[0.34, 0.69, -0.53]} radius={0.045} color={black} />
  <Block at={[0.49, 0.48, -0.31]} size={[0.50, 0.36, 0.06]} color={black} />
  <Block at={[0.49, 0.48, -0.27]} size={[0.42, 0.28, 0.01]} color="#1c4d59" metalness={0.1} />
  <Block at={[-0.44, 0.07, -0.23]} size={[0.05, 0.26, 0.35]} color="#9eacae" />
  <Block at={[-0.477, 0.08, -0.23]} size={[0.012, 0.18, 0.25]} color="#162d3d" />
  {[-0.50, -0.39, -0.28].map((z) => <Block key={z} at={[-0.48, -0.18, z]} size={[0.014, 0.042, 0.042]} color={silver} />)}
  <RecordingIndicator at={[-0.43, 0.32, 0.40]} seconds={seconds} />
</group>;

const RemoteCamera = ({ seconds }: { seconds: number }) => <group>
  <mesh position={[0, -0.41, -0.18]}>
    <cylinderGeometry args={[0.54, 0.54, 0.15, 32]} />
    <meshStandardMaterial color={steel} metalness={0.75} roughness={0.28} />
  </mesh>
  <Block at={[0, 0.07, -0.13]} size={[0.94, 0.68, 1.13]} color="#a6b0ae" />
  <Block at={[0, 0.32, -0.12]} size={[0.87, 0.17, 0.92]} color={graphite} />
  <Lens length={0.87} radius={0.39} />
  {[-0.59, 0.59].map((x) => <group key={x}>
    <Block at={[x, -0.03, -0.16]} size={[0.10, 0.86, 0.36]} color={steel} />
    <mesh position={[x, -0.08, -0.16]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.15, 0.15, 0.13, 24]} />
      <meshStandardMaterial color={black} metalness={0.46} roughness={0.34} />
    </mesh>
  </group>)}
  <Block at={[0, 0.53, -0.47]} size={[0.63, 0.37, 0.12]} color={black} />
  <Block at={[0, 0.53, -0.40]} size={[0.50, 0.25, 0.01]} color="#1b465a" metalness={0.15} />
  <Block at={[0, -0.54, -0.67]} size={[0.50, 0.30, 0.30]} color={graphite} />
  <RecordingIndicator at={[-0.49, 0.34, 0.50]} seconds={seconds} />
</group>;

export const StudioCameraRig = ({ design, seconds }: { design: StudioCameraDesign; seconds: number }) => <group>
  <Rod from={[-0.86, 0.70, 0.47]} to={[-1.60, 0.43, 0.80]} radius={0.065} color="#b79b5a" />
  <Rod from={[-1.60, 0.43, 0.80]} to={[STUDIO_CAMERA_CENTER[0], STUDIO_CAMERA_CENTER[1] - 0.43, STUDIO_CAMERA_CENTER[2] - 0.22]} radius={0.054} color="#b79b5a" />
  <mesh position={[-1.60, 0.43, 0.80]}>
    <sphereGeometry args={[0.15, 24, 16]} />
    <meshStandardMaterial color="#b79b5a" metalness={0.76} roughness={0.28} />
  </mesh>
  <group position={STUDIO_CAMERA_CENTER} scale={STUDIO_CAMERA_SCALE}>
    {design === "broadcast" ? <BroadcastCamera seconds={seconds} /> : design === "cinema" ? <CinemaCamera seconds={seconds} /> : <RemoteCamera seconds={seconds} />}
  </group>
</group>;
