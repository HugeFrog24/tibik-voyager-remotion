import {
  Euler,
  Matrix4,
  MeshPhysicalMaterial,
  ShaderChunk,
  Vector3,
  type MeshStandardMaterial,
} from "three";
import { transitPlacement, TRANSIT_PARKING } from "./fordTransitLayout.ts";
import {
  TRANSIT_WINDSHIELD,
  transitCabSide,
  transitPassengerDoor,
  transitRearWindow,
} from "./fordTransitGeometry.ts";
import { VEHICLE_GLASS_MATERIAL } from "./glassMaterials.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";

/** @internal Exposed to pane/seam regressions; runtime use is local to this module. */
export const transitGlassPanes = (data: NeighborhoodData) => {
  const p = transitPlacement(data),
    door = transitPassengerDoor();
  const world = new Matrix4()
    .makeTranslation(
      TRANSIT_PARKING.center[0],
      p.base,
      TRANSIT_PARKING.center[1],
    )
    .multiply(new Matrix4().makeRotationY(TRANSIT_PARKING.yaw))
    .multiply(
      new Matrix4().makeRotationFromEuler(new Euler(p.pitch, 0, p.roll)),
    );
  return [
    TRANSIT_WINDSHIELD,
    transitCabSide(-1),
    transitCabSide(1),
    door.glass,
    door.rearGlass,
    transitRearWindow(-1),
    transitRearWindow(1),
  ].map((pane) => pane.map((p) => new Vector3(...p).applyMatrix4(world)));
};

/** Analytic light-ray/pane intersections on the actual pavement receiver.
 * Modulates ONLY directional direct light; opaque PCF shadows and sky fill
 * retain their existing contribution. Seven exact transformed panes, no decals,
 * stochastic holes, per-frame RNG, artificial floor lift or opaque glass.
 * Opaque aperture returns and two-sided BODY shadows close real leaks; this
 * receiver only approximates transmitted direct energy where light is unblocked. */
export const applyTransitGlassShadow = (
  shader: Pick<
    Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],
    "uniforms" | "vertexShader" | "fragmentShader"
  >,
  data: NeighborhoodData,
) => {
  const panes = transitGlassPanes(data),
    m = new MeshPhysicalMaterial(VEHICLE_GLASS_MATERIAL);
  shader.uniforms.transitPaneVertices = {
    value: panes.flatMap((p) =>
      Array.from({ length: 8 }, (_, k) => p[Math.min(k, p.length - 1)]),
    ),
  };
  shader.uniforms.transitPaneCounts = { value: panes.map((p) => p.length) };
  shader.uniforms.transitGlassTint = { value: m.color.clone() };
  shader.uniforms.transitGlassAbsorption = {
    value: m.attenuationColor.clone(),
  };
  shader.uniforms.transitGlassOptics = {
    value: [m.ior, m.thickness, m.attenuationDistance, m.transmission],
  };
  m.dispose();
  shader.vertexShader =
    "varying vec3 vGlassReceiverWorld;\n" +
    shader.vertexShader.replace(
      "#include <worldpos_vertex>",
      "#include <worldpos_vertex>\n vGlassReceiverWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
    );
  shader.fragmentShader =
    `
    varying vec3 vGlassReceiverWorld;
    uniform vec3 transitPaneVertices[56]; uniform int transitPaneCounts[7];
    uniform vec3 transitGlassTint; uniform vec3 transitGlassAbsorption; uniform vec4 transitGlassOptics;
    float paneEdge(vec3 a, vec3 b, vec3 hit, vec3 n) { return dot(cross(b-a,hit-a),n)/length(b-a); }
    vec3 transitSunTransmission(vec3 origin, vec3 ray) {
      vec3 energy = vec3(1.0);
      if (distance(origin.xz, vec2(-4.4,17.5)) > 40.0 || ray.y <= .001) return energy;
      for (int j=0; j<7; j++) {
        vec3 a=transitPaneVertices[j*8],b=transitPaneVertices[j*8+1],c=transitPaneVertices[j*8+2];
        vec3 n=normalize(cross(b-a,c-a)); float denominator=dot(ray,n);
        if (abs(denominator)<.00001) continue;
        float t=dot(a-origin,n)/denominator;
        if (t<=0.0 || t>80.0) continue;
        vec3 hit=origin+ray*t;
        float edge=1e10;
        for(int k=0;k<8;k++) {
          if(k>=transitPaneCounts[j]) break;
          vec3 from=transitPaneVertices[j*8+k], to=transitPaneVertices[j*8+((k+1)%transitPaneCounts[j])];
          edge=min(edge,paneEdge(from,to,hit,n));
        }
        float softness=max(.005,t*.00465);
        float coverage=smoothstep(-softness,softness,edge);
        float cosI=clamp(abs(denominator),.001,1.0);
        float ior=transitGlassOptics.x;
        float r0=pow((ior-1.0)/(ior+1.0),2.0);
        float reflectance=r0+(1.0-r0)*pow(1.0-cosI,5.0);
        float cosT=sqrt(1.0-(1.0-cosI*cosI)/(ior*ior));
        vec3 transmission=transitGlassOptics.w*pow(1.0-reflectance,2.0)*transitGlassTint*pow(max(transitGlassAbsorption,vec3(.000001)),vec3(transitGlassOptics.y/(cosT*transitGlassOptics.z)));
        energy *= mix(vec3(1.0),transmission,coverage);
      }
      return energy;
    }
  ` + shader.fragmentShader;
  let lights = ShaderChunk.lights_fragment_begin;
  for (const call of [
    "getDirectionalLightInfo( directionalLight, directLight );",
    "getSunLightInfo( sunLight, directLight );",
  ])
    lights = lights.replace(
      call,
      call +
        "\n directLight.color *= transitSunTransmission(vGlassReceiverWorld, inverseTransformDirection(directLight.direction, viewMatrix));",
    );
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_fragment_begin>",
    lights,
  );
};
