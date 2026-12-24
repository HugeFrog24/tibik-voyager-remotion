import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { NORTH_HALLWAY, northHallwayLayout } from "./northHallwayLayout";
import { SCHOOL_NORTH } from "./schoolNorthLayout";
import { northReferenceX } from "./schoolInteriorDatum";

const noticeTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 700;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Hallway notice canvas unavailable");
  ctx.fillStyle = "#e7e6dc";
  ctx.fillRect(0, 0, 512, 700);
  ctx.fillStyle = "#354c50";
  ctx.font = "bold 34px Arial";
  ctx.fillText("Information", 36, 58);
  ctx.fillStyle = "#a4b9b1";
  ctx.fillRect(36, 90, 440, 184);
  ctx.fillStyle = "#d2dacf";
  ctx.fillRect(58, 112, 165, 140);
  ctx.fillStyle = "#7b9390";
  ctx.fillRect(245, 112, 208, 60);
  ctx.fillStyle = "#86978b";
  ctx.fillRect(245, 191, 208, 61);
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = i % 4 === 0 ? "#717c70" : "#b3b8ad";
    ctx.fillRect(
      36,
      312 + i * 23,
      i % 3 === 0 ? 340 : 440,
      i % 4 === 0 ? 7 : 5,
    );
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const ExitSign = ({ x }: { x: number }) => (
  <group position={[x, 2.4, NORTH_HALLWAY.guideZ]}>
    <mesh>
      <boxGeometry args={[0.085, 0.21, 0.48]} />
      <meshStandardMaterial color="#275d4a" />
    </mesh>
    <mesh position={[-0.047, 0, 0]}>
      <boxGeometry args={[0.006, 0.16, 0.41]} />
      <meshStandardMaterial
        color="#8ee1b8"
        emissive="#66c59c"
        emissiveIntensity={0.9}
      />
    </mesh>
    <mesh position={[-0.052, 0, -0.1]}>
      <boxGeometry args={[0.009, 0.12, 0.075]} />
      <meshBasicMaterial color="#e7fff0" />
    </mesh>
    <mesh position={[-0.053, 0, 0.065]}>
      <boxGeometry args={[0.01, 0.026, 0.18]} />
      <meshBasicMaterial color="#f0fff2" />
    </mesh>
    <mesh position={[-0.057, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[0.055, 0.075, 3]} />
      <meshBasicMaterial color="#f0fff2" />
    </mesh>
  </group>
);

export const SchoolNorthHallway = ({
  interiorView = false,
  lightsOn = false,
  cutaway = false,
}: {
  interiorView?: boolean;
  lightsOn?: boolean;
  cutaway?: boolean;
}) => {
  const layout = useMemo(northHallwayLayout, []),
    notice = useMemo(noticeTexture, []);
  useEffect(() => () => notice.dispose(), [notice]);
  return (
    <group
      name="North hallway, main entrance level, photo-guided interior"
      position={SCHOOL_NORTH.origin}
      rotation={[0, SCHOOL_NORTH.yaw, 0]}
    >
      <group position={[0, NORTH_HALLWAY.floor, 0]}>
        <FacadeBatch
          boxes={
            cutaway
              ? layout.solids.filter(
                  (b) =>
                    !(
                      Math.abs(b.position[1] - (NORTH_HALLWAY.height + 0.06)) <
                        0.001 && b.scale[1] === 0.12
                    ),
                )
              : layout.solids
          }
        />
        <FacadeBatch boxes={layout.accents} />
        <FacadeBatch boxes={layout.glass} glass />
        {!cutaway
          ? layout.lights.map(([x, y, z], i) => (
              <group
                key={i}
                position={[x, y, z]}
                name="Suspended linear fluorescent fitting"
              >
                <mesh position={[0, 0.03, 0]}>
                  <boxGeometry args={[0.16, 0.08, 2.04]} />
                  <meshStandardMaterial color="#c6cdc3" roughness={0.48} />
                </mesh>
                <mesh position={[0, -0.015, 0]}>
                  <boxGeometry args={[0.125, 0.022, 1.94]} />
                  <meshStandardMaterial
                    color="#fffbed"
                    emissive="#fff5d5"
                    emissiveIntensity={interiorView || lightsOn ? 1.7 : 0}
                    toneMapped={false}
                  />
                </mesh>
                {[-0.78, 0.78].map((out) => (
                  <mesh key={out} position={[0, 0.105, out]}>
                    <boxGeometry args={[0.012, 0.14, 0.012]} />
                    <meshStandardMaterial color="#a2aaa0" />
                  </mesh>
                ))}
                {interiorView || lightsOn ? (
                  <pointLight
                    position={[0, -0.16, 0]}
                    color="#fff0cf"
                    intensity={13}
                    distance={7.5}
                    decay={2}
                  />
                ) : null}
              </group>
            ))
          : null}
        <mesh
          position={[
            (NORTH_HALLWAY.start + NORTH_HALLWAY.end) / 2,
            2.45,
            NORTH_HALLWAY.north + 0.1,
          ]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry
            args={[0.032, 0.032, NORTH_HALLWAY.end - NORTH_HALLWAY.start, 12]}
          />
          <meshStandardMaterial color="#d2d5c9" roughness={0.75} />
        </mesh>
        {layout.posters.map(([x, y, z], i) => (
          <group key={i} position={[x, y, z]}>
            <mesh>
              <boxGeometry args={[0.81, 1.12, 0.035]} />
              <meshStandardMaterial
                color="#a7b6b1"
                roughness={0.5}
                metalness={0.25}
              />
            </mesh>
            <mesh position={[0, 0, 0.021]} rotation={[0, 0, 0]}>
              <planeGeometry args={[0.74, 1.04]} />
              <meshStandardMaterial map={notice} roughness={0.78} />
            </mesh>
          </group>
        ))}
        <ExitSign x={NORTH_HALLWAY.innerPortalX - 0.04} />
        <ExitSign x={NORTH_HALLWAY.end - 0.13} />
        <group
          position={[northReferenceX(16.1), 0, NORTH_HALLWAY.south-.47]}
          name="Burgundy high table beside the hallway windows"
        >
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.27, 0.15, 1.04, 24]} />
            <meshStandardMaterial color="#782b37" roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.075, 0]}>
            <cylinderGeometry args={[0.29, 0.29, 0.045, 32]} />
            <meshStandardMaterial color="#632831" roughness={0.65} />
          </mesh>
          <mesh position={[0, 1.13, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color="#d9d7c7" />
          </mesh>
        </group>
        {/* Ceiling detector is a physical object, not the source photograph's graphic overlays. */}
        <mesh
          position={[northReferenceX(5.85), NORTH_HALLWAY.height - 0.036, NORTH_HALLWAY.guideZ-.16]}
        >
          <cylinderGeometry args={[0.075, 0.055, 0.06, 16]} />
          <meshStandardMaterial color="#c7ccc1" />
        </mesh>
      </group>
    </group>
  );
};
