import { useLayoutEffect, useMemo } from "react";
import { EffectComposer } from "@react-three/postprocessing";
import { Effect } from "postprocessing";
import { Uniform, UnsignedByteType } from "three";
import { useCurrentFrame } from "remotion";

/** Frame-seeded tape artifacts. The sampled color offsets are deliberately horizontal. */
const tapeFragment = `
uniform float tapeFrame;

float tapeHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float frame = tapeFrame;
  vec2 pixel = 1.0 / resolution;
  float row = floor(uv.y * resolution.y);
  float lineBlock = floor(row / 19.0);
  float slowFrame = floor(frame / 3.0);

  // Tape tracking mostly holds, then a short group of lines slips sideways.
  float trackingGate = step(0.935, tapeHash(vec2(lineBlock, slowFrame * 0.41)));
  float trackingWobble = sin(row * 0.055 + frame * 0.21) * 0.55 * pixel.x;
  float trackingShift = trackingGate * (2.0 + 5.0 * tapeHash(vec2(lineBlock + 9.0, slowFrame))) * pixel.x;
  float rollingLine = fract(frame * 0.017 + 0.13);
  float rollingBand = 1.0 - smoothstep(0.0, 0.024, abs(uv.y - rollingLine));
  float headSwitch = 1.0 - smoothstep(0.015, 0.055, uv.y);
  vec2 sampleUv = vec2(clamp(uv.x + trackingWobble + trackingShift + rollingBand * 1.7 * pixel.x + headSwitch * sin(row * 1.9 + frame) * 3.5 * pixel.x, 0.0, 1.0), uv.y);

  // Chroma is softer and less aligned than luma on a recorded tape.
  vec3 center = texture2D(inputBuffer, sampleUv).rgb;
  vec3 soft = (texture2D(inputBuffer, sampleUv - vec2(1.0 * pixel.x, 0.0)).rgb
    + texture2D(inputBuffer, sampleUv + vec2(1.0 * pixel.x, 0.0)).rgb) * 0.5;
  vec3 separated = vec3(
    texture2D(inputBuffer, sampleUv + vec2(2.4 * pixel.x, 0.0)).r,
    center.g,
    texture2D(inputBuffer, sampleUv - vec2(2.8 * pixel.x, 0.0)).b
  );
  vec3 color = mix(center, soft, 0.31);
  color = mix(color, separated, 0.55);
  float luminance = dot(color, vec3(0.299, 0.587, 0.114));
  color = mix(vec3(luminance), color, 0.91);

  float grain = tapeHash(floor(uv * resolution) + vec2(frame * 13.0, frame * 7.0)) - 0.5;
  float chromaGrain = tapeHash(vec2(floor(uv.x * resolution.x / 3.0) + frame * 5.0, lineBlock)) - 0.5;
  color += vec3(grain * 0.065 + chromaGrain * 0.012, grain * 0.049, grain * 0.058 - chromaGrain * 0.013);
  color *= 0.984 - 0.019 * sin(row * 3.14159265);

  // Fleeting oxide dropouts and the characteristic noisy switching strip.
  float dropoutSeed = tapeHash(vec2(floor(frame / 37.0), 71.0));
  float dropoutY = tapeHash(vec2(floor(frame / 37.0), 17.0));
  float dropoutFrame = 1.0 - step(2.0, mod(frame, 37.0));
  float dropout = dropoutFrame * step(0.56, dropoutSeed)
    * (1.0 - smoothstep(0.0, 2.2 * pixel.y, abs(uv.y - dropoutY)))
    * step(0.18, uv.x) * (1.0 - step(0.86, uv.x));
  color = mix(color, vec3(0.79, 0.85, 0.82), dropout * 0.43);
  color += headSwitch * (grain * 0.18 + chromaGrain * 0.08);
  color = mix(color, color * 0.65, rollingBand * 0.23);
  // The composer reads the scene's linear buffer; restore the deep-space
  // contrast after its output conversion before introducing tape fading.
  color = pow(max(color, vec3(0.0)), vec3(1.7));

  outputColor = vec4(clamp(color, 0.0, 1.0), inputColor.a);
}
`;

class VhsTapeEffect extends Effect {
  constructor() {
    super("VhsTapeEffect", tapeFragment, {
      uniforms: new Map([["tapeFrame", new Uniform(0)]]),
    });
  }
}

/** Runs only for the camera's recorded point of view. */
export const VhsTapeTreatment = () => {
  const frame = useCurrentFrame();
  const effect = useMemo(() => new VhsTapeEffect(), []);
  useLayoutEffect(() => {
    const frameUniform = effect.uniforms.get("tapeFrame");
    if (frameUniform) frameUniform.value = frame;
  }, [effect, frame]);

  return <EffectComposer multisampling={0} enableNormalPass={false} frameBufferType={UnsignedByteType}>
    <primitive object={effect} dispose={null} />
  </EffectComposer>;
};
