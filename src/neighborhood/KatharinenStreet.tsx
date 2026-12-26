import { useMemo, useEffect } from "react";
import { DataTexture, NoColorSpace, RepeatWrapping, RGBAFormat } from "three";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { katharinenStreetLayout } from "./katharinenStreetLayout";
import { groundPolygonRemainder } from "./groundPolygonDifference";
import { westPavingZones } from "./schoolWestGroundsLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { NeighborhoodData } from "./neighborhoodData";

export const KatharinenStreet = ({ data }: { data: NeighborhoodData }) => {
  const m = useMemo(() => {
    const layout = katharinenStreetLayout(data);
    const asphalt = groundSurfaceGeometry(
      data,
      [layout.road, layout.parking].map((polygon) => ({
        polygon,
        color: "#62676c",
        pitch: [1000, 1000],
        gap: 0,
      })),
      0.002,
    );
    const sidewalk = groundSurfaceGeometry(
      data,
      groundPolygonRemainder(
        layout.walks,
        westPavingZones()
          .filter((p) => p.polygon.some((v) => v[1] < -34))
          .map((p) => p.polygon),
      ).map((polygon) => ({
        polygon,
        color: "#a1a39a",
        pitch: [0.2, 0.1],
        gap: 0.005,
        stagger: true,
      })),
      0.003,
    );
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) {
      const value = Math.round(
        75 + groundNoise(i % 64, Math.floor(i / 64)) * 110,
      );
      pixels.set([value, value, value, 255], i * 4);
    }
    const grain = new DataTexture(pixels, 64, 64, RGBAFormat);
    grain.wrapS = grain.wrapT = RepeatWrapping;
    grain.colorSpace = NoColorSpace;
    grain.needsUpdate = true;
    return { ...layout, asphalt, sidewalk, grain };
  }, [data]);
  useEffect(
    () => () => {
      m.asphalt.dispose();
      m.sidewalk.dispose();
      m.grain.dispose();
    },
    [m],
  );
  return (
    <group name="Zerbster/Oebisfelder asphalt junction and frontage sidewalk">
      <mesh geometry={m.asphalt} receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={m.grain}
          bumpScale={0.005}
          roughness={0.96}
        />
      </mesh>
      <mesh geometry={m.sidewalk} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <FacadeBatch boxes={m.kerbs} />
    </group>
  );
};
