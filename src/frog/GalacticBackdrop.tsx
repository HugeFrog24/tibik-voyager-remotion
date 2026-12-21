import { useEffect, useMemo } from "react";
import { BackSide, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";

/** Galactic latitude is measured from this plane; its tilt frames the craft. */
const galacticNorth = new Vector3(0.45, 0.89, 0).normalize();
const towardPlane = new Vector3(0, 0, -1);
const alongPlane = new Vector3().crossVectors(galacticNorth, towardPlane).normalize();

const skyVertex = `
  varying vec3 vSkyDirection;
  void main() {
    vSkyDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = `
  varying vec3 vSkyDirection;

  float hash31(vec3 p) {
    p = fract(p * vec3(127.1, 311.7, 74.7));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float a = mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), u.x);
    float b = mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), u.x);
    float c = mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), u.x);
    float d = mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), u.x);
    return mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
  }
  float fbm3(vec3 p) {
    float result = 0.0;
    float weight = 0.5;
    for (int i = 0; i < 5; i++) {
      result += weight * noise3(p);
      p = p * 2.03 + vec3(7.7, 3.1, 5.4);
      weight *= 0.5;
    }
    return result;
  }
  void main() {
    vec3 dir = normalize(vSkyDirection);
    vec3 north = normalize(vec3(0.45, 0.89, 0.0));
    vec3 plane = vec3(0.0, 0.0, -1.0);
    vec3 tangent = normalize(cross(north, plane));
    float latitude = asin(clamp(dot(dir, north), -1.0, 1.0));
    float longitude = atan(dot(dir, tangent), dot(dir, plane));
    float broadNoise = fbm3(dir * 7.0 + vec3(0.0, 0.0, latitude * 4.0));
    float fineNoise = fbm3(dir * 23.0 + vec3(3.1, -2.5, latitude * 11.0));
    float warp = (broadNoise - 0.5) * 0.095;
    float band = exp(-pow((latitude - warp) / 0.255, 2.0));
    float thinBand = exp(-pow((latitude - warp) / 0.115, 2.0));
    float core = exp(-pow((longitude - 0.43) / 0.56, 2.0)) * exp(-pow(latitude / 0.38, 2.0));
    float cloud = smoothstep(0.28, 0.72, broadNoise * 0.75 + fineNoise * 0.25);
    float density = band * (0.25 + 0.75 * cloud) * (0.65 + 1.2 * core);
    float dustNoise = fbm3(dir * 15.0 + vec3(1.7, -3.0, latitude * 8.0));
    float laneCenter = 0.020 * sin(longitude * 6.0) + (broadNoise - 0.5) * 0.035;
    float laneWidth = 0.026 + 0.048 * dustNoise;
    float dustLane = (1.0 - smoothstep(laneWidth, laneWidth + 0.026, abs(latitude - laneCenter)))
      * smoothstep(0.32, 0.64, dustNoise);
    float filaments = thinBand * smoothstep(0.54, 0.72, fineNoise) * 0.46;
    density *= 1.0 - 0.91 * max(dustLane, filaments);
    vec3 cool = mix(vec3(0.09, 0.14, 0.23), vec3(0.24, 0.34, 0.45), fineNoise);
    vec3 warm = vec3(0.53, 0.40, 0.31);
    vec3 lightColor = mix(cool, warm, core * 0.75);
    vec3 color = vec3(0.0015, 0.0030, 0.0075) + lightColor * density * 0.66;
    color += vec3(0.075, 0.040, 0.055) * thinBand * max(0.0, fineNoise - 0.48) * 0.5;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const MilkyWay = () => (
  <mesh name="galactic-sky" renderOrder={-100}>
    <sphereGeometry args={[88, 96, 64]} />
    <shaderMaterial
      vertexShader={skyVertex}
      fragmentShader={skyFragment}
      side={BackSide}
      depthWrite={false}
      depthTest={false}
      toneMapped={false}
    />
  </mesh>
);

type LayerProps = { count: number; radius: number; size: number; opacity: number; seed: number; planeFraction: number };

const StarLayer = ({ count, radius, size, opacity, seed, planeFraction }: LayerProps) => {
  const geometry = useMemo(() => {
    let state = seed >>> 0;
    const random = () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const positions: number[] = [];
    const colors: number[] = [];
    const spectral = ["#fffaf0", "#dbe9ff", "#ffffff", "#f9ddad", "#b8d7ff", "#f0aa82"];
    for (let i = 0; i < count; i++) {
      const longitude = (random() * 2 - 1) * Math.PI;
      const latitude = random() < planeFraction
        ? (random() + random() + random() - 1.5) * 0.16
        : Math.asin(random() * 2 - 1);
      const cosLat = Math.cos(latitude);
      const direction = towardPlane.clone().multiplyScalar(Math.cos(longitude) * cosLat)
        .addScaledVector(alongPlane, Math.sin(longitude) * cosLat)
        .addScaledVector(galacticNorth, Math.sin(latitude));
      const distance = radius * (0.83 + random() * 0.34);
      positions.push(direction.x * distance, direction.y * distance, direction.z * distance);
      const roll = random();
      const colorIndex = roll < 0.38 ? 0 : roll < 0.60 ? 1 : roll < 0.75 ? 2 : roll < 0.88 ? 3 : roll < 0.96 ? 4 : 5;
      const color = new Color(spectral[colorIndex]).multiplyScalar(0.70 + random() * 0.30);
      colors.push(color.r, color.g, color.b);
    }
    const stars = new BufferGeometry();
    stars.setAttribute("position", new Float32BufferAttribute(positions, 3));
    stars.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return stars;
  }, [count, radius, seed, planeFraction]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry} renderOrder={-10}>
      <pointsMaterial size={size} sizeAttenuation={false} vertexColors transparent opacity={opacity} depthWrite={false} />
    </points>
  );
};

/** A survey-inspired distant band plus finite-depth stars for orbital parallax. */
export const GalacticBackdrop = ({ distant = false }: { distant?: boolean }) => (
  <group scale={distant ? 5 : 1}>
    <MilkyWay />
    <StarLayer count={8200} radius={76} size={1.0} opacity={0.57} seed={1977} planeFraction={0.74} />
    <StarLayer count={3200} radius={51} size={1.5} opacity={0.78} seed={1980} planeFraction={0.58} />
    <StarLayer count={240} radius={31} size={2.2} opacity={0.93} seed={2012} planeFraction={0.40} />
  </group>
);
