import { useMemo, useEffect } from "react";
import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { groundNoise } from "./groundSurfaceGeometry";
import {
  aulaDiningDressingLayout,
  AULA_TABLE_TOP,
} from "./aulaDiningDressingLayout";
import type { AulaRegistration } from "./aulaLayout";

const Ceramic = () => (
  <meshStandardMaterial color="#f0eee3" roughness={0.24} metalness={0.03} />
);
const Steel = () => (
  <meshStandardMaterial color="#b7bec1" metalness={0.75} roughness={0.24} />
);
const useVessel = (points: number[][]) => {
  const geometry = useMemo(
    () =>
      new LatheGeometry(
        points.map(([x, y]) => new Vector2(x, y)),
        48,
      ),
    [points],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
};
const plateProfile = [
  [0, 0],
  [0.06, 0],
  [0.065, 0.004],
  [0.105, 0.012],
  [0.132, 0.02],
  [0.133, 0.024],
  [0.12, 0.026],
  [0.09, 0.015],
  [0, 0.012],
];
const bowlProfile = [
  [0, 0],
  [0.035, 0],
  [0.045, 0.007],
  [0.068, 0.045],
  [0.08, 0.063],
  [0.079, 0.067],
  [0.074, 0.065],
  [0.062, 0.044],
  [0.033, 0.013],
  [0, 0.013],
];
const cupProfile = [
  [0, 0],
  [0.027, 0],
  [0.033, 0.009],
  [0.037, 0.093],
  [0.035, 0.1],
  [0.031, 0.098],
  [0.029, 0.014],
  [0, 0.012],
];
const thermosProfile = [
  [0, 0],
  [0.06, 0],
  [0.072, 0.009],
  [0.075, 0.026],
  [0.073, 0.07],
  [0.068, 0.2],
  [0.061, 0.255],
  [0.053, 0.271],
  [0, 0.271],
];

/** Reusable beige interpretation of the supplied tapered jug, domed lid,
 * top lever, short spout and large D-shaped handle. */
const Thermos = () => {
  const body = useVessel(thermosProfile);
  const handle = useMemo(
    () =>
      new TubeGeometry(
        new CatmullRomCurve3(
          [
            [0.058, 0.266, 0],
            [0.13, 0.27, 0],
            [0.16, 0.205, 0],
            [0.141, 0.135, 0],
            [0.066, 0.077, 0],
          ].map((p) => new Vector3(...p)),
        ),
        32,
        0.011,
        10,
        false,
      ),
    [],
  );
  const spout = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-0.058, 0.254);
    shape.lineTo(-0.112, 0.276);
    shape.quadraticCurveTo(-0.105, 0.246, -0.065, 0.23);
    shape.closePath();
    return new ExtrudeGeometry(shape, {
      depth: 0.032,
      steps: 1,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 2,
    });
  }, []);
  useEffect(
    () => () => {
      handle.dispose();
      spout.dispose();
    },
    [handle, spout],
  );
  return (
    <group name="Beige vacuum flask — tapered body, domed lid and D handle">
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#d5c6a9"
          roughness={0.5}
          clearcoat={0.18}
        />
      </mesh>
      <mesh geometry={handle} castShadow>
        <meshStandardMaterial color="#c7b896" roughness={0.5} />
      </mesh>
      <mesh geometry={spout} position={[0, 0, -0.016]} castShadow>
        <meshStandardMaterial color="#d5c6a9" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.271, 0]} castShadow>
        <sphereGeometry
          args={[0.058, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
        />
        <meshStandardMaterial color="#ded0b3" roughness={0.4} />
      </mesh>
      <mesh position={[0.053, 0.309, 0]} rotation={[0, 0, 0.07]} castShadow>
        <boxGeometry args={[0.066, 0.008, 0.025]} />
        <meshStandardMaterial color="#c1af89" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.006, 0]}>
        <cylinderGeometry args={[0.068, 0.065, 0.012, 32]} />
        <meshStandardMaterial color="#b6a581" roughness={0.6} />
      </mesh>
    </group>
  );
};

const Lemon = () => (
  <group
    name="Lemon slice"
    position={[-0.047, 0.031, -0.028]}
    rotation={[0.08, 0.5, 0.13]}
  >
    <mesh>
      <cylinderGeometry args={[0.025, 0.025, 0.004, 32]} />
      <meshStandardMaterial color="#eccd35" roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.0021, 0]}>
      <cylinderGeometry args={[0.0215, 0.0215, 0.0008, 32]} />
      <meshStandardMaterial color="#f4e3a0" roughness={0.6} />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <mesh
        key={i}
        position={[0, 0.0027, 0]}
        rotation={[0, (i * Math.PI) / 4, 0]}
      >
        <boxGeometry args={[0.041, 0.0008, 0.001]} />
        <meshStandardMaterial color="#fff5ce" roughness={0.7} />
      </mesh>
    ))}
  </group>
);

const SchnitzelMeal = () => {
  const schnitzel = useMemo(() => {
    const s = new Shape();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2,
        r = 1 + 0.06 * Math.sin(a * 5) + 0.035 * Math.cos(a * 9);
      const x = Math.cos(a) * 0.058 * r,
        z = Math.sin(a) * 0.041 * r;
      if (i) s.lineTo(x, z);
      else s.moveTo(x, z);
    }
    s.closePath();
    return new ExtrudeGeometry(s, {
      depth: 0.011,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.003,
      bevelThickness: 0.002,
    });
  }, []);
  useEffect(() => () => schnitzel.dispose(), [schnitzel]);
  return (
    <group name="Schnitzel, rice, sauce and lemon">
      <mesh position={[0.027, 0.014, 0.028]} scale={[0.054, 0.0015, 0.031]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshStandardMaterial color="#b73221" roughness={0.38} />
      </mesh>
      <mesh
        geometry={schnitzel}
        position={[-0.026, 0.018, 0.014]}
        rotation={[-Math.PI / 2, 0, -0.16]}
        castShadow
      >
        <meshStandardMaterial color="#b87f36" roughness={0.96} />
      </mesh>
      {Array.from({ length: 70 }, (_, i) => {
        const a = groundNoise(i, 7) * Math.PI * 2,
          r = Math.sqrt(groundNoise(i, 8));
        return (
          <mesh
            key={i}
            position={[
              -0.026 + 0.054 * r * Math.cos(a),
              0.03 + groundNoise(i, 12) * 0.002,
              0.014 + 0.036 * r * Math.sin(a),
            ]}
            scale={[0.0018, 0.001, 0.0014]}
          >
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={i % 3 ? "#d09a4d" : "#936025"}
              roughness={1}
            />
          </mesh>
        );
      })}
      {Array.from({ length: 95 }, (_, i) => {
        const a = groundNoise(i, 1) * Math.PI * 2,
          r = Math.sqrt(groundNoise(i, 2));
        return (
          <mesh
            key={i}
            position={[
              0.052 + 0.035 * r * Math.cos(a),
              0.019 + 0.019 * (1 - r * r) + groundNoise(i, 4) * 0.003,
              -0.039 + 0.039 * r * Math.sin(a),
            ]}
            rotation={[0.2, groundNoise(i, 5) * Math.PI, 0]}
            scale={[0.002, 0.0017, 0.0053]}
            castShadow
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial
              color={i % 4 ? "#ceb884" : "#dfc99a"}
              roughness={0.85}
            />
          </mesh>
        );
      })}
      <Lemon />
    </group>
  );
};
const Plate = () => {
  const geometry = useVessel(plateProfile);
  return (
    <group name="Ceramic plate with lunch">
      <mesh geometry={geometry} receiveShadow castShadow>
        <Ceramic />
      </mesh>
      <SchnitzelMeal />
    </group>
  );
};
const Dessert = () => {
  const geometry = useVessel(bowlProfile);
  return (
    <group name="Vanilla pudding with cherry icing">
      <mesh geometry={geometry} castShadow receiveShadow>
        <Ceramic />
      </mesh>
      <mesh position={[0, 0.038, 0]} scale={[0.056, 0.035, 0.056]} castShadow>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#ead8a3" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.069, 0]} scale={[0.041, 0.004, 0.039]}>
        <sphereGeometry args={[1, 32, 12]} />
        <meshPhysicalMaterial
          color="#992b40"
          roughness={0.23}
          clearcoat={0.25}
        />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[
            0.019 * Math.cos(i * 2.1),
            0.072,
            0.019 * Math.sin(i * 2.1),
          ]}
          scale={[0.009, 0.003, 0.01]}
        >
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#b53947" roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};
const Cup = () => {
  const geometry = useVessel(cupProfile);
  return (
    <group name="Ceramic drinking cup">
      <mesh geometry={geometry} castShadow>
        <Ceramic />
      </mesh>
      <mesh position={[0.038, 0.052, 0]} scale={[0.78, 1, 1]} castShadow>
        <torusGeometry args={[0.024, 0.006, 10, 24]} />
        <Ceramic />
      </mesh>
    </group>
  );
};
const Cutlery = ({ kind }: { kind: string }) => (
  <group name={`Relaxed skewed ${kind}`}>
    <mesh position={[0.033, 0.003, 0]} castShadow>
      <boxGeometry args={[kind === "spoon" ? 0.1 : 0.135, 0.003, 0.011]} />
      <Steel />
    </mesh>
    {kind === "fork" ? (
      <>
        <mesh position={[-0.045, 0.003, 0]}>
          <boxGeometry args={[0.027, 0.003, 0.021]} />
          <Steel />
        </mesh>
        {[-1.5, -0.5, 0.5, 1.5].map((v) => (
          <mesh key={v} position={[-0.069, 0.003, v * 0.005]}>
            <boxGeometry args={[0.026, 0.002, 0.002]} />
            <Steel />
          </mesh>
        ))}
      </>
    ) : kind === "knife" ? (
      <mesh position={[-0.055, 0.004, 0]}>
        <boxGeometry args={[0.08, 0.004, 0.021]} />
        <Steel />
      </mesh>
    ) : (
      <mesh position={[-0.05, 0.004, 0]} scale={[0.024, 0.004, 0.015]}>
        <sphereGeometry args={[1, 20, 10]} />
        <Steel />
      </mesh>
    )}
  </group>
);
const Napkins = () => (
  <group name="Skewed folded paper napkins">
    {[0, 1, 2].map((i) => (
      <mesh
        key={i}
        position={[i * 0.002, 0.001 + i * 0.001, 0]}
        rotation={[0, i * 0.035, 0]}
        receiveShadow
      >
        <boxGeometry args={[0.14, 0.001, 0.15]} />
        <meshStandardMaterial
          color={i === 2 ? "#e9e3d4" : "#f3edde"}
          roughness={1}
        />
      </mesh>
    ))}
  </group>
);

export const AulaDiningDressing = ({ room }: { room: AulaRegistration }) => {
  const layout = useMemo(() => aulaDiningDressingLayout(room), [room]);
  return (
    <group name="Deterministically skewed Aula table dressing">
      {layout.thermoses.map((p) => (
        <group
          key={p.id}
          position={[p.table.x, AULA_TABLE_TOP, p.table.z]}
          rotation={[0, p.table.yaw, 0]}
        >
          <group position={[p.u, 0, p.v]} rotation={[0, p.yaw, 0]}>
            <Thermos />
          </group>
        </group>
      ))}
      <group
        position={[layout.hero.x, AULA_TABLE_TOP + 0.0005, layout.hero.z]}
        rotation={[0, layout.hero.yaw, 0]}
      >
        {layout.meal.map((p) => (
          <group key={p.kind} position={[p.u, 0, p.v]} rotation={[0, p.yaw, 0]}>
            {p.kind === "plate" ? (
              <Plate />
            ) : p.kind === "bowl" ? (
              <Dessert />
            ) : p.kind === "cup" ? (
              <Cup />
            ) : p.kind === "napkins" ? (
              <Napkins />
            ) : (
              <Cutlery kind={p.kind} />
            )}
          </group>
        ))}
      </group>
    </group>
  );
};
