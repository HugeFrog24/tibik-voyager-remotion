import { drumImpactPuffs } from "./drumImpactLayout";
export const DrumImpactPuffs = ({ seconds }: { seconds: number }) => (
  <group name="Faint drum-impact wisps">
    {drumImpactPuffs(seconds).map((p) => (
      <mesh key={p.key} position={p.position} scale={p.radius} renderOrder={4}>
        <sphereGeometry args={[1, 16, 12]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={{ alpha: { value: p.opacity } }}
          vertexShader={`varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-p.xyz;gl_Position=projectionMatrix*p;}`}
          fragmentShader={`uniform float alpha;varying vec3 n;varying vec3 v;void main(){float a=pow(max(0.,dot(normalize(n),normalize(v))),1.8);gl_FragColor=vec4(.91,.89,.82,alpha*a);}`}
        />
      </mesh>
    ))}
  </group>
);
