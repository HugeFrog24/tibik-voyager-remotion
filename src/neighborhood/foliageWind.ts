import type { Material, Vector3 } from "three";

export type WindUniforms = {
  uFoliageTime: { value: number };
  uFoliageStrength: { value: number };
  uFoliageSun: { value: Vector3 };
  uFoliageSunPower: { value: number };
};
// Shared by the visible, directional/spot depth, and point-light distance passes.
// Unit geometry is root-anchored. Each instance supplies direction/amplitude and
// phase; neither playback deltas nor the renderer's wall clock enter this code.
/** @internal Test/build inspection API; retained outside the render graph. */
export const FOLIAGE_WIND_GLSL = `
attribute vec4 plantWind;
attribute float plantWindScale;
uniform float uFoliageTime;
uniform float uFoliageStrength;
float foliageSway(){
  float t=uFoliageTime,p=plantWind.z;
  return plantWindScale*uFoliageStrength*(.55*sin(t*.79+p)+.30*sin(t*.31+p*.73)+.15*sin(t*1.67+p*1.31));
}
vec3 foliageBend(vec3 p){
  if(plantWind.w>.5)p.y=max(0.,(p.y-.35)/.65);
  float h=clamp(p.y,0.,1.);
  p.xz+=plantWind.xy*h*h*foliageSway();
  p.y=clamp(p.y,0.,1.);
  float r=length(p.xz);p.xz/=max(1.,r);
  return p;
}
`;
const LEAF_GLSL = `
attribute vec3 leafAnchor;
attribute float leafPhase;
float leafAngle(){return plantWindScale*uFoliageStrength*.12*sin(uFoliageTime*5.7+leafPhase*31.+plantWind.z);}
mat3 leafRotation(){float a=leafAngle(),s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
`;

export const applyFoliageWind = (
  material: Material,
  uniforms: WindUniforms,
  leaf: boolean,
  surface: boolean,
) => {
  material.customProgramCacheKey = () => `school-foliage-v2-${leaf}-${surface}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>\n${FOLIAGE_WIND_GLSL}\n${leaf ? LEAF_GLSL : ""}\n${leaf && surface ? "varying vec3 vLeafWorldNormal;" : ""}`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\n${leaf ? "transformed=leafAnchor+leafRotation()*(transformed-leafAnchor);" : ""}\ntransformed=foliageBend(transformed);`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>\n${leaf ? "objectNormal=leafRotation()*objectNormal;" : ""}\nobjectNormal.y-=dot(objectNormal.xz,plantWind.xy)*2.*clamp(position.y,0.,1.)*foliageSway();\n${leaf && surface ? `vLeafWorldNormal=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);` : ""}`,
    );
    if (leaf && surface) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vLeafWorldNormal;\nuniform vec3 uFoliageSun;\nuniform float uFoliageSunPower;",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        float foliageBacklight=max(0.,dot(-normalize(vLeafWorldNormal)*(gl_FrontFacing?1.:-1.),uFoliageSun));
        reflectedLight.directDiffuse+=diffuseColor.rgb*uFoliageSunPower*.13*pow(foliageBacklight,2.);
      `,
      );
    }
  };
};
