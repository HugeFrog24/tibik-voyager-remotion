import {
  Data3DTexture,
  RedFormat,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  ClampToEdgeWrapping,
  NoColorSpace,
  Vector2,
} from "three";
import {
  cloudDensityField,
  cloudDrift,
  SCHOOL_CLOUDS as C,
} from "./cloudField.ts";
import type { Sky } from "three/addons/objects/Sky.js";

/** WebGL2 volume texture; own generated density, no remote textures/history. */
export const addCloudVolume = (sky: Sky, distantCloudBank = false) => {
  const texture = new Data3DTexture(
    cloudDensityField(),
    C.size,
    C.size,
    C.size,
  );
  texture.format = RedFormat;
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapR = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  Object.assign(sky.material.uniforms, {
    cloudVolume: { value: texture },
    cloudDrift: { value: new Vector2() },
    cloudEnabled: { value: 1 },
    cloudDaylight: { value: 1 },
    cloudSunColor: { value: sky.material.uniforms.atmosphereSunColor.value },
  });
  sky.material.fragmentShader = sky.material.fragmentShader.replace(
    "void main() {",
    `${cloudVolumeGLSL}${distantCloudBank ? distantCloudBankGLSL() : ""}\nvoid main() {`,
  );
  // The sky writes far depth after opaque geometry. Cloud radiance therefore
  // appears behind roofs/walls and through real glazing, without alpha-box sorting.
  sky.material.fragmentShader = sky.material.fragmentShader.replace(
    "gl_FragColor = vec4( texColor, 1.0 );",
    distantCloudBank
      ? "texColor = schoolCloudVolume(texColor, cameraPosition, direction, vSunDirection);\n texColor = schoolDistantCloudVolume(texColor, cameraPosition, direction, vSunDirection);\n gl_FragColor = vec4( texColor, 1.0 );"
      : "texColor = schoolCloudVolume(texColor, cameraPosition, direction, vSunDirection);\n gl_FragColor = vec4( texColor, 1.0 );",
  );
  sky.renderOrder = 999;
};
export const updateCloudVolume = (
  sky: Sky,
  seconds: number,
  daylight: number,
  enabled?: boolean,
) => {
  const u = sky.material.uniforms;
  u.cloudDrift.value.set(...cloudDrift(seconds));
  u.cloudDaylight.value = daylight;
  if (enabled !== undefined) u.cloudEnabled.value = enabled ? 1 : 0;
};
export const disposeCloudVolume = (sky: Sky) => {
  (sky.material.uniforms.cloudVolume.value as Data3DTexture).dispose();
};

// Original fixed-step emission/absorption integration. No animated jitter,
// accumulated clock, previous colour/depth buffer or temporal denoising.
const cloudVolumeGLSL = /* glsl */ `
precision highp sampler3D;
uniform sampler3D cloudVolume;
uniform vec2 cloudDrift;
uniform float cloudEnabled;
uniform float cloudDaylight;
uniform vec3 cloudSunColor;
float schoolCloudDensity(vec3 p,float lod){
  float h=(p.y-${C.base.toFixed(1)})/${C.depth.toFixed(1)};
  if(h<=0.0||h>=1.0)return 0.0;
  return textureLod(cloudVolume,vec3(p.x/${C.period.toFixed(1)}-cloudDrift.x,h,p.z/${C.period.toFixed(1)}-cloudDrift.y),lod).r;
}
vec3 schoolCloudVolume(vec3 background,vec3 origin,vec3 ray,vec3 sun){
  if(cloudEnabled<0.5||abs(ray.y)<0.001)return background;
  vec2 hit=(vec2(${C.base.toFixed(1)},${(C.base + C.depth).toFixed(1)})-origin.y)/ray.y;
  float begin=max(0.0,min(hit.x,hit.y));
  float end=min(${C.maxDistance.toFixed(1)},max(hit.x,hit.y));
  if(end<=begin)return background;
  float ds=(end-begin)/${C.steps.toFixed(1)};
  float lod=clamp(log2(max(1.0,ds/${(C.period / C.size).toFixed(6)})),0.0,2.5);
  vec3 radiance=vec3(0.0);float transmission=1.0;
  float forward=0.64/pow(max(0.16,1.36-1.2*dot(ray,sun)),1.5);
  for(int i=0;i<${C.steps};i++){
    float t=begin+(float(i)+0.5)*ds;
    vec3 p=origin+ray*t;
    float density=schoolCloudDensity(p,lod);
    if(density<0.001)continue;
    float shadow=schoolCloudDensity(p+sun*40.0,lod)*40.0
      +schoolCloudDensity(p+sun*100.0,lod)*60.0
      +schoolCloudDensity(p+sun*200.0,lod)*100.0
      +schoolCloudDensity(p+sun*330.0,lod)*130.0;
    float sunlight=exp(-shadow*0.018);
    vec3 ambient=mix(atmosphereNight,vec3(0.14,0.20,0.30),cloudDaylight);
    vec3 lit=ambient+cloudSunColor*cloudDaylight*(0.10+1.75*sunlight+min(0.22,forward*0.035));
    float haze=exp(-t/21000.0);
    lit=mix(background,lit,haze);
    float optical=density*ds*${C.extinction.toFixed(6)};
    float alpha=1.0-exp(-max(0.0,optical));
    radiance+=transmission*alpha*lit;
    transmission*=1.0-alpha;
  }
  return mix(background,radiance+transmission*background,${C.maxOpacity.toFixed(6)});
}
`;

/** A world-fixed, ground-hugging distant mist bank, outside the 500m survey.
 * It supplements the high cumulus only in the departure view. The density floor
 * is real participating mist, not a camera-following cloud or a diagnostic mask. */
const distantCloudBankGLSL = () =>
  cloudVolumeGLSL
    .slice(cloudVolumeGLSL.indexOf("float schoolCloudDensity"))
    .replaceAll("schoolCloud", "schoolDistantCloud")
    .replaceAll((C.base + C.depth).toFixed(1), "165.0")
    .replaceAll(C.base.toFixed(1), "5.0")
    .replaceAll(C.depth.toFixed(1), "160.0")
    .replaceAll(C.maxDistance.toFixed(1), "18000.0")
    .replaceAll(C.maxOpacity.toFixed(6), "0.320000")
    .replace("abs(ray.y)<0.001", "abs(ray.y)<0.00001")
    .replace("float begin=max(0.0,min(hit.x,hit.y));", "float begin=max(600.0,min(hit.x,hit.y));")
    .replace(/return (textureLod[^\n;]+);/, (_line, density: string) =>
      `return max(${density},0.03*smoothstep(0.0,0.08,h)*(1.0-smoothstep(0.85,1.0,h)));`,
    );
