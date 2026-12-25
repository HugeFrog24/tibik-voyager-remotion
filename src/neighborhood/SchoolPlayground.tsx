import { populateInstances } from "./sceneGeometry";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Object3D,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  climbingFrameLayout,
  tableTennisLayout,
  northwestTennisBenchesLayout,
  type PlayBar,
  type PlayBox,
  type PlayPoint,
} from "./schoolPlaygroundLayout";

export const PlayBoxes = ({
  boxes,
  wood,
}: {
  boxes: PlayBox[];
  wood?: DataTexture;
}) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstances(ref.current, boxes, (object, box) => {
      object.position.set(...box.position);
      object.scale.set(...box.scale);
      object.rotation.set(0, box.rotationY ?? 0, 0);
      return new Color(box.color);
    });
  }, [boxes]);
  const timber = boxes[0]?.material === "wood";
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, boxes.length]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color="white"
        roughness={timber ? 0.88 : 0.82}
        bumpMap={timber ? wood : undefined}
        bumpScale={timber ? 0.0025 : 0}
      />
    </instancedMesh>
  );
};

export const PlayBars = ({ bars }: { bars: PlayBar[] }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const object = new Object3D(),
      up = new Vector3(0, 1, 0);
    bars.forEach((bar, i) => {
      const a = new Vector3(...bar.a),
        b = new Vector3(...bar.b),
        delta = b.clone().sub(a);
      object.position.copy(a).add(b).multiplyScalar(0.5);
      object.quaternion.setFromUnitVectors(up, delta.clone().normalize());
      object.scale.set(bar.radius, delta.length(), bar.radius);
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
      mesh.setColorAt(i, new Color(bar.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [bars]);
  const metal = bars[0]?.material === "metal";
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, bars.length]}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[1, 1, 1, 10]} />
      <meshStandardMaterial
        color="white"
        roughness={metal ? 0.43 : 0.9}
        metalness={metal ? 0.35 : 0}
      />
    </instancedMesh>
  );
};

const RopeKnots = ({ points }: { points: PlayPoint[] }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const object = new Object3D();
    object.scale.setScalar(0.035);
    points.forEach((p, i) => {
      object.position.set(...p);
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [points]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, points.length]}
      castShadow
    >
      <sphereGeometry args={[1, 8, 6]} />
      <meshStandardMaterial color="#a52e27" roughness={0.96} />
    </instancedMesh>
  );
};

export const SchoolPlayground = ({
  data,
  wood,
}: {
  data: NeighborhoodData;
  wood: DataTexture;
}) => {
  const model = useMemo(() => {
    const frame = climbingFrameLayout(data),
      table = tableTennisLayout(data);
    const roof = new BufferGeometry();
    roof.setAttribute("position", new Float32BufferAttribute(frame.roof, 3));
    roof.computeVertexNormals();
    const roofUv: number[] = [];
    for (let i = 0; i < frame.roof.length; i += 3)
      roofUv.push(frame.roof[i] / 0.6, frame.roof[i + 2] / 0.6);
    roof.setAttribute("uv", new Float32BufferAttribute(roofUv, 2));
    const slide = new BufferGeometry();
    slide.setAttribute(
      "position",
      new Float32BufferAttribute(frame.slidePositions, 3),
    );
    slide.setIndex(frame.slideIndices);
    slide.computeVertexNormals();
    const boxes = [...frame.boxes, ...table.boxes, ...northwestTennisBenchesLayout(data).flatMap(b=>b.boxes)],
      bars = [...frame.bars, ...table.bars];
    return {
      frame,
      roof,
      slide,
      boxes: ["wood", "concrete", "paint"].map((material) =>
        boxes.filter((box) => box.material === material),
      ),
      bars: ["wood", "rope", "metal"].map((material) =>
        bars.filter((bar) => bar.material === material),
      ),
    };
  }, [data]);
  useEffect(
    () => () => {
      model.roof.dispose();
      model.slide.dispose();
    },
    [model],
  );
  return (
    <group name="Sketch-guided timber climbing frame and outdoor table tennis">
      {model.boxes.map((boxes, i) => (
        <PlayBoxes key={i} boxes={boxes} wood={wood} />
      ))}
      {model.bars.map((bars, i) => (
        <PlayBars key={i} bars={bars} />
      ))}
      <RopeKnots points={model.frame.knots} />
      <mesh
        name="Pitched timber tower roof"
        geometry={model.roof}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#826141"
          roughness={0.92}
          bumpMap={wood}
          bumpScale={0.002}
          side={DoubleSide}
        />
      </mesh>
      <mesh
        name="Smooth north-facing stainless slide with raised sides"
        geometry={model.slide}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#b4bfbb"
          metalness={0.38}
          roughness={0.33}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
};
