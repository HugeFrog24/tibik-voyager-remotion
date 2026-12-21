import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Color, DataTexture, LinearFilter, Mesh, Quaternion, Raycaster, RGBAFormat, Vector3 } from "three";
import { Lensflare, LensflareElement } from "three/addons/objects/Lensflare.js";
import { clearOpticalRay, directionToOpticalSource, specularGlintStrength, type OpticalSource } from "./opticsMath";

// Matches the scene's warm key light. A future visible star can be added as a
// `kind: "star"` source and will produce both reflections and a direct flare.
export const OPTICAL_SOURCES: readonly OpticalSource[] = [
  { kind: "directional", direction: [-5, 8, 8], color: "#ffe5ae", strength: 1 },
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const makeFlareTexture = (streaks: boolean) => {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5 - size / 2) / (size / 2);
      const v = (y + 0.5 - size / 2) / (size / 2);
      const r2 = u * u + v * v;
      const halo = Math.exp(-r2 * (streaks ? 14 : 5));
      const horizontal = Math.exp(-v * v * 1700 - u * u * 4.5);
      const vertical = Math.exp(-u * u * 1700 - v * v * 4.5);
      const alpha = clamp01(streaks ? 0.42 * halo + 0.35 * horizontal + 0.15 * vertical : 0.45 * halo);
      const index = (y * size + x) * 4;
      pixels[index] = 255;
      pixels[index + 1] = 255;
      pixels[index + 2] = 255;
      pixels[index + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

const makeFlare = (halo: DataTexture, streak: DataTexture, star = false) => {
  const flare = new Lensflare();
  const elements = [
    new LensflareElement(halo, star ? 620 : 290, 0),
    new LensflareElement(streak, star ? 310 : 205, 0),
    new LensflareElement(halo, star ? 80 : 38, 0.36),
  ];
  elements.forEach((element) => flare.addElement(element));
  flare.visible = false;
  flare.name = "optical-flare";
  return { flare, elements };
};

const worldNormal = (face: Mesh) => {
  const rotation = face.getWorldQuaternion(new Quaternion());
  return new Vector3(0, 0, 1).applyQuaternion(rotation).normalize();
};

/** One strong glint at a time; all other highlights remain in the PBR material. */
export const OpticalFlares = ({ seconds, sources = OPTICAL_SOURCES }: { seconds: number; sources?: readonly OpticalSource[] }) => {
  const { camera, scene } = useThree();
  const { halo, streak, panelFlare, starFlare } = useMemo(() => {
    const haloTexture = makeFlareTexture(false);
    const streakTexture = makeFlareTexture(true);
    return {
      halo: haloTexture,
      streak: streakTexture,
      panelFlare: makeFlare(haloTexture, streakTexture),
      starFlare: makeFlare(haloTexture, streakTexture, true),
    };
  }, []);
  useEffect(() => () => {
    panelFlare.flare.dispose();
    starFlare.flare.dispose();
    halo.dispose();
    streak.dispose();
  }, [panelFlare, starFlare, halo, streak]);

  // The scene and camera are set by the other frame-driven components before
  // this layout effect; no animation clock or accumulated state is involved.
  useLayoutEffect(() => {
    camera.updateWorldMatrix(true, false);
    scene.updateWorldMatrix(true, true);
    const faces: Mesh[] = [];
    const blockers: Mesh[] = [];
    scene.traverse((object) => {
      if (!(object instanceof Mesh) || object.name === "optical-flare" || object.name === "galactic-sky" || object.name === "optical-star") return;
      if (object.name === "solar-face") faces.push(object);
      const material = object.material;
      if (!Array.isArray(material) && !material.transparent) blockers.push(object);
    });
    const cameraAt = camera.getWorldPosition(new Vector3());
    const raycaster = new Raycaster();
    const clearRay = (from: Vector3, toward: Vector3, length: number) =>
      clearOpticalRay(raycaster, from, toward, length, blockers);
    let winner: { point: Vector3; color: string; score: number } | null = null;
    for (const face of faces) {
      const normal = worldNormal(face);
      const point = face.localToWorld(new Vector3(0.13, 0.15, 0.08));
      const toCamera = cameraAt.clone().sub(point);
      const cameraDistance = toCamera.length();
      toCamera.normalize();
      if (normal.dot(toCamera) <= 0) continue;
      const clip = point.clone().project(camera);
      if (clip.z < -1 || clip.z > 1 || Math.abs(clip.x) > 1 || Math.abs(clip.y) > 1) continue;
      for (const source of sources) {
        const toLight = directionToOpticalSource(source, point);
        const score = source.strength * specularGlintStrength(normal, toLight, toCamera);
        if (score < 0.09 || (winner && score <= winner.score)) continue;
        const from = point.clone().addScaledVector(normal, 0.05);
        if (!clearRay(from, toCamera, cameraDistance - 0.1)) continue;
        const lightDistance = source.kind === "star" ? new Vector3(...source.position).distanceTo(from) - 0.1 : 180;
        if (!clearRay(from, toLight, lightDistance)) continue;
        winner = { point, color: source.color, score };
      }
    }
    panelFlare.flare.visible = winner !== null;
    if (winner) {
      panelFlare.flare.position.copy(winner.point);
      panelFlare.elements.forEach((element, index) => {
        element.color.copy(new Color(winner.color)).multiplyScalar(winner.score * (index === 2 ? 0.45 : 1));
      });
    }

    // A visible nearby star can be added to `sources` without changing the
    // panel logic. Its direct flare uses the same camera occlusion ray.
    const star = sources.find((source) => source.kind === "star");
    starFlare.flare.visible = false;
    if (star?.kind === "star") {
      const starAt = new Vector3(...star.position);
      // Place the artifact just in front of the future star mesh, not at its
      // hidden center. Tag that mesh `optical-star` to exclude its own ray hit.
      const visibleSurface = starAt.clone().add(cameraAt.clone().sub(starAt).normalize().multiplyScalar((star.radius ?? 0.6) + 0.06));
      const clip = visibleSurface.clone().project(camera);
      const towardStar = visibleSurface.clone().sub(cameraAt);
      const distance = towardStar.length();
      if (clip.z >= -1 && clip.z <= 1 && Math.abs(clip.x) <= 1 && Math.abs(clip.y) <= 1
        && clearRay(cameraAt, towardStar.normalize(), distance - 0.1)) {
        starFlare.flare.position.copy(visibleSurface);
        starFlare.elements.forEach((element, index) => {
          element.color.copy(new Color(star.color)).multiplyScalar(star.strength * (index === 0 ? 0.30 : index === 1 ? 0.36 : 0.16));
        });
        starFlare.flare.visible = true;
      }
    }
  }, [camera, scene, sources, panelFlare, starFlare, seconds]);

  return <>
    <primitive object={panelFlare.flare} />
    <primitive object={starFlare.flare} />
  </>;
};
