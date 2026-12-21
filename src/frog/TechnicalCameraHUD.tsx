import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { PASS_DURATION, POV_PASS } from "./flightPath";
import { PortraitCameraHUD } from "./PortraitCameraHUD";

const CYAN = "#70f6ff";
const MINT = "#a4ffd4";
const AMBER = "#f6cf83";
const codeLines = [
  "OPTICAL_STREAM >> FRAME_SYNC 0x7A4F",
  "NAV.SOLUTION = INERTIAL / LOCKED",
  "RANGE_SCAN [12] : 7B 0F 8A 91",
  "UPLINK :: CARRIER 8.420 GHz",
  "SPECTRAL.BANDPASS = NOMINAL",
  "PARALLAX_SOLVER [03] CONVERGED",
  "RX_BUFFER 0xE42A / 0xF200",
  "STARFIELD MAP :: 2048 NODES",
  "BUS-01 TELEMETRY CRC VERIFIED",
  "ATTITUDE QUATERNION UPDATED",
  "VECTOR GAIN +03.72 dB / STABLE",
  "DEEP SPACE NETWORK / HANDSHAKE",
  "PACKET ROUTE 63:8F:11:AF",
  "LIDAR RETURN .. NO OBSTRUCTION",
  "SOLAR ARRAY CURRENT 14.8 A",
  "FREQ DRIFT -0.0034 Hz / CAL",
];

const graphPath = (seconds: number, phase: number) => {
  const points: string[] = [];
  for (let index = 0; index <= 68; index++) {
    const x = index / 68 * 300;
    const signal = Math.sin(index * 0.30 - seconds * 4.5 + phase) * 13
      + Math.sin(index * 0.91 + seconds * 2.2 + phase) * 5
      + Math.sin(index * 0.08 + phase) * 9;
    points.push(`${index === 0 ? "M" : "L"}${x.toFixed(1)},${(48 - signal).toFixed(1)}`);
  }
  return points.join(" ");
};

const panel: CSSProperties = {
  background: "linear-gradient(135deg, rgba(2,20,35,.76), rgba(1,10,23,.46))",
  border: "1px solid rgba(112,246,255,.55)",
  boxShadow: "0 0 18px rgba(32,222,255,.16), inset 0 0 20px rgba(32,222,255,.07)",
  backdropFilter: "blur(2px)",
};

/** Diegetic feed graphics for the lens mounted on the frog's studio camera. */
const LandscapeCameraHUD = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const seconds = Math.max(0, frame / fps - POV_PASS * PASS_DURATION);
  const opacity = Math.min(1, seconds / 0.30, Math.max(0, (PASS_DURATION - seconds) / 0.25));
  const unit = width / 1920;
  const small = Math.max(10, 13 * unit);
  const medium = Math.max(12, 17 * unit);
  const rowHeight = 24 * unit;
  const scroll = seconds * 69 * unit;
  const codeOffset = Math.floor(scroll / rowHeight);
  const codeSlide = scroll % rowHeight;
  const recOn = (seconds + 0.18) % 1.25 < 0.94;
  const glow: CSSProperties = { textShadow: "0 0 8px rgba(112,246,255,.72)" };
  const label: CSSProperties = { fontSize: small, letterSpacing: "0.16em", fontWeight: 700, ...glow };
  const ticks = Array.from({ length: 22 }, (_, index) => {
    const value = 0.36 + 0.33 * Math.sin(index * 0.82 - seconds * 4.8)
      + 0.20 * Math.sin(index * 2.01 + seconds * 2.6);
    return Math.max(0.10, Math.min(0.95, value));
  });

  return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity, overflow: "hidden", color: CYAN, fontFamily: "Consolas, 'Courier New', monospace", fontSize: medium }}>
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 38%, rgba(0,12,25,.35) 77%, rgba(0,7,18,.75) 100%)" }} />
    <div style={{ position: "absolute", inset: 0, opacity: 0.17, background: "repeating-linear-gradient(0deg, transparent 0px, transparent 5px, rgba(90,237,255,.30) 6px)" }} />
    <div style={{ position: "absolute", top: `${seconds * 127 % height}px`, left: 0, width: "100%", height: 2, opacity: 0.20, background: CYAN, boxShadow: "0 0 20px 4px #30dfff" }} />

    <svg viewBox="0 0 1920 1080" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.86 }}>
      <path d="M35 155V35H155 M1765 35H1885V155 M35 925V1045H155 M1765 1045H1885V925" fill="none" stroke={CYAN} strokeWidth="3" style={{ filter: "drop-shadow(0 0 8px #42e7ff)" }} />
      <path d="M810 540H880 M1040 540H1110 M960 395V465 M960 615V685" fill="none" stroke={CYAN} strokeWidth="2" opacity=".8" />
      <circle cx="960" cy="540" r="81" fill="none" stroke={CYAN} strokeWidth="2" strokeDasharray="55 27 9 27" opacity=".75" style={{ rotate: `${seconds * 3}deg`, transformOrigin: "960px 540px" }} />
      <circle cx="960" cy="540" r="9" fill="none" stroke={MINT} strokeWidth="2" />
      <circle cx="960" cy="540" r="2" fill={MINT} />
      <path d="M690 540H785 M1135 540H1230" stroke={CYAN} strokeWidth="1" opacity=".45" />
    </svg>

    <div style={{ position: "absolute", left: "4.1%", top: "4.6%", width: "91.8%", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(112,246,255,.62)", paddingBottom: 13 * unit, ...glow }}>
      <div><span style={{ color: MINT, fontWeight: 800, letterSpacing: ".15em" }}>TIBIK // VOYAGER</span><span style={{ opacity: .7, marginLeft: 26 * unit, fontSize: small }}>OPTICAL UNIT 01 · LIVE FEED</span></div>
      <div style={{ display: "flex", gap: 29 * unit, alignItems: "center", fontSize: small }}>
        <span style={{ color: MINT }}>SYNC 99.8%</span>
        <span style={{ color: recOn ? "#ff564e" : "#6e2929", textShadow: recOn ? "0 0 15px #ff2c22" : "none", fontWeight: 800 }}>● REC</span>
        <span>T+{(POV_PASS * PASS_DURATION + seconds).toFixed(2)} S</span>
      </div>
    </div>

    <div style={{ position: "absolute", left: "4.2%", top: "17%", width: "22%", height: "36%", padding: 18 * unit, ...panel }}>
      <div style={label}>// SYSTEM STREAM</div>
      <div style={{ height: "82%", overflow: "hidden", marginTop: 13 * unit, color: MINT, fontSize: small, lineHeight: `${rowHeight}px`, whiteSpace: "nowrap", opacity: .84 }}>
        <div style={{ translate: `0 -${codeSlide}px` }}>
          {Array.from({ length: 15 }, (_, index) => <div key={index} style={{ opacity: .45 + .55 * ((index * 7) % 9) / 9 }}>
            <span style={{ color: AMBER }}>{(0x7e30 + (codeOffset + index) * 17).toString(16).toUpperCase()}</span> {codeLines[(codeOffset + index) % codeLines.length]}
          </div>)}
        </div>
      </div>
    </div>

    <div style={{ position: "absolute", left: "4.2%", bottom: "11.7%", width: "22%", height: "22%", padding: 17 * unit, ...panel }}>
      <div style={label}>TRANSMISSION SPECTROGRAM <span style={{ float: "right", color: AMBER }}>8.420 GHz</span></div>
      <svg viewBox="0 0 300 110" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "74%", marginTop: 10 * unit, background: "rgba(2,26,38,.68)" }}>
        {Array.from({ length: 30 }, (_, column) => Array.from({ length: 10 }, (_, row) => {
          const phase = column * .64 - seconds * 8.2;
          const ridge = 4.7 + 1.8 * Math.sin(phase * .34) + 1.1 * Math.sin(phase * .85);
          const strength = Math.max(0, 1 - Math.abs(row - ridge) / 4) * (.58 + .42 * Math.sin(phase + row * .7) ** 2);
          return <rect key={`${column}-${row}`} x={column * 10} y={row * 11} width="9" height="10" fill={strength > .55 ? AMBER : strength > .25 ? CYAN : "#176d9c"} opacity={Math.max(.15, strength)} />;
        }))}
        <line x1={(seconds * 53) % 300} x2={(seconds * 53) % 300} y1="0" y2="110" stroke={MINT} opacity=".8" />
      </svg>
    </div>

    <div style={{ position: "absolute", right: "4.2%", top: "17%", width: "22%", height: "27%", padding: 18 * unit, ...panel }}>
      <div style={label}>SIGNAL RETURN // LIVE</div>
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "68%", marginTop: 12 * unit, borderBottom: "1px solid rgba(112,246,255,.35)" }}>
        {[20, 50, 80].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke={CYAN} opacity=".14" />)}
        <path d={graphPath(seconds, 0)} fill="none" stroke={CYAN} strokeWidth="2.5" style={{ filter: "drop-shadow(0 0 5px #5feaff)" }} />
        <path d={graphPath(seconds, 2.3)} fill="none" stroke={MINT} strokeWidth="1" opacity=".65" />
        <line x1={(seconds * 64) % 300} x2={(seconds * 64) % 300} y1="0" y2="100" stroke={AMBER} strokeWidth="2" opacity=".75" />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: small, color: MINT }}><span>RX GAIN +{(3.2 + .6 * Math.sin(seconds * 1.7)).toFixed(2)} dB</span><span>PACKETS {Math.floor(12840 + seconds * 143)}</span></div>
    </div>

    <div style={{ position: "absolute", right: "4.2%", top: "47%", width: "22%", height: "25%", padding: 18 * unit, ...panel }}>
      <div style={label}>VECTOR / ATTITUDE</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 * unit, marginTop: 15 * unit, fontSize: small }}>
        <span style={{ opacity: .7 }}>COURSE HEADING</span><span style={{ color: MINT }}>{(7.84 + seconds * .04).toFixed(2)}°</span>
        <span style={{ opacity: .7 }}>TARGET RANGE</span><span style={{ color: AMBER }}>{Math.floor(40960 - seconds * 372)} KM</span>
        <span style={{ opacity: .7 }}>DOPPLER SHIFT</span><span style={{ color: MINT }}>+{(2.31 + .09 * Math.sin(seconds * 2)).toFixed(3)} Hz</span>
      </div>
      <div style={{ display: "flex", alignItems: "end", gap: 3 * unit, height: "25%", marginTop: 11 * unit, borderBottom: "1px solid rgba(112,246,255,.45)" }}>
        {ticks.map((tick, index) => <div key={index} style={{ flex: 1, height: `${tick * 100}%`, background: index > 16 ? AMBER : CYAN, boxShadow: `0 0 7px ${CYAN}`, opacity: .55 + tick * .4 }} />)}
      </div>
    </div>

    <div style={{ position: "absolute", left: "30%", right: "30%", bottom: "8.5%", textAlign: "center", ...glow }}>
      <div style={{ fontSize: small, letterSpacing: ".22em", color: MINT }}>INERTIAL NAVIGATION · OPEN SPACE</div>
      <div style={{ height: 2, background: "rgba(112,246,255,.65)", marginTop: 12 * unit, boxShadow: "0 0 12px #42e7ff" }} />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 7 * unit, fontSize: small }}><span>CAM 01 / FORWARD</span><span>TRACKING: ACTIVE</span><span>{String(Math.floor(frame % fps)).padStart(2, "0")} F</span></div>
    </div>
  </div>;
};

/** Both feeds share the underlying flight and lens; only the graphics reflow. */
export const TechnicalCameraHUD = () => {
  const { width, height } = useVideoConfig();
  return width < height ? <PortraitCameraHUD /> : <LandscapeCameraHUD />;
};
