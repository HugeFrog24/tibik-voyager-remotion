import { analogClockAngles } from "./movieClock";
import { useSchoolClockTime } from "./SchoolStoryTime";

/** Local +Y is twelve, +X is three; rotate clockwise about the face normal. */
export const SchoolWallClock = ({ time }: { time?: Date }) => {
  const angles = analogClockAngles(useSchoolClockTime(time));
  return (
    <>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.245, 0.245, 0.035, 32]} />
        <meshStandardMaterial color="#8c9991" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <circleGeometry args={[0.217, 32]} />
        <meshStandardMaterial color="#eee9d8" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={i}
          position={[
            Math.sin((i * Math.PI) / 6) * 0.188,
            Math.cos((i * Math.PI) / 6) * 0.188,
            0.026,
          ]}
          rotation={[0, 0, (-i * Math.PI) / 6]}
        >
          <boxGeometry args={[0.009, 0.028, 0.004]} />
          <meshStandardMaterial color="#48554e" />
        </mesh>
      ))}
      {(
        [
          {
            name: "Hour hand",
            angle: angles.hour,
            length: 0.145,
            width: 0.015,
            z: 0.03,
          },
          {
            name: "Minute hand",
            angle: angles.minute,
            length: 0.17,
            width: 0.012,
            z: 0.04,
          },
        ] as const
      ).map((hand) => (
        <group key={hand.name} name={hand.name} rotation={[0, 0, hand.angle]}>
          <mesh position={[0, hand.length / 2, hand.z]}>
            <boxGeometry args={[hand.width, hand.length, 0.008]} />
            <meshStandardMaterial color="#334139" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, 0.049]}>
        <circleGeometry args={[0.015, 16]} />
        <meshStandardMaterial color="#334139" />
      </mesh>
    </>
  );
};
