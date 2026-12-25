import { useEffect, useMemo } from "react";
import { DoubleSide } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeRail } from "./FacadeRail";
import {
  signalHousingGeometry,
  signalVisorGeometry,
} from "./crossingSignalGeometry";
import {
  crossingSignalsLayout,
  SIGNAL_HEAD_PROFILE,
} from "./zscherbenerSignalsLayout";

const shell = "#334b43",
  metal = "#9ba6a2";

/** Original generic pedestrian symbol; the source's oblique pictograms are not
 * legible enough to establish the exact local casting. */
const PedestrianFigure = ({
  lit,
  walking,
}: {
  lit: boolean;
  walking: boolean;
}) => {
  const color = lit ? "#ff3e30" : "#102720";
  const segments: [number, number, number, number][] = walking
    ? [
        [0, 0.028, -0.012, -0.018],
        [-0.012, -0.018, -0.047, -0.055],
        [-0.012, -0.018, 0.035, -0.058],
        [0, 0.02, 0.043, 0.002],
        [0, 0.02, -0.044, 0],
      ]
    : [
        [0, 0.026, 0, -0.02],
        [-0.012, -0.02, -0.016, -0.06],
        [0.012, -0.02, 0.016, -0.06],
        [-0.025, 0.025, -0.025, -0.019],
        [0.025, 0.025, 0.025, -0.019],
      ];
  return (
    <group position={[0, 0, 0.095]}>
      <mesh position={[0, 0.051, 0]}>
        <circleGeometry args={[0.015, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {segments.map(([ax, ay, bx, by], i) => (
        <mesh
          key={i}
          position={[(ax + bx) / 2, (ay + by) / 2, 0]}
          rotation={[0, 0, -Math.atan2(bx - ax, by - ay)]}
        >
          <planeGeometry args={[0.013, Math.hypot(bx - ax, by - ay) + 0.008]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

const SignalHead = ({
  kind,
  yaw,
}: {
  kind: keyof typeof SIGNAL_HEAD_PROFILE;
  yaw: number;
}) => {
  const profile = SIGNAL_HEAD_PROFILE[kind],
    road = kind === "road";
  const resources = useMemo(
    () => ({
      housing: signalHousingGeometry(kind),
      visor: signalVisorGeometry(profile.radius),
    }),
    [kind, profile.radius],
  );
  useEffect(
    () => () => {
      resources.housing.dispose();
      resources.visor.dispose();
    },
    [resources],
  );
  return (
    <group rotation={[0, yaw, 0]} name={`${kind} signal head`}>
      {[-profile.height / 2 + 0.07, profile.height / 2 - 0.07].map((dy) => (
        <FacadeRail
          key={dy}
          a={[0, profile.centerHeight + dy, 0]}
          b={[0, profile.centerHeight + dy, 0.28]}
          radius={0.018}
          color={metal}
        />
      ))}
      <group position={[0, profile.centerHeight, 0.28]}>
        <mesh geometry={resources.housing} castShadow receiveShadow>
          <meshStandardMaterial
            color={shell}
            roughness={0.72}
            metalness={0.18}
          />
        </mesh>
        {Array.from({ length: profile.lenses }, (_, i) => {
          const dy = ((profile.lenses - 1) / 2 - i) * profile.pitch;
          const active = road && i === 2,
            color =
              i === 0 ? "#260f0c" : road && i === 1 ? "#312610" : "#10291e";
          return (
            <group key={i} position={[0, dy, 0]}>
              <mesh position={[0, 0, 0.088]}>
                <ringGeometry
                  args={[profile.radius, profile.radius * 1.1, 32]}
                />
                <meshStandardMaterial color="#182d26" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0, 0.09]}>
                <circleGeometry args={[profile.radius, 32]} />
                <meshStandardMaterial
                  color={active ? "#1b9566" : color}
                  emissive={active ? "#08bd52" : "#000000"}
                  emissiveIntensity={active ? 0.75 : 0}
                  roughness={0.48}
                />
              </mesh>
              {!road ? (
                <PedestrianFigure lit={i === 0} walking={i === 1} />
              ) : null}
              <mesh geometry={resources.visor} castShadow receiveShadow>
                <meshStandardMaterial
                  color={shell}
                  side={DoubleSide}
                  roughness={0.78}
                  metalness={0.13}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/** Frozen illustrative phase: road green / pedestrian red. No inferred cycle,
 * extra scene lights, audio or dependency on playback speed. */
export const ZscherbenerCrossingSignals = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const masts = useMemo(() => crossingSignalsLayout(data), [data]);
  return (
    <group name="Zscherbener western crossing — Street View signal assemblies">
      {masts.map((mast) => (
        <group
          key={mast.id}
          position={mast.position}
          name={`${mast.id} curb signal mast`}
        >
          <mesh position={[0, 1.97, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.045, 0.052, 3.94, 12]} />
            <meshStandardMaterial
              color={metal}
              roughness={0.57}
              metalness={0.58}
            />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.062, 0.2, 12]} />
            <meshStandardMaterial
              color="#7e8984"
              roughness={0.72}
              metalness={0.4}
            />
          </mesh>
          {mast.roadYaws.map((yaw, i) => (
            <SignalHead key={i} kind="road" yaw={yaw} />
          ))}
          <SignalHead kind="pedestrian" yaw={mast.pedestrianYaw} />
          <group rotation={[0, mast.buttonYaw, 0]}>
            <mesh position={[0, 1.05, 0.092]} castShadow>
              <boxGeometry args={[0.13, 0.2, 0.095]} />
              <meshStandardMaterial color="#e7c328" roughness={0.64} />
            </mesh>
            <mesh position={[0, 1.065, 0.143]}>
              <circleGeometry args={[0.038, 20]} />
              <meshStandardMaterial color="#252e25" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.991, 0.144]}>
              <boxGeometry args={[0.06, 0.013, 0.006]} />
              <meshStandardMaterial color="#aa921f" roughness={0.8} />
            </mesh>
          </group>
          <group rotation={[0, mast.pedestrianYaw, 0]}>
            <FacadeRail
              a={[0, 3.9, 0]}
              b={[0, 4.035, 0.11]}
              color={metal}
              radius={0.022}
            />
            <mesh position={[0, 4.03, 0.15]} rotation={[0.4, 0, 0]} castShadow>
              <boxGeometry args={[0.13, 0.085, 0.2]} />
              <meshStandardMaterial color="#d5ddd7" roughness={0.57} />
            </mesh>
            <mesh position={[0, 3.99, 0.203]} rotation={[0.4, 0, 0]}>
              <boxGeometry args={[0.085, 0.024, 0.008]} />
              <meshStandardMaterial color="#68776e" roughness={0.65} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};
