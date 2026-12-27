import { useLayoutEffect, useMemo, useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import {
  Color,
  DirectionalLight,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NearestFilter,
  NoBlending,
  NoColorSpace,
  NoToneMapping,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  Uniform,
  Vector2,
  Vector3,
  WebGLArrayRenderTarget,
  FloatType,
} from "three";
import {
  architecturalOpaqueCasters,
  architecturalTransmissionMeshes,
  prepareArchitecturalSun,
  reapplyOpticalReceiver,
  type OpticalMaterialHook,
} from "./architecturalOptics";

/** @internal Shared with the architectural-optics render fixture. */
export const ARCHITECTURAL_OPTICAL_LAYERS = 16;
const MAP_SIZE = 1024;
const fragment = `
  #include <color_pars_fragment>
  varying vec3 vOpticalNormal;
  uniform highp sampler2DArray previousLayers; uniform float previousLayer; uniform vec2 inverseMapSize;
  uniform bool peel; uniform vec3 lightDirection;
  uniform vec3 tint; uniform vec3 absorption; uniform vec4 optics;
  void main() {
    float z=gl_FragCoord.z;
    if(peel && z<=texture(previousLayers,vec3(gl_FragCoord.xy*inverseMapSize,previousLayer)).a+0.00000012) discard;
    float c=clamp(abs(dot(normalize(vOpticalNormal),lightDirection)),.001,1.);
    float r0=pow((optics.x-1.)/(optics.x+1.),2.);
    float fresnel=r0+(1.-r0)*pow(1.-c,5.);
    float internalCosine=sqrt(1.-(1.-c*c)/(optics.x*optics.x));
    vec3 energy=optics.w*pow(1.-fresnel,2.)*tint*pow(max(absorption,vec3(.000001)),vec3(optics.y/(internalCosine*optics.z)));
    #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)
      energy*=vColor.rgb;
    #endif
    gl_FragColor=vec4(clamp(energy,vec3(0.),vec3(1.)),z);
  }`;
const vertex = `
  #include <common>
  #include <color_pars_vertex>
  varying vec3 vOpticalNormal;
  void main() {
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    vOpticalNormal=inverseTransformDirection(transformedNormal,viewMatrix);
    #include <begin_vertex>
    #include <color_vertex>
    #include <project_vertex>
  }`;

const patchReceiver = (
  shader: Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],
  uniforms: Record<string, Uniform>,
) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader =
    `
    uniform mat4 architecturalMatrix; uniform float architecturalNormalBias;
    varying vec4 vArchitecturalCoord;
  ` +
    shader.vertexShader.replace(
      "#include <shadowmap_vertex>",
      `
    #include <shadowmap_vertex>
    #ifdef USE_SHADOWMAP
      vec3 architecturalNormal=inverseTransformDirection(transformedNormal,viewMatrix);
      vArchitecturalCoord=architecturalMatrix*vec4(worldPosition.xyz+architecturalNormal*architecturalNormalBias,1.);
    #endif
  `,
    );

  const declarations =
    "uniform highp sampler2DArray architecturalLayers0; uniform highp sampler2DArray architecturalLayers1;";
  const sampleLayers = Array.from(
    { length: ARCHITECTURAL_OPTICAL_LAYERS },
    (_, i) =>
      `vec4 sample${i}=texture(architecturalLayers${i % 2},vec3(uv,${Math.floor(i / 2)}.)); energy*=mix(vec3(1.),sample${i}.rgb,step(sample${i}.a+.000001,z)*step(sample${i}.a,.999999));`,
  ).join("\n");
  shader.fragmentShader =
    `
    varying vec4 vArchitecturalCoord;
    uniform float architecturalDepthBias; uniform vec2 architecturalMapSize; uniform float architecturalReady;
    ${declarations}
    vec3 architecturalAt(vec2 uv, float z) { vec3 energy=vec3(1.);
      ${sampleLayers}
      return energy;
    }
    vec3 architecturalTransmission(vec4 q) {
      q.xyz/=q.w;
      if(architecturalReady<.5 || any(lessThan(q.xyz,vec3(0.))) || any(greaterThan(q.xyz,vec3(1.)))) return vec3(1.);
      vec2 pixel=q.xy*architecturalMapSize-.5, base=floor(pixel), f=fract(pixel);
      vec2 a=(base+.5)/architecturalMapSize, b=(base+1.5)/architecturalMapSize;
      return mix(mix(architecturalAt(a,q.z),architecturalAt(vec2(b.x,a.y),q.z),f.x),mix(architecturalAt(vec2(a.x,b.y),q.z),architecturalAt(b,q.z),f.x),f.y);
    }\n` + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_fragment_begin>",
    ShaderChunk.lights_fragment_begin,
  );
  shader.fragmentShader = shader.fragmentShader.replaceAll(
    "getDirectionalLightInfo( directionalLight, directLight );",
    `getDirectionalLightInfo( directionalLight, directLight );
    #if defined(USE_SHADOWMAP) && UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS
      if(receiveShadow) {
        vec4 architecturalCoord=vArchitecturalCoord;
        #ifdef USE_REVERSED_DEPTH_BUFFER
          architecturalCoord.z-=architecturalDepthBias*architecturalCoord.w;
        #else
          architecturalCoord.z+=architecturalDepthBias*architecturalCoord.w;
        #endif
        directLight.color*=architecturalTransmission(architecturalCoord);
      }
    #endif`,
  );
};

/** Opt-in pilot: deterministic thin-pane direct-sun attenuation, with ordinary
 * opaque shadow mapping retained. Sixteen depth-ordered transmissive layers; no
 * alpha hashing, accumulated samples, indirect GI or refractive caustics. */
export const useArchitecturalLightTransport = (
  enabled: boolean,
  audit = false,
  lightingKey?: string,
  hashes = false,
) => {
  const { gl, scene, camera } = useThree(),
    frame = useCurrentFrame();
  const resources = useMemo(() => {
    if (!enabled) return null;
    if (!gl.extensions.has("EXT_color_buffer_float"))
      throw Error(
        "Architectural optics requires WebGL2 EXT_color_buffer_float",
      );
    // Ping-pong arrays avoid framebuffer feedback. RGB carries linear energy;
    // float32 alpha carries unfiltered depth, retaining submillimetre ordering.
    // The extra peel is a diagnostic guard, not silently discarded geometry.
    const targets = Array.from({ length: 2 }, () => {
      const target = new WebGLArrayRenderTarget(
        MAP_SIZE,
        MAP_SIZE,
        Math.ceil((ARCHITECTURAL_OPTICAL_LAYERS + 1) / 2),
        {
          type: FloatType,
          minFilter: NearestFilter,
          magFilter: NearestFilter,
          depthBuffer: true,
        },
      );
      target.texture.colorSpace = NoColorSpace;
      return target;
    });
    const uniforms: Record<string, Uniform> = {
      architecturalMatrix: new Uniform(new Matrix4()),
      architecturalNormalBias: new Uniform(0),
      architecturalDepthBias: new Uniform(0),
      architecturalMapSize: new Uniform(new Vector2(MAP_SIZE, MAP_SIZE)),
      architecturalReady: new Uniform(0),
    };
    targets.forEach((t, i) => {
      uniforms[`architecturalLayers${i}`] = new Uniform(t.texture);
    });
    return {
      targets,
      uniforms,
      hooks: new Map<MeshStandardMaterial, OpticalMaterialHook>(),
      passMaterials: new Map<string, ShaderMaterial>(),
      glassCasters: new Map<Mesh, boolean>(),
      sides: new Map<
        MeshStandardMaterial,
        MeshStandardMaterial["shadowSide"]
      >(),
    };
  }, [enabled, gl]);
  useLayoutEffect(() => {
    if (!resources) return;
    scene.updateMatrixWorld(true);
    const lights: DirectionalLight[] = [];
    scene.traverseVisible((o) => {
      if (o instanceof DirectionalLight && o.castShadow && o.intensity > 0)
        lights.push(o);
    });
    if (!lights.length) {
      resources.uniforms.architecturalReady.value = 0;
      return;
    }
    if (lights.length !== 1)
      throw Error(
        `Architectural optics pilot needs one shadowed sun, got ${lights.length}`,
      );
    const light = lights[0];
    prepareArchitecturalSun(light);
    (resources.uniforms.architecturalMatrix.value as Matrix4).copy(
      light.shadow.matrix,
    );
    resources.uniforms.architecturalNormalBias.value = light.shadow.normalBias;
    resources.uniforms.architecturalDepthBias.value = light.shadow.bias;
    const direction = light
      .getWorldPosition(new Vector3())
      .sub(light.target.getWorldPosition(new Vector3()))
      .normalize();
    const transmitters = architecturalTransmissionMeshes(scene),
      pass = new Scene(),
      passMaterials: ShaderMaterial[] = [];
    for (const { mesh, material, side } of transmitters) {
      if (!resources.glassCasters.has(mesh))
        resources.glassCasters.set(mesh, mesh.castShadow);
      mesh.castShadow = false;
      let optical = resources.passMaterials.get(material.uuid + ":" + side);
      if (!optical) {
        optical = new ShaderMaterial({
          vertexShader: vertex,
          fragmentShader: fragment,
          side,
          vertexColors: material.vertexColors,
          blending: NoBlending,
          uniforms: {
            previousLayers: new Uniform(resources.targets[1].texture),
            previousLayer: new Uniform(0),
            inverseMapSize: new Uniform(
              new Vector2(1 / MAP_SIZE, 1 / MAP_SIZE),
            ),
            peel: new Uniform(false),
            lightDirection: new Uniform(direction),
            tint: new Uniform(material.color),
            absorption: new Uniform(material.attenuationColor),
            optics: new Uniform([
              material.ior,
              material.thickness,
              Number.isFinite(material.attenuationDistance) &&
              material.attenuationDistance > 0
                ? material.attenuationDistance
                : 1e20,
              material.transmission,
            ]),
          },
        });
        resources.passMaterials.set(material.uuid + ":" + side, optical);
      }
      // The material is reusable, the sun is not: every requested frame must
      // refresh the incident angle, including an out-of-order first seek.
      (optical.uniforms.lightDirection.value as Vector3).copy(direction);
      optical.uniforms.tint.value = material.color;
      optical.uniforms.absorption.value = material.attenuationColor;
      optical.uniforms.optics.value = [
        material.ior,
        material.thickness,
        Number.isFinite(material.attenuationDistance) &&
        material.attenuationDistance > 0
          ? material.attenuationDistance
          : 1e20,
        material.transmission,
      ];
      const copy =
        mesh instanceof InstancedMesh
          ? new InstancedMesh(mesh.geometry, optical, mesh.count)
          : new Mesh(mesh.geometry, optical);
      if (copy instanceof InstancedMesh && mesh instanceof InstancedMesh) {
        copy.instanceMatrix = mesh.instanceMatrix;
        copy.instanceColor = mesh.instanceColor;
      }
      copy.matrixAutoUpdate = false;
      copy.matrix.copy(mesh.matrixWorld);
      pass.add(copy);
      passMaterials.push(optical);
    }
    for (const { material } of architecturalOpaqueCasters(scene)) {
      if (!resources.sides.has(material))
        resources.sides.set(material, material.shadowSide);
      material.shadowSide = DoubleSide;
    }
    scene.traverseVisible((o) => {
      if (!(o instanceof Mesh) || !o.receiveShadow) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!(m instanceof MeshStandardMaterial)) continue;
        reapplyOpticalReceiver(m, resources.hooks, (shader) =>
          patchReceiver(shader, resources.uniforms),
        );
      }
    });
    const target = gl.getRenderTarget(),
      color = gl.getClearColor(new Color()),
      alpha = gl.getClearAlpha(),
      clear = gl.autoClear,
      mapping = gl.toneMapping,
      shadow = gl.shadowMap.autoUpdate;
    try {
      gl.autoClear = true;
      gl.toneMapping = NoToneMapping;
      gl.shadowMap.autoUpdate = false;
      // Both ping-pong samplers must have storage before either participates in
      // a program. The first peel binds its previous sampler even when disabled.
      resources.targets.forEach((t) => gl.initRenderTarget(t));
      gl.setClearColor(0xffffff, 1);
      for (let i = 0; i <= ARCHITECTURAL_OPTICAL_LAYERS; i++) {
        passMaterials.forEach((m) => {
          m.uniforms.peel.value = i > 0;
          m.uniforms.previousLayers.value =
            resources.targets[1 - (i % 2)].texture;
          m.uniforms.previousLayer.value = Math.floor(Math.max(0, i - 1) / 2);
        });
        gl.setRenderTarget(resources.targets[i % 2], Math.floor(i / 2));
        gl.clear(true, true, true);
        gl.render(pass, light.shadow.camera);
        if (hashes) {
          const pixels = new Float32Array(MAP_SIZE * MAP_SIZE * 4);
          gl.readRenderTargetPixels(
            resources.targets[i % 2],
            0,
            0,
            MAP_SIZE,
            MAP_SIZE,
            pixels,
          );
          const bits = new Uint32Array(pixels.buffer);
          let checksum = 2166136261;
          for (const n of bits)
            checksum = Math.imul(checksum ^ n, 16777619) >>> 0;
          console.log(
            "ARCHITECTURAL_ATLAS_STATE:" +
              JSON.stringify({
                frame,
                layer: i,
                checksum,
                ...(i === 0
                  ? {
                      projection:
                        light.shadow.camera.projectionMatrix.toArray(),
                      view: light.shadow.camera.matrixWorldInverse.toArray(),
                      shadow: light.shadow.matrix.toArray(),
                      direction: direction.toArray(),
                      mainCamera: camera.matrixWorld.toArray(),
                    }
                  : {}),
              }),
          );
        }
      }
      if (audit) {
        const pixels = new Float32Array(MAP_SIZE * MAP_SIZE * 4);
        gl.readRenderTargetPixels(
          resources.targets[0],
          0,
          0,
          MAP_SIZE,
          MAP_SIZE,
          pixels,
        );
        let overflowTexels = 0;
        for (let i = 3; i < pixels.length; i += 4)
          if (pixels[i] < 0.999999) overflowTexels++;
        console.log(
          "ARCHITECTURAL_OPTICAL_CAPACITY:" +
            JSON.stringify({
              frame,
              capacity: ARCHITECTURAL_OPTICAL_LAYERS,
              overflowTexels,
            }),
        );
      }
      resources.uniforms.architecturalReady.value = 1;
    } finally {
      gl.setRenderTarget(target);
      gl.setClearColor(color, alpha);
      gl.autoClear = clear;
      gl.toneMapping = mapping;
      gl.shadowMap.autoUpdate = shadow;
    }
    if (audit)
      console.log(
        "ARCHITECTURAL_OPTICS_AUDIT:" +
          JSON.stringify({
            frame,
            layers: ARCHITECTURAL_OPTICAL_LAYERS,
            resolution: MAP_SIZE,
            transmitterDraws: transmitters.length,
            receivers: resources.hooks.size,
            opaqueMaterials: resources.sides.size,
          }),
      );
  }, [gl, scene, camera, resources, frame, audit, lightingKey, hashes]);
  useEffect(
    () => () => {
      if (!resources) return;
      resources.targets.forEach((t) => t.dispose());
      resources.passMaterials.forEach((m) => m.dispose());
      for (const [m, original] of resources.hooks) {
        if (m.onBeforeCompile === original.patchedCompile)
          m.onBeforeCompile = original.compile;
        if (m.customProgramCacheKey === original.patchedKey)
          m.customProgramCacheKey = original.key;
        m.needsUpdate = true;
      }
      for (const [m, side] of resources.sides) m.shadowSide = side;
      for (const [mesh, cast] of resources.glassCasters) mesh.castShadow = cast;
    },
    [resources],
  );
};
