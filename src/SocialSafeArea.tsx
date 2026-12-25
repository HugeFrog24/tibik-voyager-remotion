import { AbsoluteFill } from "remotion";

/** Existing Voyager editorial guides, not platform-certified UI guarantees. */

export const SocialSafeArea = () => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      color: "#ffbd68",
      font: "20px Consolas, monospace",
    }}
  >
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "14%",
        background: "rgba(255,118,35,.18)",
        borderBottom: "2px dashed #ffbd68",
      }}
    />
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: "35%",
        background: "rgba(255,118,35,.18)",
        borderTop: "2px dashed #ffbd68",
      }}
    />
    <div
      style={{
        position: "absolute",
        top: "14%",
        bottom: "35%",
        left: 0,
        width: "6%",
        background: "rgba(255,118,35,.18)",
        borderRight: "2px dashed #ffbd68",
      }}
    />
    <div
      style={{
        position: "absolute",
        top: "14%",
        bottom: "35%",
        right: 0,
        width: "6%",
        background: "rgba(255,118,35,.18)",
        borderLeft: "2px dashed #ffbd68",
      }}
    />
    <div style={{ position: "absolute", left: "7%", top: "12.6%" }}>
      UI SAFE AREA PREVIEW
    </div>
  </AbsoluteFill>
);
