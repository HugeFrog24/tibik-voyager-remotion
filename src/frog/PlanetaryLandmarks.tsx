import { noise3Source } from "./noise3Source";
import { useMemo } from "react";
import { Color, DoubleSide } from "three";
import { PLANETS_BY_PASS, POV_PASS, type PlanetSpec } from "./flightPath";
import type { Point3 } from "./rigMath";

const planetVertex = `
  varying vec3 vPlanetNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  void main() {
    vPlanetNormal = normalize(position);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vViewDirection = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const noiseSource = `
${noise3Source}  float fbm3(vec3 p) {
    float result = 0.0;
    float weight = 0.5;
    for (int i = 0; i < 4; i++) {
      result += weight * noise3(p);
      p = p * 2.03 + vec3(4.1, 7.7, 2.3);
      weight *= 0.5;
    }
    return result;
  }
`;

const gasFragment = `
  varying vec3 vPlanetNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  uniform vec3 uBelt;
  uniform vec3 uZone;
  uniform vec3 uCloud;
  uniform float uBandFrequency;
  ${noiseSource}
  void main() {
    vec3 n = normalize(vPlanetNormal);
    float turbulence = fbm3(n * vec3(8.0, 19.0, 8.0));
    float latitude = n.y + (turbulence - 0.5) * 0.075;
    float broad = sin(latitude * uBandFrequency + sin(latitude * 17.0) * 0.8);
    float narrow = sin(latitude * uBandFrequency * 2.15 + turbulence * 3.2);
    float belt = smoothstep(-0.75, 0.75, broad * 0.75 + narrow * 0.25);
    float cloud = smoothstep(0.52, 0.71, fbm3(n * vec3(10.0, 34.0, 10.0) + vec3(2.7, 0.0, 4.3)));
    vec3 color = mix(uZone, uBelt, belt);
    color = mix(color, uCloud, cloud * 0.43);
    vec3 worldN = normalize(vWorldNormal);
    float light = 0.22 + 0.78 * max(0.0, dot(worldN, normalize(vec3(-0.55, 0.68, 0.50))));
    float rim = pow(1.0 - max(0.0, dot(worldN, normalize(vViewDirection))), 3.0);
    color = color * light + uCloud * rim * 0.12;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const rockyFragment = `
  varying vec3 vPlanetNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  ${noiseSource}
  float crater(vec3 n, vec3 center, float radius, float irregularity) {
    float d = length(n - normalize(center)) + (irregularity - 0.5) * radius * 0.18;
    float bowl = 1.0 - smoothstep(radius * 0.62, radius * 0.88, d);
    float rim = smoothstep(radius * 0.72, radius * 0.93, d) * (1.0 - smoothstep(radius * 0.98, radius * 1.16, d));
    return rim * 0.46 - bowl * 0.44;
  }
  void main() {
    vec3 n = normalize(vPlanetNormal);
    float terrain = fbm3(n * 15.0) * 0.65 + fbm3(n * 37.0) * 0.35;
    float rough = fbm3(n * 55.0);
    float relief = crater(n, vec3(0.36, 0.30, 0.88), 0.25, rough)
      + crater(n, vec3(-0.42, -0.07, 0.90), 0.19, rough)
      + crater(n, vec3(0.72, -0.42, 0.58), 0.13, rough)
      + crater(n, vec3(-0.08, 0.80, 0.50), 0.15, rough)
      + crater(n, vec3(-0.70, -0.43, -0.38), 0.23, rough)
      + crater(n, vec3(0.21, -0.83, -0.52), 0.11, rough)
      + crater(n, vec3(-0.70, 0.20, 0.62), 0.085, rough)
      + crater(n, vec3(0.06, -0.32, 0.94), 0.075, rough)
      + crater(n, vec3(0.63, 0.62, 0.45), 0.10, rough)
      + crater(n, vec3(-0.20, 0.57, 0.79), 0.065, rough);
    vec3 darkRock = vec3(0.22, 0.23, 0.24);
    vec3 paleRock = vec3(0.52, 0.47, 0.40);
    vec3 color = mix(darkRock, paleRock, clamp(terrain * 1.25 + relief, 0.0, 1.0));
    float light = 0.16 + 0.84 * max(0.0, dot(normalize(vWorldNormal), normalize(vec3(-0.55, 0.68, 0.50))));
    color *= light;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const ringVertex = `
  varying float vRadius;
  void main() {
    vRadius = length(position.xy);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const ringFragment = `
  varying float vRadius;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  void main() {
    float position = (vRadius - uInnerRadius) / (uOuterRadius - uInnerRadius);
    float bands = sin(position * 37.0) * 0.11 + sin(position * 111.0) * 0.04;
    float gap = 1.0 - 0.92 * (1.0 - smoothstep(0.018, 0.035, abs(position - 0.48)));
    float fade = smoothstep(0.0, 0.07, position) * (1.0 - smoothstep(0.90, 1.0, position));
    vec3 color = mix(vec3(0.44, 0.36, 0.30), vec3(0.83, 0.77, 0.66), 0.55 + bands);
    gl_FragColor = vec4(color, fade * gap * (0.48 + bands));
  }
`;

const GasPlanet = ({
  position,
  radius,
  orientation = [0, 0, 0],
  belt,
  zone,
  cloud,
  frequency,
  ring,
}: {
  position: Point3;
  radius: number;
  orientation?: Point3;
  belt: string;
  zone: string;
  cloud: string;
  frequency: number;
  ring?: NonNullable<PlanetSpec["ring"]>;
}) => {
  const uniforms = useMemo(
    () => ({
      uBelt: { value: new Color(belt) },
      uZone: { value: new Color(zone) },
      uCloud: { value: new Color(cloud) },
      uBandFrequency: { value: frequency },
    }),
    [belt, zone, cloud, frequency],
  );
  return (
    <group position={position} rotation={orientation}>
      {ring ? (
        <mesh rotation={ring.rotation}>
          <ringGeometry args={[ring.innerRadius, ring.outerRadius, 160]} />
          <shaderMaterial
            vertexShader={ringVertex}
            fragmentShader={ringFragment}
            uniforms={{
              uInnerRadius: { value: ring.innerRadius },
              uOuterRadius: { value: ring.outerRadius },
            }}
            side={DoubleSide}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ) : null}
      <mesh>
        <sphereGeometry args={[radius, 96, 64]} />
        <shaderMaterial
          vertexShader={planetVertex}
          fragmentShader={gasFragment}
          uniforms={uniforms}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

const RockyPlanet = ({
  position,
  radius,
  orientation = [0, 0, 0],
}: {
  position: Point3;
  radius: number;
  orientation?: Point3;
}) => (
  <group position={position} rotation={orientation}>
    <mesh>
      <sphereGeometry args={[radius, 96, 64]} />
      <shaderMaterial
        vertexShader={planetVertex}
        fragmentShader={rockyFragment}
        toneMapped={false}
      />
    </mesh>
  </group>
);

/** Fictional nearby worlds; each pass uses real 3D positions and depth. */
export const PlanetaryLandmarks = ({ passIndex }: { passIndex: number }) => {
  const planets = PLANETS_BY_PASS[passIndex];
  if (passIndex >= 5 && passIndex !== POV_PASS) return null;
  if (passIndex === POV_PASS) {
    return (
      <GasPlanet
        position={planets[0].center}
        radius={planets[0].radius}
        orientation={planets[0].orientation}
        belt="#3a668a"
        zone="#80abc1"
        cloud="#c6dce7"
        frequency={29}
      />
    );
  }
  if (passIndex === 0) {
    return (
      <GasPlanet
        position={planets[0].center}
        radius={planets[0].radius}
        orientation={planets[0].orientation}
        belt="#aa8c73"
        zone="#dbc5a9"
        cloud="#f2e7d4"
        frequency={37}
        ring={planets[0].ring}
      />
    );
  }
  if (passIndex === 1) {
    return (
      <GasPlanet
        position={planets[0].center}
        radius={planets[0].radius}
        orientation={planets[0].orientation}
        belt="#527f97"
        zone="#84b7c5"
        cloud="#d7e5e9"
        frequency={30}
      />
    );
  }
  if (passIndex === 2) {
    return (
      <>
        <RockyPlanet
          position={planets[0].center}
          radius={planets[0].radius}
          orientation={planets[0].orientation}
        />
        <GasPlanet
          position={planets[1].center}
          radius={planets[1].radius}
          orientation={planets[1].orientation}
          belt="#45617d"
          zone="#98aec2"
          cloud="#dfeaf1"
          frequency={25}
        />
      </>
    );
  }
  if (passIndex === 3) {
    return (
      <GasPlanet
        position={planets[0].center}
        radius={planets[0].radius}
        orientation={planets[0].orientation}
        belt="#716482"
        zone="#ad9fb2"
        cloud="#d9cbd7"
        frequency={32}
      />
    );
  }
  return (
    <GasPlanet
      position={planets[0].center}
      radius={planets[0].radius}
      orientation={planets[0].orientation}
      belt="#987b5c"
      zone="#c6a579"
      cloud="#e9d8b8"
      frequency={34}
    />
  );
};
