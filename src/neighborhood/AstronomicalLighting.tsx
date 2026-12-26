import { useMemo } from "react";
import { Object3D, type ColorRepresentation } from "three";
import type { AtmosphereState } from "./atmosphereState";
import { AtmosphericSky } from "./AtmosphericSky";
import { sunShadowLayout } from "./sunShadowLayout";

type LightingView = { focus: [number, number, number]; distance: number; hallway?: boolean };
export const SceneSunLight = ({ direction, color, intensity, focus, distance, hallway }: LightingView & {
  direction: [number, number, number]; color: ColorRepresentation; intensity: number;
}) => {
  const target = useMemo(() => new Object3D(), []), shadow = sunShadowLayout(distance, hallway);
  target.position.set(...focus);
  return <group name="Parallel sunlight with focused, low-bias shadow map">
    <primitive object={target} />
    <directionalLight color={color} intensity={intensity} target={target}
      position={[direction[0] * 600 + focus[0], direction[1] * 600 + focus[1], direction[2] * 600 + focus[2]]} castShadow
      shadow-mapSize={[shadow.mapSize, shadow.mapSize]} shadow-camera-left={-shadow.radius} shadow-camera-right={shadow.radius}
      shadow-camera-top={shadow.radius} shadow-camera-bottom={-shadow.radius} shadow-camera-near={1} shadow-camera-far={shadow.far}
      shadow-bias={shadow.bias} shadow-normalBias={shadow.normalBias} />
  </group>;
};

export const AstronomicalLighting = ({ state, hallway, focus, distance, cloudSeconds, distantCloudBank = false }: LightingView & { state: AtmosphereState; cloudSeconds?: number; distantCloudBank?: boolean }) => {
  return <>
    <AtmosphericSky state={state} cloudSeconds={cloudSeconds} distantCloudBank={distantCloudBank} />
    <group name="Astronomical sun, driven by movie date and Halle coordinates">
    <hemisphereLight args={["#e7f2ff", "#8d9275", state.fillIntensity * (hallway ? 0.39 : 1)]} />
    <SceneSunLight color={state.sunColor} intensity={state.directIntensity} direction={state.direction} focus={focus} distance={distance} hallway={hallway} />
    </group>
  </>;
};
