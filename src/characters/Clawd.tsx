import { useEffect, useLayoutEffect, useMemo, type ReactNode } from "react";
import { BoxGeometry, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clawdBlink } from "./clawdBlink";
import { clawdBounceLegPoint, type ClawdBounce } from "./clawdBounce";
import {
  CLAWD,
  clawdBodyPoint,
  clawdPose,
  type ClawdPoint,
  type ClawdPose,
  type ClawdArmTargets,
} from "./clawdLayout";

const Limb = ({ a, b }: { a: ClawdPoint; b: ClawdPoint }) => {
  const direction = new Vector3(...b).sub(new Vector3(...a));
  const q = new Quaternion().setFromUnitVectors(
    new Vector3(0, 0, 1),
    direction.clone().normalize(),
  );
  return (
    <mesh
      position={new Vector3(...a).add(new Vector3(...b)).multiplyScalar(0.5)}
      quaternion={q}
      castShadow
      receiveShadow
    >
      <boxGeometry
        args={[CLAWD.armWidth, CLAWD.armWidth, direction.length() + 0.025]}
      />
      <meshStandardMaterial color={CLAWD.color} roughness={0.92} />
    </mesh>
  );
};

/** Shared original 3D interpretation of Clawd; no camera/room/Remotion dependency.
 * Contact limbs are separate from the breathing torso and remain planted. */
export const Clawd = ({
  timeSeconds = 0,
  pose = "standing",
  scale = 1,
  armRestHeight = CLAWD.armRestHeight,
  breathStrength = 1,
  armTargets,
  children,
  bounce,
}: {
  timeSeconds?: number;
  pose?: ClawdPose;
  scale?: number;
  armRestHeight?: number;
  breathStrength?: number;
  armTargets?: ClawdArmTargets;
  children?: ReactNode;
  bounce?: ClawdBounce;
}) => {
  const body = useMemo(() => {
    const geometry = new BoxGeometry(
      CLAWD.width,
      CLAWD.height,
      CLAWD.depth,
      8,
      10,
      4,
    );
    geometry.translate(0, CLAWD.height / 2, 0);
    return {
      geometry,
      rest: Float32Array.from(geometry.getAttribute("position").array),
    };
  }, []);
  useLayoutEffect(() => {
    const position = body.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(
        i,
        ...clawdBodyPoint(
          [body.rest[i * 3], body.rest[i * 3 + 1], body.rest[i * 3 + 2]],
          timeSeconds,
          breathStrength,
        ),
      );
    }
    position.needsUpdate = true;
    body.geometry.computeVertexNormals();
    body.geometry.computeBoundingSphere();
  }, [body, timeSeconds, breathStrength]);
  useEffect(() => () => body.geometry.dispose(), [body]);
  const elasticLegs = useMemo(() => {
    const parts = clawdPose(pose).legs.flatMap((leg) => [
      new BoxGeometry(...leg.thighSize, 1, 4, 1).translate(...leg.thigh),
      new BoxGeometry(...leg.footSize, 1, 4, 1).translate(...leg.foot),
    ]);
    const geometry = mergeGeometries(parts)!;
    parts.forEach((g) => g.dispose());
    return {
      geometry,
      rest: Float32Array.from(geometry.getAttribute("position").array),
    };
  }, [pose]);
  useLayoutEffect(() => {
    if (!bounce) return;
    const p = elasticLegs.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      p.setXYZ(
        i,
        ...clawdBounceLegPoint(
          [
            elasticLegs.rest[i * 3],
            elasticLegs.rest[i * 3 + 1],
            elasticLegs.rest[i * 3 + 2],
          ],
          bounce,
        ),
      );
    p.needsUpdate = true;
    elasticLegs.geometry.computeVertexNormals();
    elasticLegs.geometry.computeBoundingSphere();
  }, [elasticLegs, bounce]);
  useEffect(() => () => elasticLegs.geometry.dispose(), [elasticLegs]);
  const rig = clawdPose(pose, armRestHeight, armTargets);
  const blink = clawdBlink(timeSeconds);
  return (
    <group name="Clawd — shared four-legged coral character" scale={scale}>
      <group
        name="Continuous jelly torso and arms"
        scale={
          bounce ? [bounce.horizontal, bounce.vertical, bounce.horizontal] : 1
        }
        position={[0, bounce?.lift ?? 0, 0]}
      >
        {children}
        <group position={[0, rig.base, 0]}>
          <mesh geometry={body.geometry} castShadow receiveShadow>
            <meshStandardMaterial color={CLAWD.color} roughness={0.92} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              name="Front-only square eye"
              scale={[1, 1 - 0.97 * blink, 1]}
              position={clawdBodyPoint(
                [side * 0.17, 0.307, CLAWD.depth / 2 + 0.0015],
                timeSeconds,
                breathStrength,
              )}
            >
              <boxGeometry args={[0.067, 0.067, 0.002]} />
              <meshStandardMaterial color="#151310" roughness={1} />
            </mesh>
          ))}
        </group>
        {rig.arms.map((arm, i) => (
          <group key={i} name={`Fixed contact arm ${i}`}>
            <Limb a={arm.shoulder} b={arm.elbow} />
            <Limb a={arm.elbow} b={arm.hand} />
            <mesh position={arm.hand} castShadow receiveShadow>
              <boxGeometry args={[CLAWD.palmWidth, CLAWD.armWidth, 0.12]} />
              <meshStandardMaterial color={CLAWD.color} roughness={0.92} />
            </mesh>
          </group>
        ))}
      </group>
      {bounce ? (
        <mesh
          name="Elastic legs with planted soles"
          geometry={elasticLegs.geometry}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={CLAWD.color} roughness={0.92} />
        </mesh>
      ) : (
        rig.legs.map((leg, i) => (
          <group key={i} name={`Seated-capable leg ${i + 1}`}>
            <mesh position={leg.thigh} castShadow receiveShadow>
              <boxGeometry args={leg.thighSize} />
              <meshStandardMaterial color={CLAWD.color} roughness={0.92} />
            </mesh>
            <mesh position={leg.foot} castShadow receiveShadow>
              <boxGeometry args={leg.footSize} />
              <meshStandardMaterial color={CLAWD.color} roughness={0.92} />
            </mesh>
          </group>
        ))
      )}
    </group>
  );
};
