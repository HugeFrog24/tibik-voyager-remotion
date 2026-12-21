import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { PASS_DURATION, POV_PASS } from "./flightPath";

const cyan = "#70f6ff";
const mint = "#a4ffd4";
const amber = "#f6cf83";
const panel: CSSProperties = {
  background: "linear-gradient(135deg, rgba(2,20,35,.78), rgba(1,10,23,.46))",
  border: "1px solid rgba(112,246,255,.55)",
  boxShadow: "0 0 18px rgba(32,222,255,.16), inset 0 0 20px rgba(32,222,255,.07)",
};

const stream = [
  "OPTICAL STREAM / FRAME SYNC",
  "NAV.SOLUTION = INERTIAL",
  "RANGE SCAN 7B:0F:8A:91",
  "UPLINK 8.420 GHz / LOCKED",
  "PARALLAX SOLVER CONVERGED",
  "RX BUFFER 0xE42A / 0xF200",
  "STARFIELD MAP 2048 NODES",
  "BUS-01 TELEMETRY VERIFIED",
  "VECTOR GAIN +03.72 dB",
  "DSN HANDSHAKE / VERIFIED",
];

const graph = (seconds: number) => Array.from({ length: 60 }, (_, index) => {
  const y = 52 - 15 * Math.sin(index * .29 - seconds * 4.2)
    - 7 * Math.sin(index * .91 + seconds * 1.8);
  return `${index === 0 ? "M" : "L"}${(index * 5).toFixed(1)},${y.toFixed(1)}`;
}).join(" ");

/** A phone-first recorded feed: data stays in the margins around the world. */
export const PortraitCameraHUD = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const seconds = Math.max(0, frame / fps - POV_PASS * PASS_DURATION);
  const opacity = Math.min(1, seconds / .30, Math.max(0, (PASS_DURATION - seconds) / .25));
  const unit = width / 1080;
  const recOn = (seconds + .18) % 1.25 < .94;
  const scroll = Math.floor(seconds * 3.2);
  const label: CSSProperties = { fontSize: 32 * unit, fontWeight: 700, letterSpacing: ".10em", textShadow: `0 0 ${8 * unit}px ${cyan}` };
  const sub: CSSProperties = { fontSize: 23 * unit, letterSpacing: ".04em", color: mint };

  return <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", opacity, color: cyan, fontFamily: "Consolas, 'Courier New', monospace" }}>
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 30%, rgba(0,12,25,.22) 70%, rgba(0,7,18,.74) 100%)" }} />
    <div style={{ position: "absolute", inset: 0, opacity: .14, background: `repeating-linear-gradient(0deg, transparent 0px, transparent ${8 * unit}px, rgba(90,237,255,.3) ${9 * unit}px)` }} />
    <div style={{ position: "absolute", top: `${seconds * 127 % 1920 / 19.2}%`, left: 0, width: "100%", height: 2 * unit, opacity: .18, background: cyan, boxShadow: `0 0 ${20 * unit}px ${4 * unit}px #30dfff` }} />

    <svg viewBox="0 0 1080 1920" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <path d="M34 170V34H170 M910 34H1046V170 M34 1750V1886H170 M910 1886H1046V1750" fill="none" stroke={cyan} strokeWidth="3" style={{ filter: "drop-shadow(0 0 8px #42e7ff)" }} />
      <path d="M365 960H432 M648 960H715 M540 784V850 M540 1070V1136" fill="none" stroke={cyan} strokeWidth="2" opacity=".8" />
      <circle cx="540" cy="960" r="100" fill="none" stroke={cyan} strokeWidth="2" strokeDasharray="62 28 11 28" opacity=".64" style={{ rotate: `${seconds * 3}deg`, transformOrigin: "540px 960px" }} />
      <circle cx="540" cy="960" r="8" fill="none" stroke={mint} strokeWidth="2" />
      <circle cx="540" cy="960" r="2" fill={mint} />
    </svg>

    <div style={{ position: "absolute", top: "15.2%", left: "6%", right: "6%", borderBottom: `1px solid ${cyan}`, paddingBottom: 13 * unit }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", ...label }}><span style={{ color: mint }}>TIBIK // VOYAGER</span><span style={{ color: recOn ? "#ff6057" : "#6e2929", textShadow: recOn ? "0 0 15px #ff2c22" : "none" }}>● REC</span></div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 * unit, ...sub }}><span>CAM 01 · OPTICAL FEED</span><span>T+{(POV_PASS * PASS_DURATION + seconds).toFixed(2)} S</span></div>
    </div>

    <div style={{ position: "absolute", left: "6%", top: "20.8%", width: "55%", height: "14.5%", padding: 18 * unit, boxSizing: "border-box", ...panel }}>
      <div style={label}>// SYSTEM STREAM</div>
      <div style={{ marginTop: 13 * unit, ...sub, lineHeight: `${28 * unit}px`, overflow: "hidden", height: "76%" }}>
        {Array.from({ length: 6 }, (_, index) => <div key={index} style={{ opacity: .55 + .45 * ((index * 3) % 7) / 7, whiteSpace: "nowrap" }}><span style={{ color: amber }}>{(0x7e30 + (scroll + index) * 17).toString(16).toUpperCase()}</span> {stream[(scroll + index) % stream.length]}</div>)}
      </div>
    </div>

    <div style={{ position: "absolute", left: "6%", bottom: "11.4%", width: "55%", height: "17.2%", padding: 18 * unit, boxSizing: "border-box", ...panel }}>
      <div style={label}>SIGNAL RETURN // LIVE</div>
      <svg viewBox="0 0 300 110" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "41%", marginTop: 16 * unit, borderBottom: "1px solid rgba(112,246,255,.4)" }}>
        {[20, 50, 80].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke={cyan} opacity=".16" />)}
        <path d={graph(seconds)} fill="none" stroke={cyan} strokeWidth="2.5" style={{ filter: "drop-shadow(0 0 5px #5feaff)" }} />
        <line x1={(seconds * 60) % 300} x2={(seconds * 60) % 300} y1="0" y2="110" stroke={amber} opacity=".75" />
      </svg>
      <div style={{ marginTop: 17 * unit, ...sub, display: "flex", justifyContent: "space-between" }}><span>8.420 GHz</span><span>PKT {Math.floor(12840 + seconds * 143)}</span></div>
      <div style={{ marginTop: 9 * unit, ...sub, fontSize: 15 * unit }}>INERTIAL NAVIGATION · OPEN SPACE</div>
    </div>

    <div style={{ position: "absolute", right: "6%", top: "20.8%", width: "30%", height: "14.5%", padding: 16 * unit, boxSizing: "border-box", ...panel }}>
      <div style={{ ...label, fontSize: 26 * unit }}>GALACTIC MAP</div>
      <svg viewBox="0 0 240 240" style={{ display: "block", width: "100%", height: "72%", marginTop: 7 * unit }}>
        <defs><radialGradient id="mapGlow"><stop stopColor="#6ddcf6" stopOpacity=".33" /><stop offset="1" stopColor="#6ddcf6" stopOpacity="0" /></radialGradient></defs>
        <circle cx="120" cy="120" r="108" fill="rgba(0,12,25,.68)" stroke={cyan} strokeWidth="1.5" />
        <circle cx="120" cy="120" r="76" fill="none" stroke={cyan} strokeOpacity=".34" strokeDasharray="4 6" />
        <circle cx="120" cy="120" r="39" fill="none" stroke={cyan} strokeOpacity=".23" />
        <path d="M21 151 Q72 99 118 130 T221 76" fill="none" stroke="#9db9fb" strokeWidth="17" opacity=".13" />
        <path d="M21 151 Q72 99 118 130 T221 76" fill="none" stroke="#a4ffd4" strokeWidth="3" opacity=".3" />
        {[[-65,-29],[78,-41],[49,59],[-31,78],[-83,27],[63,16]].map(([x,y], index) => <circle key={index} cx={120+x} cy={120+y} r={index % 2 ? 2 : 3} fill={index % 2 ? amber : mint} opacity=".8" />)}
        <path d={`M120 120L${(120 + 74 * Math.sin(seconds * .08)).toFixed(1)} ${(120 - 74 * Math.cos(seconds * .08)).toFixed(1)}`} stroke={mint} strokeWidth="2" opacity=".65" />
        <path d="M120 108L112 129H128Z" fill={mint} style={{ filter: "drop-shadow(0 0 5px #a4ffd4)" }} />
        <circle cx="170" cy="73" r="21" fill="url(#mapGlow)" />
        <circle cx="170" cy="73" r="4" fill={amber} />
      </svg>
      <div style={{ ...sub, fontSize: 20 * unit, textAlign: "center" }}>FORWARD / GALACTIC PLANE</div>
    </div>

    <div style={{ position: "absolute", left: "6%", right: "6%", bottom: "4.3%", borderTop: `1px solid ${cyan}`, paddingTop: 11 * unit, display: "flex", justifyContent: "space-between", ...sub }}><span>CAM 01 / FORWARD</span><span>TRACKING: ACTIVE</span><span>{String(frame % fps | 0).padStart(2, "0")} F</span></div>
  </div>;
};
