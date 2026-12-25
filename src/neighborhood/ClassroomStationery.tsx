import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { CLASSROOM, type classroomDesks } from "./classroomLayout";
import {
  classroomStationery,
  type StationeryItem,
} from "./classroomStationeryLayout";

const Block = ({
  at,
  size,
  color,
}: {
  at: [number, number, number];
  size: [number, number, number];
  color: string;
}) => (
  <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.75} />
  </mesh>
);
const Paper = ({ item: p }: { item: StationeryItem }) => (
  <>
    <Block
      at={[0, 0.0004, 0]}
      size={[p.length, 0.0008, p.width]}
      color={p.color}
    />
    <Block
      at={[0, p.height / 2, 0]}
      size={[p.length - 0.007, p.height - 0.0016, p.width - 0.007]}
      color="#eeeee3"
    />
    {p.kind === "folder" ? (
      <>
        <Block
          at={[0, p.height - 0.0004, 0]}
          size={[p.length, 0.0008, p.width]}
          color={p.color}
        />
        <Block
          at={[0, p.height + 0.0012, p.width / 2 - 0.022]}
          size={[p.length - 0.004, 0.0005, 0.028]}
          color="#f0eee3"
        />
        <Block
          at={[-0.015, p.height + 0.002, p.width / 2 - 0.02]}
          size={[0.09, 0.0014, 0.005]}
          color="#b7bcb8"
        />
      </>
    ) : (
      <>
        <Block
          at={[0, p.height - 0.0004, 0]}
          size={[p.length - 0.007, 0.0008, p.width - 0.007]}
          color="#eeeee6"
        />
        <Block
          at={[-p.length / 2 + 0.011, p.height + 0.0006, 0]}
          size={[0.018, 0.0013, p.width]}
          color="#d2d3cb"
        />
        {Array.from({ length: 10 }, (_, i) => (
          <Block
            key={i}
            at={[-0.12 + i * 0.024, p.height + 0.0007, 0]}
            size={[0.0005, 0.0003, p.width - 0.02]}
            color="#aebdcd"
          />
        ))}
      </>
    )}
  </>
);
const WritingTool = ({ item: p }: { item: StationeryItem }) => (
  <group position={[0, p.height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
    <mesh>
      <cylinderGeometry
        args={[
          p.length / 2,
          p.length / 2,
          p.width - 0.025,
          p.kind === "pencil" ? 6 : 12,
        ]}
      />
      <meshStandardMaterial color={p.color} roughness={0.45} />
    </mesh>
    <mesh position={[0, -p.width / 2 + 0.008, 0]} rotation={[0, 0, Math.PI]}>
      <coneGeometry args={[p.length / 2, 0.024, 10]} />
      <meshStandardMaterial
        color={p.kind === "pencil" ? "#c7ae7f" : "#afb6b4"}
        roughness={0.5}
      />
    </mesh>
    <mesh position={[0, -p.width / 2 - 0.004, 0]} rotation={[0, 0, Math.PI]}>
      <coneGeometry args={[0.0015, 0.006, 8]} />
      <meshStandardMaterial color="#303739" />
    </mesh>
    <Block
      at={[0.003, p.width / 2 - 0.023, 0]}
      size={[0.002, 0.033, 0.002]}
      color={p.kind === "pencil" ? "#c58986" : "#acb8bb"}
    />
  </group>
);
const PencilCase = ({ item: p }: { item: StationeryItem }) => (
  <>
    <mesh
      position={[0, 0.0185, 0]}
      rotation={[Math.PI / 2, 0, 0]}
      scale={[1, 1, 0.52]}
      castShadow
    >
      <capsuleGeometry args={[0.035, 0.135, 4, 12]} />
      <meshStandardMaterial color={p.color} roughness={0.96} />
    </mesh>
    <Block at={[0, 0.037, 0]} size={[0.002, 0.0018, 0.15]} color="#464e53" />
    {[-1, 1].map((s) => (
      <Block
        key={s}
        at={[s * 0.004, 0.0375, 0]}
        size={[0.001, 0.001, 0.15]}
        color="#b9b9ad"
      />
    ))}
    <Block
      at={[0.009, 0.039, 0.06]}
      size={[0.009, 0.002, 0.018]}
      color="#bbc1bc"
    />
  </>
);
const ClassRegister = ({ item: p }: { item: StationeryItem }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 430;
    c.height = 608;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#204c8c";
    ctx.fillRect(0, 0, 430, 608);
    ctx.strokeStyle = "rgba(10,25,55,.2)";
    for (let i = -608; i < 430; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 608, 608);
      ctx.stroke();
    }
    ctx.fillStyle = "#eeeede";
    ctx.fillRect(90, 115, 250, 150);
    ctx.fillStyle = "#263345";
    ctx.textAlign = "center";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("Klassenbuch", 215, 151);
    ctx.textAlign = "left";
    ctx.font = "15px sans-serif";
    ["Schule", "Schuljahr", "Klasse"].forEach((label, i) => {
      ctx.fillText(label, 105, 185 + i * 29);
      ctx.fillRect(105, 191 + i * 29, 215, 1);
    });
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <Block
        at={[0, 0.013, 0]}
        size={[p.length - 0.006, 0.022, p.width - 0.006]}
        color="#e9e5d8"
      />
      {[0.001, 0.025].map((y) => (
        <Block
          key={y}
          at={[0, y, 0]}
          size={[p.length, 0.002, p.width]}
          color={p.color}
        />
      ))}
      <Block
        at={[0, 0.013, p.width / 2 - 0.003]}
        size={[p.length, 0.024, 0.006]}
        color="#14345f"
      />
      <mesh position={[0, 0.0262, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[p.width, p.length]} />
        <meshStandardMaterial map={map} roughness={0.8} />
      </mesh>
    </>
  );
};
export const ClassroomStationery = ({
  desk,
}: {
  desk: ReturnType<typeof classroomDesks>[number];
}) => {
  const { id, kind, depth, width, lamp } = desk;
  const items = useMemo(
    () => classroomStationery({ id, kind, depth, width, lamp }),
    [id, kind, depth, width, lamp],
  );
  return (
    <group
      name={`Seeded stationery for ${desk.id}`}
      position={[0, CLASSROOM.desktopTop + 0.0005, 0]}
    >
      {items.map((p, i) => (
        <group
          key={i}
          name={p.kind}
          position={[p.x, 0, p.z]}
          rotation={[0, p.yaw, 0]}
        >
          {p.kind === "register" ? (
            <ClassRegister item={p} />
          ) : p.kind === "case" ? (
            <PencilCase item={p} />
          ) : p.kind === "pen" || p.kind === "pencil" ? (
            <WritingTool item={p} />
          ) : (
            <Paper item={p} />
          )}
        </group>
      ))}
    </group>
  );
};
