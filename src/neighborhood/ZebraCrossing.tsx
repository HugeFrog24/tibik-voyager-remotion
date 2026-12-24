import { useEffect, useMemo } from "react";
import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  Shape,
  ShapeGeometry,
  Texture,
  TubeGeometry,
  Vector3,
} from "three";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeRail } from "./FacadeRail";
import {
  ZEBRA_CROSSING as C,
  zebraCrossingLayout,
  zebraPoint,
} from "./zebraCrossingLayout";

const signShape = () => {
  const s = new Shape(),
    h = C.signSide / 2,
    r = 0.022;
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
};
const Sign = ({
  position,
  yaw,
  overhead,
  mirror,
  texture,
}: {
  position: [number, number, number];
  yaw: number;
  overhead: boolean;
  mirror: boolean;
  texture: Texture;
}) => {
  const g = useMemo(() => {
    const shape = signShape(),
      depth = overhead ? 0.12 : 0.003;
    const body = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 8,
    });
    body.translate(0, 0, -depth / 2);
    const face = new ShapeGeometry(shape, 8),
      flip = face.clone();
    for (const [geom, invert] of [
      [face, false],
      [flip, true],
    ] as const) {
      const p = geom.getAttribute("position"),
        uv = geom.getAttribute("uv");
      for (let i = 0; i < p.count; i++)
        uv.setXY(
          i,
          invert ? 0.5 - p.getX(i) / C.signSide : 0.5 + p.getX(i) / C.signSide,
          0.5 + p.getY(i) / C.signSide,
        );
    }
    return { body, face, flip, depth };
  }, [overhead]);
  useEffect(
    () => () => {
      g.body.dispose();
      g.face.dispose();
      g.flip.dispose();
    },
    [g],
  );
  return (
    <group
      name={
        overhead
          ? "Double-faced illuminated crossing sign, 750 mm square"
          : "Crossing sign, 750 mm square"
      }
      position={position}
      rotation={[0, yaw, 0]}
    >
      <mesh geometry={g.body} castShadow>
        <meshStandardMaterial color="#a6afb0" metalness={0.6} roughness={0.5} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh
          key={side}
          geometry={mirror !== side < 0 ? g.flip : g.face}
          position={[0, 0, side * (g.depth / 2 + 0.001)]}
          rotation={[0, side < 0 ? Math.PI : 0, 0]}
        >
          <meshStandardMaterial
            map={texture}
            roughness={0.5}
            emissive="white"
            emissiveMap={texture}
            emissiveIntensity={overhead ? 0.16 : 0.025}
          />
        </mesh>
      ))}
    </group>
  );
};
export const ZebraCrossing = ({
  data,
  signTexture,
}: {
  data: NeighborhoodData;
  signTexture: Texture;
}) => {
  const m = useMemo(() => zebraCrossingLayout(data), [data]);
  const paint = useMemo(
    () =>
      groundSurfaceGeometry(
        data,
        m.stripes.map((polygon) => ({
          polygon,
          color: "#eeeadd",
          pitch: [20, 20] as const,
          gap: 0,
        })),
        0.006,
      ),
    [data, m],
  );
  const mast = useMemo(
    () =>
      new TubeGeometry(
        new CatmullRomCurve3(
          m.mast.map(([u, y, v]) => {
            const [x, z] = zebraPoint(u, v);
            return new Vector3(x, y, z);
          }),
          false,
          "centripetal",
        ),
        72,
        0.065,
        12,
        false,
      ),
    [m],
  );
  useEffect(
    () => () => {
      paint.dispose();
      mast.dispose();
    },
    [paint, mast],
  );
  return (
    <group name="Zscherbener Strasse zebra crossing, roadside signs and curved overhead mast">
      <mesh geometry={paint} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.93} />
      </mesh>
      <mesh geometry={mast} castShadow>
        <meshStandardMaterial
          color="#8d999b"
          metalness={0.65}
          roughness={0.5}
        />
      </mesh>
      {m.signs.map((s, i) => {
        const [x, z] = zebraPoint(s.u, s.v),
          ground = m.ground(s.u, s.v),
          [faceX, faceZ] = zebraPoint(s.u - (s.overhead ? 0 : 0.09), s.v);
        return (
          <group key={i}>
            {s.overhead ? (
              <>
                {[-0.18, 0.18].map((d) => (
                  <FacadeRail
                    key={d}
                    a={[x, m.armTop, z + d]}
                    b={[x, s.centerY + C.signSide / 2, z + d]}
                    color="#879295"
                    radius={0.018}
                  />
                ))}
                <mesh
                  position={[x, m.armTop + 0.035, z]}
                  rotation={[0, m.yaw, 0]}
                  castShadow
                >
                  <boxGeometry args={[0.68, 0.1, 0.26]} />
                  <meshStandardMaterial
                    color="#79888d"
                    metalness={0.45}
                    roughness={0.5}
                  />
                </mesh>
              </>
            ) : i === 1 ? (
              <FacadeRail
                a={[x, ground - 0.04, z]}
                b={[x, s.centerY + C.signSide / 2 + 0.05, z]}
                radius={0.038}
                color="#9ba5a6"
              />
            ) : null}
            <Sign
              position={[faceX, s.centerY, faceZ]}
              yaw={m.yaw}
              overhead={s.overhead}
              mirror={s.mirror}
              texture={signTexture}
            />
          </group>
        );
      })}
    </group>
  );
};
