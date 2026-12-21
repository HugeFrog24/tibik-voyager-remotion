import { useCurrentFrame, useVideoConfig } from "remotion";

const random01 = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

/** Light artifacts above the telemetry, as if the full camera feed were on tape. */
export const VhsPlaybackOverlay = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const tapeRow = (frame * 13 + 73) % height;
  const dropout = frame % 37 < 2;
  const dropoutRow = ((Math.floor(frame / 37) * 317 + 211) % Math.floor(height * 0.72)) + height * 0.12;
  const headNoise = (frame * 29) % width;
  const switchingStreaks = Array.from({ length: 19 }, (_, index) => {
    const seed = frame * 23 + index * 17;
    return {
      left: `${random01(seed + 1) * 95}%`,
      bottom: `${random01(seed + 2) * 3.2}%`,
      width: `${2 + random01(seed + 3) * 13}%`,
      opacity: 0.06 + random01(seed + 4) * 0.20,
      color: random01(seed + 5) > 0.76 ? "#b3eced" : "#d8dcdd",
    };
  });

  return <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, opacity: 0.12, background: "repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0,0,0,.26) 4px)" }} />
    <div style={{ position: "absolute", top: tapeRow, width: "100%", height: 3, opacity: 0.12, background: "linear-gradient(to bottom, rgba(168,222,230,0), rgba(168,222,230,.65), rgba(13,16,30,.4))" }} />
    {dropout ? <div style={{ position: "absolute", top: dropoutRow, left: "12%", width: "69%", height: Math.max(1, height / 720), background: "#d8e6e2", opacity: 0.36, boxShadow: "0 1px 5px rgba(132,232,231,.45)" }} /> : null}
    <div style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "3.5%", background: "linear-gradient(to top, rgba(3,8,13,.28), transparent)" }} />
    {switchingStreaks.map((streak, index) => <div key={index} style={{ position: "absolute", height: Math.max(1, height / 720), background: streak.color, left: streak.left, bottom: streak.bottom, width: streak.width, opacity: streak.opacity, filter: "blur(.6px)" }} />)}
    <div style={{ position: "absolute", bottom: 0, left: headNoise - width * 0.22, width: "22%", height: "2.5%", background: "rgba(144,230,224,.13)", filter: "blur(3px)" }} />
  </div>;
};
