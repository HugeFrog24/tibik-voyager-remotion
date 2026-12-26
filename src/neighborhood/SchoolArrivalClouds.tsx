import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { EffectComposer, ToneMapping } from "@react-three/postprocessing";
import {
  BlendFunction,
  Effect,
  EffectAttribute,
  ToneMappingMode,
} from "postprocessing";
import {
  Color,
  Data3DTexture,
  RedFormat,
  NoColorSpace,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  ClampToEdgeWrapping,
  Uniform,
  Vector3,
  PerspectiveCamera,
} from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { cloudDensityField, SCHOOL_CLOUDS } from "./cloudField";
import { ARRIVAL_CLOUD as C } from "./arrivalCloudLayout";
import type { AtmosphereState } from "./atmosphereState";

const fragment = /*glsl*/ `
precision highp sampler3D;
uniform sampler3D wisps;
uniform mat4 cloudWorld;
uniform mat4 cloudInverseProjection;
uniform vec3 cloudEye;
uniform vec3 cloudSun;
uniform vec3 cloudTint;
uniform float cloudSeconds;
float density(vec3 p){
 float h=(p.y-${C.base.toFixed(1)})/${C.depth.toFixed(1)};
 if(h<=0.||h>=1.)return 0.;
 return textureLod(wisps,vec3(p.x/${C.period.toFixed(1)}+${C.offset[0]}-cloudSeconds*2.4/${C.period.toFixed(1)},h,p.z/${C.period.toFixed(1)}+${C.offset[1]}-cloudSeconds*.6/${C.period.toFixed(1)}),0.).r;
}
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
 float d=readDepth(uv);
 vec4 v=cloudInverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);
 vec3 endpoint=(cloudWorld*vec4(v.xyz/v.w,1.)).xyz;
 vec3 delta=endpoint-cloudEye;float distance=length(delta);vec3 ray=delta/distance;
 outputColor=inputColor;
 if(abs(ray.y)<.00001)return;
 vec2 hit=(vec2(${C.base.toFixed(1)},${(C.base + C.depth).toFixed(1)})-cloudEye.y)/ray.y;
 float begin=max(0.,min(hit.x,hit.y));float end=min(min(distance,${C.maxDistance.toFixed(1)}),max(hit.x,hit.y));
 if(end<=begin)return;
 float ds=(end-begin)/${C.steps.toFixed(1)};float transmission=1.;vec3 radiance=vec3(0.);
 for(int i=0;i<${C.steps};i++){
  vec3 p=cloudEye+ray*(begin+(float(i)+.5)*ds);float den=density(p);
  if(den<.0001)continue;
  float shadow=density(p+cloudSun*8.)*8.+density(p+cloudSun*20.)*12.;
  float light=exp(-shadow*.06);
  vec3 lit=mix(vec3(.48,.57,.70),cloudTint*1.35,.55+.4*light);
  float alpha=1.-exp(-den*ds*${C.extinction.toFixed(4)});
  radiance+=transmission*alpha*lit;transmission*=1.-alpha;
 }
 outputColor=vec4(mix(inputColor.rgb,radiance+transmission*inputColor.rgb,${C.maxOpacity.toFixed(4)}),inputColor.a);
}`;

/** Depth-aware participating air, composited before the existing ACES response.
 * Ray integration stops at the actual rendered surface, including shader-lit
 * scenery. Fixed samples, absolute camera matrices and frame time: no history. */
export const SchoolArrivalClouds = ({
  sun,
}: {
  sun: AtmosphereState | null;
}) => {
  const { camera } = useThree(),
    frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  const resources = useMemo(() => {
    const tex = new Data3DTexture(
      cloudDensityField(),
      SCHOOL_CLOUDS.size,
      SCHOOL_CLOUDS.size,
      SCHOOL_CLOUDS.size,
    );
    tex.format = RedFormat;
    tex.colorSpace = NoColorSpace;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.wrapS = tex.wrapR = RepeatWrapping;
    tex.wrapT = ClampToEdgeWrapping;
    tex.generateMipmaps = true;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    const effect = new Effect("ArrivalCloudAir", fragment, {
      attributes: EffectAttribute.DEPTH,
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, Uniform>([
        ["wisps", new Uniform(tex)],
        ["cloudWorld", new Uniform(camera.matrixWorld)],
        [
          "cloudInverseProjection",
          new Uniform((camera as PerspectiveCamera).projectionMatrixInverse),
        ],
        ["cloudEye", new Uniform(camera.position)],
        ["cloudSun", new Uniform(new Vector3())],
        ["cloudTint", new Uniform(new Color())],
        ["cloudSeconds", new Uniform(0)],
      ]),
    });
    return { tex, effect };
  }, [camera]);
  useLayoutEffect(() => {
    resources.effect.uniforms.get("cloudSeconds")!.value = 3 + frame / fps;
    (resources.effect.uniforms.get("cloudSun")!.value as Vector3).set(
      ...(sun?.direction ?? [-0.38, 0.84, 0.38]),
    );
    (resources.effect.uniforms.get("cloudTint")!.value as Color).copy(
      sun?.sunColor ?? new Color("#fff1d9"),
    );
  }, [resources, sun, frame, fps]);
  useEffect(
    () => () => {
      resources.effect.dispose();
      resources.tex.dispose();
    },
    [resources],
  );
  return (
    <EffectComposer multisampling={4} enableNormalPass={false} depthBuffer>
      <primitive object={resources.effect} dispose={null} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};
