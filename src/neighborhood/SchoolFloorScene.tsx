import { ClassroomLanding } from "./ClassroomLanding";
import { useSchoolData } from "./useSchoolData";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Interactive, useVideoConfig } from "remotion";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  OrthographicCamera,
  Plane,
  Vector3,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  schoolFloorInspection,
  floorPlanFrustum,
  planRibbons,
  type SchoolInspectionFloor,
} from "./schoolFloorInspection";
import { AulaInterior, AulaUpperLevel } from "./AulaInterior";
import { SchoolGymInterior } from "./SchoolGymInterior";
import { ClassroomInterior } from "./ClassroomInterior";
import { SchoolNorthHallway } from "./SchoolNorthHallway";
import { SchoolWestGroundHallway } from "./SchoolWestGroundHallway";
import { westGroundHallRegistration } from "./westGroundHallLayout";
import { SchoolWestHallway } from "./SchoolWestHallway";
import { SchoolAulaCellar } from "./SchoolAulaCellar";
import { aulaCellarBounds, cellarPoint } from "./aulaCellarLayout";
import { SchoolFoliageProvider } from "./SchoolFoliage";
import { aulaWorldPoint } from "./aulaLayout";
import { classroomWorldPoint } from "./classroomLayout";
import { hallwayWorld, NORTH_HALLWAY } from "./northHallwayLayout";
import { westHallLayout } from "./westHallLayout";
import { gymWorldPoint, gymRegistration } from "./schoolGymLayout";

type Plan = ReturnType<typeof schoolFloorInspection>;
const geometry = (positions: number[]) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
};
const PlanCamera = ({ plan }: { plan: Plan }) => {
  const { camera, gl } = useThree(),
    { width, height } = useVideoConfig();
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera))
      throw Error("School floor inspection requires an orthographic camera");
    const f = floorPlanFrustum(plan.bounds, width / height);
    camera.left = -f.width / 2;
    camera.right = f.width / 2;
    camera.top = f.height / 2;
    camera.bottom = -f.height / 2;
    camera.position.set(f.x, 90, f.z);
    camera.up.set(0, 0, -1);
    camera.lookAt(f.x, 0, f.z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const previous = gl.clippingPlanes;
    gl.clippingPlanes = [
      new Plane(new Vector3(0, 1, 0), -plan.band.bottom),
      new Plane(new Vector3(0, -1, 0), plan.band.top),
    ];
    return () => {
      gl.clippingPlanes = previous;
    };
  }, [camera, gl, plan, width, height]);
  return null;
};
const ShellSection = ({ plan }: { plan: Plan }) => {
  const meshes = useMemo(
    () => ({
      footprint: geometry(plan.footprint),
      outline: geometry(
        planRibbons(plan.outline, plan.band.bottom + 0.02, 0.07),
      ),
      walls: geometry(
        planRibbons(plan.section, plan.band.cut ?? plan.band.bottom, 0.18),
      ),
    }),
    [plan],
  );
  useEffect(
    () => () => Object.values(meshes).forEach((g) => g.dispose()),
    [meshes],
  );
  return (
    <group name="Existing school footprint and source-wall section; roofs omitted">
      <mesh geometry={meshes.footprint}>
        <meshBasicMaterial color="#e0e5e5" side={DoubleSide} />
      </mesh>
      <mesh geometry={meshes.outline}>
        <meshBasicMaterial color="#a0abad" side={DoubleSide} />
      </mesh>
      <mesh geometry={meshes.walls}>
        <meshBasicMaterial color="#4a6065" side={DoubleSide} />
      </mesh>
    </group>
  );
};
const FloorLabels = ({
  data,
  plan,
  level,
}: {
  data: NeighborhoodData;
  plan: Plan;
  level: SchoolInspectionFloor;
}) => {
  const { width, height } = useVideoConfig(),
    f = floorPlanFrustum(plan.bounds, width / height);
  const a = plan.aula,
    c = plan.classroom,
    h = westHallLayout(data);
  const labels: { text: string; point: Vector3 }[] = [];
  if (level === 0) {
    const g = westGroundHallRegistration(data);
    labels.push(
      {
        text: "Westflur · EG",
        point: g.world(g.width / 2, 0, g.length * 0.58),
      },
      {
        text: "Lehrerzimmer",
        point: g.world(g.teacherWest / 2, 0, g.teacherZ),
      },
      { text: "South exit", point: g.world(g.width / 2, 0, g.length - 1.6) },
    );
  }
  if (level === 1)
    labels.push(
      {
        text: "Turnhalle",
        point: gymWorldPoint(gymRegistration(data), [5, 0, 9]),
      },
      { text: "Aula", point: aulaWorldPoint(a, [a.width / 2, 0, 9]) },
      { text: "Service", point: aulaWorldPoint(a, [8.2, 0, -2.1]) },
      { text: "Westflur", point: aulaWorldPoint(a, [h.center, 0, 4]) },
      { text: "Nordflur", point: hallwayWorld([12, 0, NORTH_HALLWAY.guideZ]) },
    );
  if (level === 2)
    labels.push(
      { text: "Aula balcony", point: aulaWorldPoint(a, [a.width / 2, 0, 0.8]) },
      {
        text: "Aula · open void",
        point: aulaWorldPoint(a, [a.width / 2, 0, 9]),
      },
    );
  if (level === 4)
    labels.push({
      text: "Classroom · rooftop",
      point: classroomWorldPoint(c, [c.width / 2, 0, c.depth * 0.9]),
    });
  if (level === -1) {
    const cellar = aulaCellarBounds(data);
    labels.push({
      text: "Cellar access only",
      point: cellarPoint(
        data,
        (cellar.wallU + cellar.landingEndU) / 2,
        0,
        (cellar.outMin + cellar.outMax) / 2,
      ),
    });
  }
  return (
    <>
      {labels.map(({ text, point }) => (
        <div
          key={text}
          style={{
            position: "absolute",
            left: `${50 + ((point.x - f.x) / f.width) * 100}%`,
            top: `${50 + ((point.z - f.z) / f.height) * 100}%`,
            translate: "-50% -50%",
            padding: "5px 10px",
            backgroundColor: "#f9fcf2dc",
            border: "1px solid #c8d3cd",
            fontFamily: "Arial",
            fontSize: 21,
            color: "#243d42",
            whiteSpace: "nowrap",
          }}
        >
          {text}
        </div>
      ))}
    </>
  );
};
type Props = {
  level: number;
  title: string;
  note: string;
  showLabels: boolean;
};
const SchoolFloorInner = ({ level, title, note, showLabels }: Props) => {
  const { width, height } = useVideoConfig();
  const data = useSchoolData(
    "Loading the shared school floor geometry",
    "School floor data",
  );
  const floor = Math.round(
    Math.max(-1, Math.min(4, level)),
  ) as SchoolInspectionFloor;
  const plan = useMemo(
    () => (data ? schoolFloorInspection(data, floor) : null),
    [data, floor],
  );
  const f = plan ? floorPlanFrustum(plan.bounds, width / height) : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5f6f2" }}>
      {data && plan ? (
        <ThreeCanvas
          width={width}
          height={height}
          orthographic
          camera={{ near: 0.01, far: 250, position: [0, 90, 0], zoom: 1 }}
        >
          <color attach="background" args={["#f5f6f2"]} />
          <PlanCamera plan={plan} />
          <ambientLight intensity={1.6} />
          <directionalLight
            position={[20, 70, -30]}
            intensity={2.2}
            color="#fff6e8"
          />
          <ShellSection plan={plan} />
          <SchoolFoliageProvider data={data}>
            {plan.layers.main ? (
              <>
                <AulaInterior
                  data={data}
                  cutaway
                  lightsOn={false}
                  serviceDoorOpen={1}
                />
                <SchoolNorthHallway cutaway />
              </>
            ) : null}
            {plan.layers.upper ? <AulaUpperLevel data={data} /> : null}
            {plan.layers.west ? (
              <SchoolWestHallway data={data} cutaway />
            ) : null}
            {plan.layers.groundHall ? (
              <SchoolWestGroundHallway data={data} cutaway />
            ) : null}
            {plan.layers.gym ? <SchoolGymInterior data={data} cutaway /> : null}
            {plan.layers.classroom ? (
              <>
                <ClassroomInterior data={data} cutaway standalone />
                <ClassroomLanding data={data} cutaway />
              </>
            ) : null}
            {plan.layers.cellar ? <SchoolAulaCellar data={data} /> : null}
          </SchoolFoliageProvider>
        </ThreeCanvas>
      ) : null}
      {data && plan && showLabels ? (
        <FloorLabels data={data} plan={plan} level={floor} />
      ) : null}
      <Interactive.Div
        name="Floor inspection title"
        style={{
          position: "absolute",
          left: 46,
          top: 30,
          fontFamily: "Arial",
          color: "#233d43",
          fontSize: 42,
          fontWeight: 700,
        }}
      >
        {title}
      </Interactive.Div>
      <Interactive.Div
        name="Floor coverage and reconstruction status"
        style={{
          position: "absolute",
          left: 48,
          top: 88,
          maxWidth: 1420,
          fontFamily: "Arial",
          fontSize: 23,
          color: "#52656a",
        }}
      >
        {note}
      </Interactive.Div>
      <Interactive.Div
        name="North arrow"
        style={{
          position: "absolute",
          right: 60,
          top: 28,
          fontFamily: "Arial",
          fontSize: 34,
          color: "#233d43",
          textAlign: "center",
        }}
      >
        ↑<br />N
      </Interactive.Div>
      <Interactive.Div
        name="Floor inspection legend"
        style={{
          position: "absolute",
          left: 48,
          bottom: 57,
          fontFamily: "Arial",
          fontSize: 21,
          color: "#52656a",
        }}
      >
        Roofs and ceilings hidden · Gray: school footprint / interior not
        reconstructed · Original geometry retained
      </Interactive.Div>
      <Interactive.Div
        name="School geodata attribution"
        style={{
          position: "absolute",
          left: 48,
          bottom: 22,
          fontFamily: "Arial",
          fontSize: 17,
          color: "#607275",
        }}
      >
        © GeoBasis-DE / LVermGeo ST · dl-de/by-2-0 · © OpenStreetMap
        contributors · ODbL
      </Interactive.Div>
      {f ? (
        <div
          style={{
            position: "absolute",
            right: 65,
            bottom: 35,
            width: (10 / f.width) * width,
            borderBottom: "5px solid #314e54",
            fontFamily: "Arial",
            fontSize: 23,
            textAlign: "center",
            color: "#314e54",
            paddingBottom: 8,
          }}
        >
          10 m
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
export const SchoolFloorScene = Interactive.create({
  Component: SchoolFloorInner,
  layout: "absolute-fill",
  schema: {
    level: {
      type: "number",
      default: 1,
      min: -1,
      max: 4,
      integer: true,
      hiddenFromList: false,
      description:
        "Floor assignment: -1 cellar, 0 Erdgeschoss, 1–4 upper floors",
    },
    title: {
      type: "string",
      default: "1. OG",
      description: "Inspection title",
    },
    note: {
      type: "string",
      default: "Current modeled interiors",
      description: "Coverage note",
    },
    showLabels: {
      type: "boolean",
      default: true,
      description: "Show room and hallway labels",
    },
  },
});
