import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { PMREMGenerator, Scene } from "three";
import type { AtmosphereState } from "./atmosphereState";
import { createAtmosphereSky, updateAtmosphereSky } from "./atmosphereSky";

/** Runs before the later local glass capture; PMREM contains the sky only, never last-frame objects. */
export const AtmosphericSky = ({ state }: { state: AtmosphereState }) => {
  const { gl, scene } = useThree();
  const resources = useMemo(() => {
    const visible = createAtmosphereSky(), capture = createAtmosphereSky();
    const skyScene = new Scene();
    skyScene.add(capture);
    return { visible, capture, skyScene, pmrem: new PMREMGenerator(gl),
      filtered: null as ReturnType<PMREMGenerator["fromScene"]> | null };
  }, [gl]);
  useLayoutEffect(() => {
    const previous = { environment: scene.environment, intensity: scene.environmentIntensity, exposure: gl.toneMappingExposure };
    return () => {
      scene.environment = previous.environment;
      scene.environmentIntensity = previous.intensity;
      gl.toneMappingExposure = previous.exposure;
    };
  }, [scene, gl]);
  useLayoutEffect(() => {
    updateAtmosphereSky(resources.visible, state);
    updateAtmosphereSky(resources.capture, state);
    // Direct light supplies solar energy; exclude the bright disk from sky IBL.
    resources.capture.material.uniforms.showSunDisc.value = 0;
    const previousTarget = gl.getRenderTarget();
    try {
      const previousFiltered = resources.filtered;
      resources.filtered = resources.pmrem.fromScene(resources.skyScene, 0, 0.1, 1000000);
      scene.environment = resources.filtered.texture;
      previousFiltered?.dispose();
      scene.environmentIntensity = state.environmentIntensity;
      gl.toneMappingExposure = state.exposure;
    } finally { gl.setRenderTarget(previousTarget); }
  }, [resources, gl, scene, state]);
  useEffect(() => () => {
    resources.filtered?.dispose();
    resources.pmrem.dispose();
    for (const sky of [resources.visible, resources.capture]) { sky.geometry.dispose(); sky.material.dispose(); }
  }, [resources]);
  return <primitive object={resources.visible} />;
};
