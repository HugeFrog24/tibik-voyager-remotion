import { useEffect, useMemo } from "react";
import { PlayBars, PlayBoxes } from "./SchoolPlayground";
import { groundSurfaceGeometry, groundNoise } from "./groundSurfaceGeometry";
import { DataTexture, RepeatWrapping, RGBAFormat, NoColorSpace } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  RED_GRAVEL_COURT,
  SPORTS_TABLE_PAD,
  sportsLayout,
} from "./schoolSportsLayout";
import { FacadeRail } from "./FacadeRail";
import { RUNNING_TRACK, runningTrackLayout } from "./runningTrackLayout";
import { SchoolSportsDetails } from "./SchoolSportsDetails";
import { sportsGoalsLayout } from "./sportsGoalsLayout";
import { SportsSideFixtures } from "./SportsSideFixtures";
import { SportsCornerGarden } from "./SportsCornerGarden";
import { themePathStrip } from "./schoolPathTheme";

export const SchoolSports = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => sportsLayout(data), [data]);
  const track = useMemo(runningTrackLayout, []);
  const goals = useMemo(() => sportsGoalsLayout(data), [data]);
  const gravelBump = useMemo(() => {
    const pixels = new Uint8Array(128 * 128 * 4);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const grain = Math.floor(
          55 + groundNoise(Math.floor(x / 4), Math.floor(y / 4)) * 170,
        );
        const i = (y * 128 + x) * 4;
        pixels.set([grain, grain, grain, 255], i);
      }
    const t = new DataTexture(pixels, 128, 128, RGBAFormat);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = NoColorSpace;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => gravelBump.dispose(), [gravelBump]);
  const surfaces = useMemo(
    () => ({
      track: groundSurfaceGeometry(
        data,
        track.surfaces.map((p) => ({
          polygon: p.polygon,
          color: p.color,
          pitch: [0.3, 0.3] as const,
          gap: 0,
        })),
        0.003,
      ),
      trackPaint: groundSurfaceGeometry(
        data,
        track.paint.map((p) => ({
          polygon: p.polygon,
          color: RUNNING_TRACK.white,
          pitch: [50, 50] as const,
          gap: 0,
        })),
        0.008,
      ),
      pad: groundSurfaceGeometry(
        data,
        [
          {
            polygon: SPORTS_TABLE_PAD,
            color: "#9c9e8e",
            pitch: [0.45, 0.45],
            gap: 0.007,
          },
        ],
        0.003,
      ),
      runwayPath: groundSurfaceGeometry(data, themePathStrip(model.runwayPath), 0.003),
      gravel: groundSurfaceGeometry(
        data,
        [
          {
            polygon: RED_GRAVEL_COURT.field,
            color: "#9b7167",
            pitch: [0.32, 0.32],
            gap: 0,
          },
        ],
        0.002,
      ),
      gravelPaint: groundSurfaceGeometry(
        data,
        model.gravelMarkings.map((polygon) => ({
          polygon,
          color: "#e0dfd0",
          pitch: [50, 50] as const,
          gap: 0,
        })),
        0.006,
      ),
      court: groundSurfaceGeometry(
        data,
        [
          {
            polygon: model.court,
            color: "#87897a",
            pitch: [0.8, 0.8],
            gap: 0.002,
          },
        ],
        0.003,
      ),
      paint: groundSurfaceGeometry(
        data,
        model.markings.map((polygon) => ({
          polygon,
          color: "#d7d9c8",
          pitch: [50, 50] as const,
          gap: 0,
        })),
        0.006,
      ),
    }),
    [data, model, track],
  );
  useEffect(
    () => () => {
      Object.values(surfaces).forEach((g) => g.dispose());
    },
    [surfaces],
  );
  return (
    <group name="Eastern sports field table tennis and basketball court">
      <SportsSideFixtures data={data}/>
      <SportsCornerGarden data={data}/>
      <SchoolSportsDetails data={data} grain={gravelBump} />
      {goals.map((goal) => (
        <group
          key={goal.end}
          name={`${goal.end < 0 ? "West" : "East"} inward-facing soccer goal`}
        >
          <PlayBars bars={goal.frame} />
          <PlayBars bars={goal.net} />
        </group>
      ))}
      <group name="Satellite-registered two-lane running loop with aqua bends">
        <mesh geometry={surfaces.track} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={0.95}
            bumpMap={gravelBump}
            bumpScale={0.0015}
          />
        </mesh>
        <mesh geometry={surfaces.trackPaint} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.91} />
        </mesh>
      </group>
      <mesh geometry={surfaces.gravel} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={1}
          bumpMap={gravelBump}
          bumpScale={0.009}
        />
      </mesh>
      <mesh geometry={surfaces.gravelPaint} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <mesh geometry={surfaces.pad} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <mesh name="Paved link from table-tennis island to runway" geometry={surfaces.runwayPath} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <mesh geometry={surfaces.court} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.98} />
      </mesh>
      <mesh geometry={surfaces.paint} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.91} />
      </mesh>
      <PlayBoxes
        boxes={[...model.table.boxes, ...model.benches, ...model.boxes]}
      />
      <PlayBars bars={[...model.table.bars, ...model.bars]} />
      {model.baskets.map(({ rim }, i) => (
        <group key={i} position={rim}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.225, 0.018, 8, 40]} />
            <meshStandardMaterial color="#b75f37" roughness={0.68} />
          </mesh>
          {Array.from({ length: 12 }, (_, n) => {
            const a = (n / 12) * Math.PI * 2,
              b = a + Math.PI / 6;
            return (
              <group key={n}>
                {[
                  [a, b],
                  [a, a - Math.PI / 6],
                ].map(([start, end], j) => (
                  <FacadeRail
                    key={j}
                    a={[Math.cos(start) * 0.22, -0.025, Math.sin(start) * 0.22]}
                    b={[Math.cos(end) * 0.13, -0.4, Math.sin(end) * 0.13]}
                    radius={0.005}
                    color="#c7c9b8"
                  />
                ))}
              </group>
            );
          })}
          <mesh position={[0, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.13, 0.004, 5, 24]} />
            <meshStandardMaterial color="#c7c9b8" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
