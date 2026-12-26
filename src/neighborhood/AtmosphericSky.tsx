import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { PMREMGenerator, Scene } from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { AtmosphereState } from "./atmosphereState";
import { atmosphereState } from "./atmosphereState";
import {
  createAtmosphereSky,
  updateAtmosphereSky,
  disposeAtmosphereSky,
} from "./atmosphereSky";
import type { NeighborhoodData } from "./neighborhoodData";
import { useSchoolClockTime, useSchoolStoryTime } from "./SchoolStoryTime";

/** Runs before the later local glass capture; PMREM contains the sky only, never last-frame objects. */
export const AtmosphericSky = ({
  state,
  cloudSeconds,
  environment = true,
  distantCloudBank = false,
}: {
  state: AtmosphereState;
  cloudSeconds?: number;
  environment?: boolean;
  distantCloudBank?: boolean;
}) => {
  const { gl, scene } = useThree();
  const resources = useMemo(() => {
    const visible = createAtmosphereSky(true, distantCloudBank),
      capture = environment ? createAtmosphereSky(true, distantCloudBank) : null;
    const skyScene = new Scene();
    if (capture) skyScene.add(capture);
    return {
      visible,
      capture,
      skyScene,
      pmrem: environment ? new PMREMGenerator(gl) : null,
      filtered: null as ReturnType<PMREMGenerator["fromScene"]> | null,
    };
  }, [gl, environment, distantCloudBank]);
  useLayoutEffect(() => {
    if (!environment) return;
    const previous = {
      environment: scene.environment,
      intensity: scene.environmentIntensity,
      exposure: gl.toneMappingExposure,
    };
    return () => {
      scene.environment = previous.environment;
      scene.environmentIntensity = previous.intensity;
      gl.toneMappingExposure = previous.exposure;
    };
  }, [scene, gl, environment]);
  useLayoutEffect(() => {
    updateAtmosphereSky(resources.visible, state, cloudSeconds);
    if (!resources.capture || !resources.pmrem) return;
    updateAtmosphereSky(resources.capture, state, cloudSeconds);
    // Direct light supplies solar energy; exclude the bright disk from sky IBL.
    resources.capture.material.uniforms.showSunDisc.value = 0;
    const previousTarget = gl.getRenderTarget();
    try {
      const previousFiltered = resources.filtered;
      resources.filtered = resources.pmrem.fromScene(
        resources.skyScene,
        0,
        0.1,
        1000000,
      );
      scene.environment = resources.filtered.texture;
      previousFiltered?.dispose();
      scene.environmentIntensity = state.environmentIntensity;
      gl.toneMappingExposure = state.exposure;
    } finally {
      gl.setRenderTarget(previousTarget);
    }
  }, [resources, gl, scene, state, cloudSeconds]);
  useEffect(
    () => () => {
      resources.filtered?.dispose();
      resources.pmrem?.dispose();
      for (const sky of [resources.visible, resources.capture])
        if (sky) disposeAtmosphereSky(sky);
    },
    [resources],
  );
  return <primitive object={resources.visible} />;
};

/** Same world cloud field through interior glazing. Preserve the existing
 * room lights/exposure; the dated exterior keeps its coordinated PMREM path. */
export const SchoolFilmSky = ({
  data,
  instant,
}: {
  data: NeighborhoodData;
  instant?: Date;
}) => {
  const time = useSchoolClockTime(instant),
    story = useSchoolStoryTime();
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    stamp = time.getTime();
  const state = useMemo(
    () =>
      atmosphereState(
        new Date(stamp),
        data.center.lat,
        data.center.lon,
        data.gridNorthConvergenceDegrees,
      ),
    [stamp, data],
  );
  return (
    <AtmosphericSky
      state={state}
      cloudSeconds={(story?.animationOffset ?? 0) + frame / fps}
      environment={false}
    />
  );
};
