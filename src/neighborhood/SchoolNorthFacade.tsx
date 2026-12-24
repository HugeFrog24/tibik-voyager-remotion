import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  Object3D,
  Quaternion,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import {
  SCHOOL_NORTH,
  schoolNorthLayout,
  type EntranceRock,
  type RailSegment,
} from "./schoolNorthLayout";
import type { FacadeBox } from "./sceneTypes.ts";
import { terrainHeight, type NeighborhoodData } from "./neighborhoodData";
import { SchoolEntrancePaving } from "./SchoolEntrancePaving";
import { SchoolNorthLavender } from "./SchoolNorthLavender";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { SchoolLanternHead } from "./SchoolLantern";

const Boxes = ({
  boxes,
  roughness = 0.88,
  metalness = 0,
}: {
  boxes: FacadeBox[];
  roughness?: number;
  metalness?: number;
}) => {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const object = new Object3D();
    boxes.forEach((box, i) => {
      object.position.set(...box.position);
      object.scale.set(...box.scale);
      object.updateMatrix();
      mesh.current!.setMatrixAt(i, object.matrix);
      mesh.current!.setColorAt(i, new Color(box.color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [boxes]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, boxes.length]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color="white"
        roughness={roughness}
        metalness={metalness}
      />
    </instancedMesh>
  );
};

const Rail = ({ segment }: { segment: RailSegment }) => {
  const placement = useMemo(() => {
    const a = new Vector3(...segment.from),
      b = new Vector3(...segment.to);
    return {
      position: a.clone().add(b).multiplyScalar(0.5),
      length: a.distanceTo(b),
      quaternion: new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        b.sub(a).normalize(),
      ),
    };
  }, [segment]);
  return (
    <mesh
      position={placement.position}
      quaternion={placement.quaternion}
      castShadow
    >
      <cylinderGeometry
        args={[segment.radius, segment.radius, placement.length, 8]}
      />
      <meshStandardMaterial color="#7094b2" roughness={0.57} metalness={0.18} />
    </mesh>
  );
};

const EntrancePlaque = () => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 584;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Entrance plaque canvas unavailable");
    ctx.fillStyle = "#d4d3bc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#7b8373";
    ctx.lineWidth = 9;
    ctx.strokeRect(12, 12, 1256, 560);
    ctx.fillStyle = "#343d30";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 65px Arial";
    ctx.fillText("Landesbildungszentrum", 640, 130);
    ctx.font = "bold 61px Arial";
    ctx.fillText("für Blinde und Sehbehinderte", 640, 242);
    ctx.font = "bold 65px Arial";
    ctx.fillText("„Hermann von Helmholtz“", 640, 354);
    ctx.font = "58px Arial";
    ctx.fillText("Oebisfelder Weg 2", 640, 461);
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group name="Exact entrance plaque, intercom lens and canopy fittings">
      <mesh position={[2.45, 3.8, 1.395]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.29, 0.59]} />
        <meshStandardMaterial map={texture} roughness={0.78} />
      </mesh>
      <mesh position={[1.82, 3.34, 1.393]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.043, 0.043, 0.015, 24]} />
        <meshStandardMaterial
          color="#182b2c"
          roughness={0.24}
          metalness={0.3}
        />
      </mesh>
      {[-2.7, -0.9, 0.9, 2.7].map((x) => (
        <group key={x} position={[x, 4.405, 0.46]}>
          <mesh>
            <boxGeometry args={[1.43, 0.055, 0.21]} />
            <meshStandardMaterial color="#bdc7ba" />
          </mesh>
          <mesh position={[0, -0.034, 0]}>
            <boxGeometry args={[1.33, 0.02, 0.15]} />
            <meshStandardMaterial
              color="#e9eedb"
              emissive="#dbe7c9"
              emissiveIntensity={0.38}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const Mural = ({
  texture,
  lit = false,
}: {
  texture: Texture;
  lit?: boolean;
}) => {
  const geometry = useMemo(() => {
    // The full rectified photographic composite has the panel's exact 13:6 ratio.
    // The photograph's left maps to geographic east when viewing from the north.
    const positions: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    const cols = 24,
      rows = 12;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const u = c / cols,
          v = r / rows;
        positions.push(
          SCHOOL_NORTH.muralWidth * (0.5 - u),
          SCHOOL_NORTH.muralBottom + SCHOOL_NORTH.muralHeight * (1 - v),
          -0.132,
        );
        uv.push(u, 1 - v);
        if (r < rows && c < cols) {
          const a = r * (cols + 1) + c;
          indices.push(
            a,
            a + cols + 1,
            a + 1,
            a + 1,
            a + cols + 1,
            a + cols + 2,
          );
        }
      }
    }
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(positions, 3));
    result.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      name="Der Lebensbaum, 6.5 by 3 metres"
      receiveShadow={lit}
    >
      {lit ? (
        <meshStandardMaterial map={texture} roughness={0.96} />
      ) : (
        <meshBasicMaterial map={texture} toneMapped={false} />
      )}
    </mesh>
  );
};

export const ManholeCover = ({
  cover,
  lidColor = "#464943",
}: {
  cover: ReturnType<typeof schoolNorthLayout>["cover"];
  lidColor?: string;
}) => {
  const quaternion = useMemo(
    () =>
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        new Vector3(...cover.normal).normalize(),
      ),
    [cover.normal],
  );
  const tread = useMemo(() => {
    const boxes: FacadeBox[] = [];
    for (let i = -4; i <= 4; i++) {
      const offset = i * 0.052;
      const chord = 2 * Math.sqrt((cover.radius - 0.024) ** 2 - offset ** 2);
      boxes.push({
        position: [offset, 0.012, 0],
        scale: [0.008, 0.004, chord],
        color: "#575650",
      });
      boxes.push({
        position: [0, 0.012, offset],
        scale: [chord, 0.004, 0.008],
        color: "#575650",
      });
    }
    return boxes;
  }, [cover.radius]);
  return (
    <group
      name="Aerial-aligned entrance manhole"
      position={cover.position}
      quaternion={quaternion}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[cover.radius + 0.028, cover.collarRadius, 64]} />
        <meshStandardMaterial color="#a2a094" roughness={0.98} />
      </mesh>
      <mesh position={[0, 0.003, 0]} receiveShadow>
        <cylinderGeometry
          args={[cover.radius + 0.028, cover.radius + 0.028, 0.012, 64]}
        />
        <meshStandardMaterial
          color="#343735"
          roughness={0.86}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.007, 0]} receiveShadow>
        <cylinderGeometry args={[cover.radius, cover.radius, 0.006, 64]} />
        <meshStandardMaterial
          color={lidColor}
          roughness={0.92}
          metalness={0.22}
        />
      </mesh>
      <Boxes boxes={tread} roughness={0.88} metalness={0.35} />
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, 0.015, 0]}>
          <boxGeometry args={[0.042, 0.003, 0.086]} />
          <meshStandardMaterial color="#202722" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

const YellowRock = ({ rock }: { rock: EntranceRock }) => {
  const geometry = useMemo(() => {
    const result = new IcosahedronGeometry(1, 3);
    const position = result.getAttribute("position");
    const colors: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const bump =
        1 +
        0.1 * Math.sin(x * 7.1 + y * 5.3 + z * 4.7 + rock.seed) +
        0.055 * Math.cos(x * 13.2 - z * 8.3 + rock.seed * 2.3);
      position.setXYZ(
        i,
        x * bump + 0.07 * y * y,
        Math.max(-0.49, y * bump),
        z * bump,
      );
      const color = new Color("#d5bb25").multiplyScalar(
        0.9 + 0.13 * Math.sin(x * 22 + y * 18 + z * 16 + rock.seed),
      );
      colors.push(color.r, color.g, color.b);
    }
    result.setAttribute("color", new Float32BufferAttribute(colors, 3));
    result.computeVertexNormals();
    return result;
  }, [rock.seed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      position={rock.position}
      scale={rock.scale}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial vertexColors roughness={0.96} />
    </mesh>
  );
};

export const SchoolNorthFacade = ({
  muralTexture,
  data,
  muralLit = false,
}: {
  muralTexture: Texture;
  data: NeighborhoodData;
  muralLit?: boolean;
}) => {
  const ground = useMemo(
    () => (x: number, z: number) => {
      const worldX =
        SCHOOL_NORTH.origin[0] +
        Math.cos(SCHOOL_NORTH.yaw) * x +
        Math.sin(SCHOOL_NORTH.yaw) * z;
      const worldZ =
        SCHOOL_NORTH.origin[2] -
        Math.sin(SCHOOL_NORTH.yaw) * x +
        Math.cos(SCHOOL_NORTH.yaw) * z;
      return terrainHeight(data, worldX, worldZ) - SCHOOL_NORTH.origin[1];
    },
    [data],
  );
  const layout = useMemo(() => schoolNorthLayout(ground), [ground]);
  return (
    <group
      name="Photo-guided school north facade"
      position={SCHOOL_NORTH.origin}
      rotation={[0, SCHOOL_NORTH.yaw, 0]}
    >
      <SchoolEntrancePaving ground={ground} cover={layout.cover.position} />
      <SchoolNorthLavender ground={ground} />
      <Boxes boxes={layout.walls} />
      <Boxes boxes={layout.frames} roughness={0.65} metalness={0.1} />
      <FacadeBatch boxes={layout.glass} glass />
      <Boxes boxes={layout.details} roughness={0.78} />
      <Boxes boxes={layout.bikeStands} roughness={0.78} metalness={0.45} />
      <Boxes boxes={layout.bollards} roughness={0.88} metalness={0.12} />
      <EntrancePlaque />
      {layout.rocks.map((rock) => (
        <YellowRock key={rock.seed} rock={rock} />
      ))}
      <ManholeCover cover={layout.cover} />
      {layout.rails.map((segment, i) => (
        <Rail key={i} segment={segment} />
      ))}
      <Mural texture={muralTexture} lit={muralLit} />
      {[-4.7, 4.7].map((x) => (
        <group key={x} position={[x, 4.35, -4.1]}>
          <SchoolLanternHead />
        </group>
      ))}
    </group>
  );
};
