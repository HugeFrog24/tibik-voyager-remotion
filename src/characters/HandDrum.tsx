import { useEffect, useMemo } from "react";
import {
  CatmullRomCurve3,
  LatheGeometry,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import {
  COURTYARD_DRUM as c,
  courtyardDrumRadius,
  courtyardDrumHeadGeometry,
} from "./courtyardDrum";

export const HandDrum = () => {
  const shapes = useMemo(() => {
    const body = new LatheGeometry(
      Array.from({ length: 25 }, (_, i) => {
        const y = (i / 24 - 0.5) * c.length;
        return new Vector2(courtyardDrumRadius(y), y);
      }),
      48,
    );
    const ropes: TubeGeometry[] = [],
      seams: TubeGeometry[] = [];
    for (let i = 0; i < 16; i++) {
      const make = (rope: boolean) =>
        new TubeGeometry(
          new CatmullRomCurve3(
            Array.from({ length: 25 }, (_, j) => {
              const u = j / 24,
                y = (u - 0.5) * (c.length - 0.03),
                a = ((i + (rope ? u : 0)) / 16) * Math.PI * 2,
                r = courtyardDrumRadius(y) + (rope ? 0.009 : 0.0006);
              return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
            }),
          ),
          48,
          rope ? 0.0045 : 0.0008,
          6,
          false,
        );
      ropes.push(make(true));
      seams.push(make(false));
    }
    return { body, ropes, seams, head: courtyardDrumHeadGeometry() };
  }, []);
  useEffect(
    () => () => {
      shapes.body.dispose();
      shapes.head.dispose();
      shapes.ropes.forEach((g) => g.dispose());
      shapes.seams.forEach((g) => g.dispose());
    },
    [shapes],
  );
  return (
    <group
      name="Hourglass hand drum — fixed-size heads, blue waist and fitted gold lacing"
      position={c.center}
      quaternion={new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        c.axis,
      )}
    >
      <mesh geometry={shapes.body} castShadow receiveShadow>
        <meshStandardMaterial color="#518ea7" roughness={0.65} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, (s * c.length) / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[c.radius + 0.003, 0.014, 10, 48]} />
            <meshStandardMaterial color="#e5c777" roughness={0.65} />
          </mesh>
          <mesh geometry={shapes.head}>
            <meshStandardMaterial color="#e8e3c9" roughness={0.94} />
          </mesh>
        </group>
      ))}
      {[-0.14, 0, 0.14].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <cylinderGeometry
            args={[
              courtyardDrumRadius(y + 0.0125) + 0.006,
              courtyardDrumRadius(y - 0.0125) + 0.006,
              0.025,
              48,
            ]}
          />
          <meshStandardMaterial color="#cfb46e" roughness={0.72} />
        </mesh>
      ))}
      {shapes.ropes.map((g, i) => (
        <mesh key={`rope${i}`} geometry={g} castShadow>
          <meshStandardMaterial color="#ecdda7" roughness={1} />
        </mesh>
      ))}
      {shapes.seams.map((g, i) => (
        <mesh key={`seam${i}`} geometry={g}>
          <meshStandardMaterial color="#38677d" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};
