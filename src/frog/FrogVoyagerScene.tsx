import { type FC, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { PerspectiveCamera, Quaternion, Vector2, Vector3 } from "three";
import { GalacticBackdrop } from "./GalacticBackdrop";
import { OpticalFlares, OPTICAL_SOURCES } from "./OpticalFlares";
import { StellarLandmarks } from "./StellarLandmarks";
import { PlanetaryLandmarks } from "./PlanetaryLandmarks";
import { RadioBursts } from "./RadioBursts";
import { PlushFrogRig } from "./PlushFrogRig";
import { StudioCameraRig } from "./StudioCameraRig";
import { TechnicalCameraHUD } from "./TechnicalCameraHUD";
import { VhsPlaybackOverlay } from "./VhsPlaybackOverlay";
import { VhsTapeTreatment } from "./VhsTapeTreatment";
import { VastSkyAccents } from "./VastSkyAccents";
import {
  ANTENNA_BASE,
  ANTENNA_ELBOW,
  ANTENNA_TIP,
  DISH_STRUT_BASE,
  DISH_STRUT_ELBOW,
  PANEL_BANK_OFFSET,
  WING_COLUMNS,
  WING_ROWS,
  WING_SCALE,
  dishPosition,
  dishScale,
  wingColumnX,
  wingSparLength,
  wingSweep,
  type CraftVariant,
  type PanelBankMode,
} from "./craftLayout";
import {
  assertCameraClearanceAt,
  assertFlightClearance,
} from "./flightCollision";
import {
  PASS_DURATION,
  POV_PASS,
  STARS_BY_PASS,
  WIDE_PASS,
  defaultCameraPosition,
  defaultCameraTarget,
  flightAttitude,
  flightPosition,
  isFaceCloseup,
  passIndexAt,
} from "./flightPath";
import {
  portraitCameraPosition,
  portraitCameraTarget,
  portraitFovAt,
} from "./portraitCamera";
import type { StudioCameraDesign } from "./studioCameraLayout";
import type { Point3 } from "./rigMath";

export type FrogVoyagerProps = {
  outputWidth: number;
  outputHeight: number;
  outputFps: number;
  variant: CraftVariant;
  panelBankMode?: PanelBankMode;
  cameraDesign?: StudioCameraDesign;
  cameraYaw?: number;
  cameraDistance?: number;
  cameraAimOffset?: Point3;
  showHud?: boolean;
  craftScale?: number;
};

const gold = "#bc9850";
const paleGold = "#e4cb87";
const darkMetal = "#273440";
const panelBlue = "#173e62";

assertFlightClearance();

const Rod = ({
  from,
  to,
  radius = 0.025,
  color = paleGold,
}: {
  from: Point3;
  to: Point3;
  radius?: number;
  color?: string;
}) => {
  const start = useMemo(() => new Vector3(...from), [from]);
  const end = useMemo(() => new Vector3(...to), [to]);
  const direction = useMemo(() => end.clone().sub(start), [start, end]);
  const midpoint = useMemo(
    () => start.clone().add(end).multiplyScalar(0.5),
    [start, end],
  );
  const rotation = useMemo(() => {
    return new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      direction.clone().normalize(),
    );
  }, [direction]);
  return (
    <mesh position={midpoint} quaternion={rotation} castShadow>
      <cylinderGeometry args={[radius, radius, direction.length(), 12]} />
      <meshStandardMaterial color={color} metalness={0.75} roughness={0.31} />
    </mesh>
  );
};

const Panel = ({
  x,
  y,
  z,
  rear = false,
}: {
  x: number;
  y: number;
  z: number;
  rear?: boolean;
}) => (
  <group position={[x, y, z]} rotation={rear ? [0, Math.PI, 0] : [0, 0, 0]}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[0.77, 1.02, 0.048]} />
      <meshStandardMaterial color={gold} metalness={0.76} roughness={0.3} />
    </mesh>
    <mesh name="solar-face" position={[0, 0, 0.03]}>
      <planeGeometry args={[0.7, 0.94]} />
      <meshStandardMaterial
        color={panelBlue}
        metalness={0.48}
        roughness={0.24}
      />
    </mesh>
    {[-0.23, 0, 0.23].map((line) => (
      <mesh key={`v-${line}`} position={[line, 0, 0.034]}>
        <boxGeometry args={[0.012, 0.94, 0.005]} />
        <meshBasicMaterial color="#76b2c1" />
      </mesh>
    ))}
    {[-0.31, 0, 0.31].map((line) => (
      <mesh key={`h-${line}`} position={[0, line, 0.034]}>
        <boxGeometry args={[0.7, 0.012, 0.005]} />
        <meshBasicMaterial color="#76b2c1" />
      </mesh>
    ))}
  </group>
);

const Wing = ({
  side,
  sweep,
  variant,
  panelBankMode,
}: {
  side: -1 | 1;
  sweep: number;
  variant: CraftVariant;
  panelBankMode: PanelBankMode;
}) => (
  <group
    position={[side * 1.03, 0.2, -0.39]}
    rotation={[0, 0, side * sweep]}
    scale={WING_SCALE}
  >
    {(panelBankMode === "paired"
      ? [PANEL_BANK_OFFSET, -PANEL_BANK_OFFSET]
      : [0]
    ).map((bankZ) => {
      const rear = bankZ < 0;
      const supportZ = bankZ + (rear ? 0.05 : -0.05);
      return (
        <group key={bankZ}>
          <mesh
            rotation={[0, 0, Math.PI / 2]}
            position={[(side * wingSparLength(variant, side)) / 2, 0, supportZ]}
            castShadow
          >
            <cylinderGeometry
              args={[0.045, 0.045, wingSparLength(variant, side), 12]}
            />
            <meshStandardMaterial
              color={paleGold}
              metalness={0.78}
              roughness={0.3}
            />
          </mesh>
          {Array.from({ length: WING_COLUMNS }, (_, index) => {
            const x = wingColumnX(variant, side, index);
            return (
              <group key={index}>
                <Rod
                  from={[x, WING_ROWS[0], supportZ]}
                  to={[x, WING_ROWS[1], supportZ]}
                  radius={0.027}
                  color={paleGold}
                />
                {WING_ROWS.map((y) => (
                  <Panel key={y} x={x} y={y} z={bankZ} rear={rear} />
                ))}
              </group>
            );
          })}
          <Rod
            from={[0, 0, supportZ]}
            to={[wingColumnX(variant, side, 0), WING_ROWS[1], supportZ]}
            radius={0.024}
          />
          <Rod
            from={[0, 0, supportZ]}
            to={[wingColumnX(variant, side, 0), WING_ROWS[0], supportZ]}
            radius={0.024}
          />
        </group>
      );
    })}
    {panelBankMode === "paired" &&
      Array.from({ length: WING_COLUMNS }, (_, index) => (
        <Rod
          key={`spacer-${index}`}
          from={[wingColumnX(variant, side, index), 0, -PANEL_BANK_OFFSET]}
          to={[wingColumnX(variant, side, index), 0, PANEL_BANK_OFFSET]}
          radius={0.035}
          color={darkMetal}
        />
      ))}
    <mesh castShadow>
      <sphereGeometry args={[0.15, 24, 16]} />
      <meshStandardMaterial color={gold} metalness={0.8} roughness={0.28} />
    </mesh>
    <mesh position={[0, 0, 0.12]}>
      <cylinderGeometry args={[0.07, 0.07, 0.09, 24]} />
      <meshStandardMaterial
        color={darkMetal}
        metalness={0.72}
        roughness={0.3}
      />
    </mesh>
  </group>
);

const Dish = ({
  position,
  scale = 1,
}: {
  position: Point3;
  scale?: number;
}) => {
  const profile = useMemo(
    () => [
      new Vector2(0, 0.16),
      new Vector2(0.18, 0.14),
      new Vector2(0.4, 0.07),
      new Vector2(0.65, -0.08),
      new Vector2(0.77, -0.19),
    ],
    [],
  );
  return (
    <group position={position} scale={scale}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <latheGeometry args={[profile, 64]} />
        <meshStandardMaterial
          color="#d9d4bf"
          metalness={0.64}
          roughness={0.43}
          side={2}
        />
      </mesh>
      <mesh position={[0, 0, 0.19]}>
        <torusGeometry args={[0.77, 0.026, 8, 64]} />
        <meshStandardMaterial
          color={paleGold}
          metalness={0.8}
          roughness={0.28}
        />
      </mesh>
      <Rod from={[0, 0, -0.12]} to={[0, 0, 0.48]} radius={0.024} />
      {[0, 1, 2].map((index) => {
        const angle = (index * Math.PI * 2) / 3;
        return (
          <Rod
            key={index}
            from={[0, 0, 0.43]}
            to={[0.62 * Math.cos(angle), 0.62 * Math.sin(angle), 0.18]}
            radius={0.013}
          />
        );
      })}
      <mesh position={[0, 0, 0.48]}>
        <sphereGeometry args={[0.057, 16, 12]} />
        <meshStandardMaterial
          color={darkMetal}
          metalness={0.72}
          roughness={0.32}
        />
      </mesh>
    </group>
  );
};

const FrogSpacecraft = ({
  variant,
  seconds,
  cameraDesign,
  panelBankMode,
  scale = 1,
  showRadioBursts = true,
}: {
  variant: CraftVariant;
  seconds: number;
  cameraDesign: StudioCameraDesign;
  panelBankMode: PanelBankMode;
  scale?: number;
  showRadioBursts?: boolean;
}) => {
  const sweep = wingSweep(variant);
  const dishAt = dishPosition(variant);
  const passSeconds = seconds % PASS_DURATION;
  const position = flightPosition(passSeconds);
  return (
    <group position={position} rotation={flightAttitude(seconds)} scale={scale}>
      <PlushFrogRig pose="rest" timeSeconds={seconds} showRibbon />
      <StudioCameraRig design={cameraDesign} seconds={seconds} />
      <Wing
        side={-1}
        sweep={sweep}
        variant={variant}
        panelBankMode={panelBankMode}
      />
      <Wing
        side={1}
        sweep={sweep}
        variant={variant}
        panelBankMode={panelBankMode}
      />
      {([-1, 1] as const).map((side) => (
        <group key={`mount-${side}`}>
          <Rod
            from={[side * 0.82, 0.43, 0.55]}
            to={[side * 1.03, 0.2, -0.39]}
            radius={0.037}
            color={gold}
          />
          <mesh
            position={[side * 0.82, 0.43, 0.56]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.105, 0.105, 0.035, 24]} />
            <meshStandardMaterial
              color={paleGold}
              metalness={0.75}
              roughness={0.29}
            />
          </mesh>
        </group>
      ))}
      <Rod
        from={DISH_STRUT_BASE}
        to={DISH_STRUT_ELBOW}
        radius={0.065}
        color={gold}
      />
      <Rod
        from={DISH_STRUT_ELBOW}
        to={[dishAt[0], dishAt[1], dishAt[2] - 0.24]}
        radius={0.045}
        color={gold}
      />
      <Dish position={dishAt} scale={dishScale(variant)} />
      {showRadioBursts ? (
        <RadioBursts
          position={dishAt}
          dishScale={dishScale(variant)}
          seconds={seconds}
        />
      ) : null}
      <Rod from={ANTENNA_BASE} to={ANTENNA_ELBOW} radius={0.028} />
      <Rod from={ANTENNA_ELBOW} to={ANTENNA_TIP} radius={0.014} />
      <mesh position={ANTENNA_TIP}>
        <sphereGeometry args={[0.13, 24, 16]} />
        <meshStandardMaterial
          color="#e4c985"
          metalness={0.78}
          roughness={0.27}
        />
      </mesh>
      <Rod
        from={[0.72, 0.14, -0.56]}
        to={[1.88, -0.39, -0.77]}
        radius={0.055}
        color={gold}
      />
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          position={[1.86 + index * 0.21, -0.39, -0.77]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.16, 0.16, 0.17, 24]} />
          <meshStandardMaterial
            color={index === 0 ? gold : "#6e746e"}
            metalness={0.82}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
};

const Camera = ({
  cameraYaw,
  cameraDistance,
  cameraAimOffset,
  variant,
}: {
  cameraYaw?: number;
  cameraDistance?: number;
  cameraAimOffset?: Point3;
  variant: CraftVariant;
}) => {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const seconds = frame / fps;
  const portrait = width < height && cameraYaw === undefined;
  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      const desiredFov = portrait
        ? portraitFovAt(seconds)
        : cameraYaw === undefined && isFaceCloseup(seconds)
          ? 30
          : cameraYaw === undefined && passIndexAt(seconds) === POV_PASS
            ? 46
            : cameraYaw === undefined && passIndexAt(seconds) === WIDE_PASS
              ? 36
              : cameraYaw === undefined && passIndexAt(seconds) >= 3
                ? 25
                : 36;
      const desiredFar = passIndexAt(seconds) === WIDE_PASS ? 750 : 200;
      if (camera.fov !== desiredFov || camera.far !== desiredFar) {
        camera.fov = desiredFov;
        camera.far = desiredFar;
        camera.updateProjectionMatrix();
      }
    }
    const passSeconds = seconds % PASS_DURATION;
    const flight = flightPosition(passSeconds);
    let position: Point3;
    if (cameraYaw === undefined) {
      position = portrait
        ? portraitCameraPosition(seconds)
        : defaultCameraPosition(seconds);
    } else {
      const portraitFit = Math.max(1, 0.85 / (width / height));
      const distance = (cameraDistance ?? 14.1) * portraitFit;
      position = [
        flight[0] + distance * Math.sin(cameraYaw),
        flight[1] + 2.05,
        flight[2] + distance * Math.cos(cameraYaw),
      ];
    }
    assertCameraClearanceAt(
      position,
      seconds,
      variant,
      cameraYaw === undefined && passIndexAt(seconds) === POV_PASS,
    );
    camera.position.set(...position);
    camera.lookAt(
      ...(cameraYaw === undefined
        ? portrait
          ? portraitCameraTarget(seconds)
          : defaultCameraTarget(seconds)
        : ([
            flight[0] + (cameraAimOffset?.[0] ?? 0),
            flight[1] + 0.62 + (cameraAimOffset?.[1] ?? 0),
            flight[2] + (cameraAimOffset?.[2] ?? 0),
          ] as Point3)),
    );
  }, [
    camera,
    cameraYaw,
    cameraDistance,
    cameraAimOffset,
    seconds,
    variant,
    width,
    height,
    portrait,
  ]);
  return null;
};

export const FrogVoyagerScene: FC<FrogVoyagerProps> = ({
  variant,
  cameraYaw,
  cameraDistance,
  cameraAimOffset,
  cameraDesign = "broadcast",
  panelBankMode = "paired",
  showHud = true,
  craftScale = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const passIndex = passIndexAt(frame / fps);
  const isRecordedPov = cameraYaw === undefined && passIndex === POV_PASS;
  const opticalSources = useMemo(
    () => [
      ...OPTICAL_SOURCES,
      ...STARS_BY_PASS[passIndex].map((star) => ({
        kind: "star" as const,
        position: star.center,
        radius: star.radius,
        color: star.color,
        strength: star.brightness,
      })),
    ],
    [passIndex],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#040c18" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 36, near: 0.1, far: 200 }}
        shadows
        style={{ width: "100%", height: "100%" }}
      >
        <color attach="background" args={["#040c18"]} />
        <Camera
          cameraYaw={cameraYaw}
          cameraDistance={cameraDistance}
          cameraAimOffset={cameraAimOffset}
          variant={variant}
        />
        <GalacticBackdrop distant={passIndex === WIDE_PASS} />
        <PlanetaryLandmarks passIndex={passIndex} />
        <StellarLandmarks passIndex={passIndex} />
        <ambientLight color="#b5cbe4" intensity={1.4} />
        <directionalLight
          color="#fff0d4"
          intensity={3.1}
          position={[-5, 8, 8]}
          castShadow
        />
        <directionalLight
          color="#63a8df"
          intensity={1.5}
          position={[8, 4, -7]}
        />
        <directionalLight
          color="#f6d79e"
          intensity={0.8}
          position={[4, -4, 7]}
        />
        <FrogSpacecraft
          variant={variant}
          seconds={frame / fps}
          cameraDesign={cameraDesign}
          panelBankMode={panelBankMode}
          scale={craftScale}
          showRadioBursts={passIndex !== WIDE_PASS}
        />
        <OpticalFlares seconds={frame / fps} sources={opticalSources} />
        {isRecordedPov ? <VhsTapeTreatment /> : null}
      </ThreeCanvas>
      {isRecordedPov && showHud ? <TechnicalCameraHUD /> : null}
      {isRecordedPov && showHud ? <VhsPlaybackOverlay /> : null}
      {cameraYaw === undefined && passIndex === WIDE_PASS ? (
        <VastSkyAccents design="stellar-drift" />
      ) : null}
    </AbsoluteFill>
  );
};
