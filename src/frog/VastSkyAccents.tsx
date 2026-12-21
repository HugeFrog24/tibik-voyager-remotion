import { useVideoConfig } from "remotion";

export type VastSpaceDesign = "quiet-void" | "remote-galaxy" | "stellar-drift";

const galaxyDots = Array.from({ length: 460 }, (_, index) => {
  const noise = (value: number) => {
    const n = Math.sin(value * 12.9898) * 43758.5453;
    return n - Math.floor(n);
  };
  const radius = Math.pow(noise(index * 3 + 1), .78);
  const arm = index % 2;
  const angle = arm * Math.PI + radius * Math.PI * 3.2 + (noise(index * 3 + 2) - .5) * 1.15;
  return {
    x: Math.cos(angle) * radius * 134 + (noise(index * 5 + 6) - .5) * 24,
    y: Math.sin(angle) * radius * 57 + (noise(index * 7 + 4) - .5) * 13,
    r: .4 + noise(index * 11 + 3) * 1.1,
    opacity: .14 + noise(index * 13 + 5) * .54,
    color: index % 7 === 0 ? "#ffd4aa" : index % 3 === 0 ? "#d8dcff" : "#9ebeea",
  };
});

const RemoteGalaxy = ({ x, y, scale = 1, rotation = -18, opacity = 1 }: {
  x: number; y: number; scale?: number; rotation?: number; opacity?: number;
}) => <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`} opacity={opacity}>
  <ellipse rx="168" ry="78" fill="#7e9bc9" opacity=".20" filter="url(#galaxy-blur)" />
  <ellipse rx="106" ry="34" fill="#a7bce3" opacity=".13" filter="url(#galaxy-blur)" />
  <ellipse rx="42" ry="19" fill="#ffdfb8" opacity=".36" filter="url(#galaxy-blur)" />
  <ellipse rx="10" ry="5" fill="#fff1d9" opacity=".5" filter="url(#galaxy-blur)" />
  {galaxyDots.map((dot, index) => <circle key={index} cx={dot.x} cy={dot.y} r={dot.r} fill={dot.color} opacity={dot.opacity} />)}
  <ellipse rx="108" ry="4" fill="#030b15" opacity=".33" />
</g>;

export const VastSkyAccents = ({ design }: { design: VastSpaceDesign }) => {
  const { width, height } = useVideoConfig();
  const wide = width > height;
  const remote = wide ? [width * .75, height * .27] : [width * .713, height * .193];
  const first = wide ? [width * .18, height * .25] : [width * .179, height * .232];
  const second = wide ? [width * .79, height * .72] : [width * .77, height * .672];
  const star = wide ? [width * .78, height * .20] : [width * .773, height * .191];
  return <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen" }}>
  <defs>
    <filter id="galaxy-blur"><feGaussianBlur stdDeviation="17" /></filter>
    <radialGradient id="distant-star"><stop stopColor="#fff9e7" stopOpacity=".72" /><stop offset=".07" stopColor="#ffe9b8" stopOpacity=".4" /><stop offset=".35" stopColor="#b0c9ed" stopOpacity=".12" /><stop offset="1" stopColor="#92b9ef" stopOpacity="0" /></radialGradient>
  </defs>
  {design === "remote-galaxy" ? <RemoteGalaxy x={remote[0]} y={remote[1]} opacity={.88} /> : null}
  {design === "stellar-drift" ? <>
    <RemoteGalaxy x={first[0]} y={first[1]} scale={.65} rotation={30} opacity={.55} />
    <RemoteGalaxy x={second[0]} y={second[1]} scale={.44} rotation={-52} opacity={.45} />
    <circle cx={star[0]} cy={star[1]} r="130" fill="url(#distant-star)" />
    <circle cx={star[0]} cy={star[1]} r="2" fill="#fff5da" opacity=".9" />
  </> : null}
</svg>;
};
