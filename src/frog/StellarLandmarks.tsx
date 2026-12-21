import { useEffect, useMemo } from "react";
import { AdditiveBlending, Color, DataTexture, LinearFilter, RGBAFormat } from "three";
import { STARS_BY_PASS, type StarSpec } from "./flightPath";

const starVertex = `
  varying vec3 vSurface;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vSurface = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const starFragment = `
  uniform vec3 uColor;
  uniform float uBrightness;
  varying vec3 vSurface;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float granules = sin(vSurface.x * 17.0 + sin(vSurface.y * 11.0))
      * sin(vSurface.y * 19.0 + vSurface.z * 7.0)
      * sin(vSurface.z * 13.0 - vSurface.x * 5.0);
    float slow = sin(vSurface.x * 6.0 + vSurface.y * 4.0) * sin(vSurface.z * 8.0);
    float limb = max(0.0, dot(normalize(vNormal), normalize(vView)));
    float radiance = (0.88 + 0.055 * granules + 0.065 * slow) * (0.68 + 0.32 * pow(limb, 0.45));
    float softEdge = smoothstep(0.02, 0.42, limb);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.72) * radiance * (0.90 + 0.16 * uBrightness), softEdge);
  }
`;

const makeHalo = () => {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5 - size / 2) / (size / 2);
      const v = (y + 0.5 - size / 2) / (size / 2);
      const radius = Math.hypot(u, v);
      const glow = Math.exp(-radius * radius * 5) * (1 - Math.min(1, radius));
      const index = (y * size + x) * 4;
      pixels[index] = 255;
      pixels[index + 1] = 255;
      pixels[index + 2] = 255;
      pixels[index + 3] = Math.round(Math.min(1, glow * 0.90) * 255);
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

const Star = ({ star, halo }: { star: StarSpec; halo: DataTexture }) => {
  const uniforms = useMemo(() => ({
    uColor: { value: new Color(star.color) },
    uBrightness: { value: star.brightness },
  }), [star]);
  return <group position={star.center}>
    <sprite scale={[star.haloSize, star.haloSize, 1]}>
      <spriteMaterial map={halo} color={star.color} transparent opacity={Math.min(0.7, star.brightness * 0.56)} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </sprite>
    <sprite scale={[star.haloSize * 0.37, star.haloSize * 0.37, 1]}>
      <spriteMaterial map={halo} color={star.color} transparent opacity={Math.min(0.43, star.brightness * 0.34)} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </sprite>
    <mesh name="optical-star">
      <sphereGeometry args={[star.radius, 24, 16]} />
      <shaderMaterial vertexShader={starVertex} fragmentShader={starFragment} uniforms={uniforms} transparent depthWrite={false} toneMapped={false} />
    </mesh>
    <pointLight color={star.color} intensity={star.brightness * 8500} distance={270} decay={2} />
  </group>;
};

/** Local 3D stellar volumes; the small background stars remain in the sky layers. */
export const StellarLandmarks = ({ passIndex }: { passIndex: number }) => {
  const halo = useMemo(makeHalo, []);
  useEffect(() => () => halo.dispose(), [halo]);
  return <>
    {STARS_BY_PASS[passIndex].map((star) => <Star key={star.kind} star={star} halo={halo} />)}
  </>;
};
