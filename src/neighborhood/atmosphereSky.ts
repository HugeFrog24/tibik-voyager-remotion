import { Color } from "three";
import { Sky } from "three/addons/objects/Sky.js";
import type { AtmosphereState } from "./atmosphereState.ts";
import {
  addCloudVolume,
  updateCloudVolume,
  disposeCloudVolume,
} from "./cloudVolumeShader.ts";

/** r187 WebGL scattering shader, with one shared radiance/night treatment for all captures. */
export const createAtmosphereSky = (clouds = true, distantCloudBank = false) => {
  const sky = new Sky();
  sky.name = "Frame-derived Rayleigh and Mie atmosphere";
  sky.scale.setScalar(450000);
  sky.frustumCulled = false;
  const material = sky.material;
  Object.assign(material.uniforms, {
    atmosphereDaylight: { value: 1 },
    atmosphereRadiance: { value: 1 },
    atmosphereSunColor: { value: new Color() },
    atmosphereDiskIntensity: { value: 1 },
    atmosphereWarmth: { value: 0 },
    atmosphereExposure: { value: 1 },
    atmosphereNight: { value: new Color("#060c1c") },
    atmosphereGround: { value: new Color("#758276") },
  });
  material.fragmentShader = material.fragmentShader
    .replace(
      "uniform float time;",
      `uniform float time;
      uniform float atmosphereDaylight;
      uniform float atmosphereRadiance;
      uniform vec3 atmosphereSunColor;
      uniform float atmosphereDiskIntensity;
      uniform float atmosphereWarmth;
      uniform float atmosphereExposure;
      uniform vec3 atmosphereNight;
      uniform vec3 atmosphereGround;`,
    )
    // Keep the solar disk colored at the horizon instead of clipping every channel white.
    .replace("( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 )", "vec3( 0.0 )")
    .replace(
      "gl_FragColor = vec4( texColor, 1.0 );",
      `
      texColor = mix(atmosphereNight, texColor * atmosphereRadiance, atmosphereDaylight);
      // Roll off the low-sun forward lobe before it washes the orange disk/halo white.
      float warmHaze = atmosphereWarmth * smoothstep(0.65, 1.0, cosTheta);
      float hazeLuminance = min(dot(texColor, vec3(0.2126, 0.7152, 0.0722)), 0.45 / atmosphereExposure);
      texColor = mix(texColor, atmosphereSunColor * hazeLuminance, warmHaze);
      vec3 lowerHemisphere = atmosphereGround * (0.008 + 0.45 * atmosphereDaylight);
      texColor = mix(lowerHemisphere, texColor, smoothstep(-0.08, 0.01, direction.y));
      texColor = mix(texColor, atmosphereSunColor * atmosphereDiskIntensity, sundisc);
      gl_FragColor = vec4( texColor, 1.0 );`,
    );
  material.uniforms.turbidity.value = 1.8;
  material.uniforms.rayleigh.value = 3;
  material.uniforms.mieCoefficient.value = 0.005;
  material.uniforms.mieDirectionalG.value = 0.8;
  // Disable the addon's projected 2D cloud pattern; use our 3D density volume.
  material.uniforms.cloudCoverage.value = 0;
  addCloudVolume(sky, distantCloudBank);
  updateCloudVolume(sky, 0, 1, clouds);
  return sky;
};

export const updateAtmosphereSky = (
  sky: Sky,
  state: AtmosphereState,
  cloudSeconds = state.cloudSeconds,
) => {
  const u = sky.material.uniforms;
  u.sunPosition.value.set(...state.direction);
  u.time.value = state.cloudSeconds;
  u.atmosphereDaylight.value = state.daylight;
  u.atmosphereRadiance.value = state.skyRadiance;
  u.atmosphereSunColor.value.copy(state.sunColor);
  u.atmosphereDiskIntensity.value = state.diskIntensity / state.exposure;
  u.atmosphereWarmth.value = state.horizonWarmth;
  u.atmosphereExposure.value = state.exposure;
  u.showSunDisc.value = state.altitude > -0.3 ? 1 : 0;
  updateCloudVolume(sky, cloudSeconds, state.daylight);
};

export const disposeAtmosphereSky = (sky: Sky) => {
  disposeCloudVolume(sky);
  sky.geometry.dispose();
  sky.material.dispose();
};
