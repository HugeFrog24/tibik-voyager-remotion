import { useSchoolData } from "./useSchoolData";
import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Interactive, useVideoConfig } from "remotion";
import { PCFShadowMap } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { gymCameras, gymRegistration, gymWorldPoint } from "./schoolGymLayout";
import { SchoolGymInterior } from "./SchoolGymInterior";
import { SceneReflections } from "./SceneReflections";

type GymSceneProps = {
  view: "north" | "south" | "wall" | "map";
  lightsOn: boolean;
  showLegend: boolean;
};

const GymCamera = ({
  data,
  view,
}: {
  data: NeighborhoodData;
  view: GymSceneProps["view"];
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const r = gymRegistration(data),
      c = gymCameras(r, view);
    camera.position.copy(gymWorldPoint(r, c.eye));
    camera.lookAt(gymWorldPoint(r, c.target));
    camera.updateMatrixWorld();
  }, [camera, data, view]);
  return null;
};

export const SchoolGymScene = ({
  view,
  lightsOn,
  showLegend,
}: GymSceneProps) => {
  const { width, height } = useVideoConfig();
  const data = useSchoolData(
    "Loading registered Turnhalle shell",
    "Turnhalle data",
  );
  const room = useMemo(() => (data ? gymRegistration(data) : null), [data]);
  const focus = room
    ? gymWorldPoint(room, [room.width / 2, 2, room.length / 2])
    : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#e7e6df" }}>
      {data && room && focus ? (
        <ThreeCanvas
          width={width}
          height={height}
          camera={{
            near: 0.035,
            far: 250,
            fov: view === "map" ? 43 : view === "wall" ? 72 : 70,
          }}
          shadows={{ type: PCFShadowMap }}
        >
          <color
            attach="background"
            args={[view === "map" ? "#e7e6df" : "#d5e0dd"]}
          />
          <GymCamera data={data} view={view} />
          <ambientLight
            intensity={view === "map" ? 1.0 : 0.35}
            color="#f0f0dc"
          />
          <hemisphereLight args={["#e4f0f2", "#8a8067", 0.5]} />
          <directionalLight
            position={[focus.x + 18, focus.y + 20, focus.z - 8]}
            target-position={[focus.x, focus.y, focus.z]}
            intensity={1.1}
            color="#ffefcf"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-15}
            shadow-camera-right={15}
            shadow-camera-top={15}
            shadow-camera-bottom={-15}
            shadow-camera-near={0.5}
            shadow-camera-far={75}
            shadow-bias={-0.00005}
            shadow-normalBias={0.013}
          />
          <SchoolGymInterior
            data={data}
            standalone
            cutaway={view === "map"}
            lightsOn={lightsOn}
          />
          <SceneReflections />
        </ThreeCanvas>
      ) : null}
      {showLegend ? (
        <Interactive.Div
          name="Turnhalle map legend"
          style={{
            position: "absolute",
            left: 45,
            top: 34,
            fontFamily: "Arial, sans-serif",
            color: "#283a38",
            backgroundColor: "#f6f4eceb",
            padding: "20px 26px",
            borderRadius: 3,
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 600 }}>
            Turnhalle · March 2016
          </div>
          <div style={{ fontSize: 19, marginTop: 8 }}>
            West: corridor and climbing wall · East: high windows
          </div>
          <div style={{ fontSize: 17, marginTop: 8 }}>
            Permanent fixtures · dimensions interpreted from footage and the
            surveyed shell
          </div>
        </Interactive.Div>
      ) : null}
    </AbsoluteFill>
  );
};
