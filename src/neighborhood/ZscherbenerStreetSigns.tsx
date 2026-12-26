import { useEffect, useMemo } from "react";
import { CanvasTexture, DoubleSide, SRGBColorSpace } from "three";
import { FacadeRail } from "./FacadeRail";
import type { NeighborhoodData } from "./neighborhoodData";
import { streetSignGeometry } from "./streetSignGeometry";
import {
  zscherbenerSignsLayout,
  type StreetSignPlate,
} from "./zscherbenerSignsLayout";

/** Original vector drawing, not Street View pixels. Sign artwork is deliberately
 * schematic; weathering and nominal sizes follow the visible photo proportions. */
const signTexture = (p: StreetSignPlate) => {
  const c = document.createElement("canvas");
  c.width = p.kind === "name" ? 1024 : 512;
  c.height = p.kind === "name" ? 192 : p.kind === "zone-30" ? 768 : 512;
  if (["no-parking-zone-end", "pedestrian-zone", "bicycle-free"].includes(p.kind))
    c.height = Math.round((512 * p.sizeY) / p.width);
  const ctx = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  const fill = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
  };
  const line = (
    points: number[][],
    color: string,
    width: number,
    close = false,
  ) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const polygon = (points: number[][], color: string) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const circle = (x: number, y: number, radius: number, color: string) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  fill("#eeeeda");
  if (p.kind === "name") {
    fill("#315c89");
    ctx.strokeStyle = "#efefdd";
    ctx.lineWidth = 6;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = "#fffef0";
    ctx.font = "bold 82px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.text!, w / 2, h / 2 + 2, w - 56);
  } else if (p.kind === "no-stopping" || p.kind === "no-parking") {
    fill("#dfdfcd");
    circle(256, 256, 251, "#c34841");
    circle(256, 256, 211, "#3265a0");
    line(
      [
        [100, 100],
        [412, 412],
      ],
      "#c34841",
      38,
    );
    if (p.kind === "no-stopping")
      line(
        [
          [100, 412],
          [412, 100],
        ],
        "#c34841",
        38,
      );
  } else if (p.kind === "no-parking-zone-end") {
    fill("#e8e8da");
    ctx.strokeStyle = "#656c66";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    circle(256, h * 0.35, 145, "#949b95");
    circle(256, h * 0.35, 123, "#c2c7bf");
    line(
      [
        [161, h * 0.35 - 95],
        [351, h * 0.35 + 95],
      ],
      "#8b938b",
      22,
    );
    ctx.fillStyle = "#727b72";
    ctx.textAlign = "center";
    ctx.font = "bold 82px Arial";
    ctx.fillText("ZONE", 256, h * 0.83);
    for (let d = -80; d < 380; d += 40)
      line(
        [
          [d, h - 12],
          [d + 300, 12],
        ],
        "#a4aaa2",
        12,
      );
  } else if (p.kind === "priority") {
    fill("#e9e9d8");
    line(
      [
        [256, 7],
        [505, 256],
        [256, 505],
        [7, 256],
      ],
      "#737b76",
      5,
      true,
    );
    polygon(
      [
        [256, 74],
        [438, 256],
        [256, 438],
        [74, 256],
      ],
      "#e5bf49",
    );
  } else if (p.kind === "children" || p.kind === "yield") {
    fill("#b94740");
    polygon(
      p.kind === "yield"
        ? [
            [66, 39],
            [446, 39],
            [256, 440],
          ]
        : [
            [256, 68],
            [445, 474],
            [67, 474],
          ],
      "#eeeedd",
    );
    if (p.kind === "children") {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      circle(302, 234, 17, "#293333");
      circle(213, 280, 14, "#293333");
      for (const [points, width] of [
        [
          [
            [297, 259],
            [280, 310],
            [291, 351],
          ],
          19,
        ],
        [
          [
            [283, 276],
            [244, 290],
            [227, 307],
          ],
          14,
        ],
        [
          [
            [291, 277],
            [326, 289],
            [351, 320],
          ],
          14,
        ],
        [
          [
            [291, 346],
            [326, 391],
          ],
          15,
        ],
        [
          [
            [284, 338],
            [258, 380],
            [237, 400],
          ],
          15,
        ],
        [
          [
            [211, 300],
            [216, 343],
            [202, 374],
          ],
          15,
        ],
        [
          [
            [213, 316],
            [189, 334],
            [173, 327],
          ],
          11,
        ],
        [
          [
            [217, 313],
            [244, 303],
          ],
          11,
        ],
        [
          [
            [217, 343],
            [241, 371],
          ],
          12,
        ],
      ] as [number[][], number][])
        line(points, "#293333", width);
    }
  } else if (p.kind === "pedestrian-zone") {
    fill("#efefdf");
    ctx.strokeStyle="#37463e";ctx.lineWidth=7;ctx.strokeRect(10,10,w-20,h-20);
    circle(w/2,h*.37,w*.41,"#316993");
    circle(208,151,27,"#f6f5e7");circle(328,213,21,"#f6f5e7");
    line([[209,191],[205,285],[165,378]],"#f6f5e7",28);
    line([[205,281],[253,376]],"#f6f5e7",25);
    line([[206,206],[265,264],[307,247]],"#f6f5e7",20);
    line([[327,245],[327,308],[302,370]],"#f6f5e7",21);
    line([[327,307],[359,370]],"#f6f5e7",19);
    ctx.fillStyle="#26342e";ctx.font="bold 88px Arial";ctx.textAlign="center";ctx.fillText("ZONE",w/2,h*.89);
  } else if (p.kind === "bicycle-free") {
    fill("#efefdf");ctx.strokeStyle="#344239";ctx.lineWidth=7;ctx.strokeRect(8,8,w-16,h-16);
    for(const x of [165,340]){ctx.beginPath();ctx.arc(x,106,46,0,Math.PI*2);ctx.stroke();}
    line([[165,106],[218,36],[274,106],[165,106],[208,53],[295,53],[340,106],[303,23],[326,23]],"#344239",9);
    ctx.fillStyle="#26342e";ctx.font="bold 65px Arial";ctx.textAlign="center";ctx.fillText("frei",256,231);
  } else if (p.kind === "zone-30") {
    fill("#ecece0");
    ctx.strokeStyle = "#3e4742";
    ctx.lineWidth = 7;
    ctx.strokeRect(11, 11, 490, 746);
    circle(256, 284, 204, "#be4840");
    circle(256, 284, 170, "#f1f0e2");
    ctx.fillStyle = "#26322c";
    ctx.font = "bold 218px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("30", 256, 296);
    ctx.font = "bold 105px Arial";
    ctx.fillText("ZONE", 256, 622);
  } else if (p.kind === "dead-end") {
    fill("#315f97");
    ctx.fillStyle = "#f0efdc";
    ctx.fillRect(225, 146, 62, 300);
    ctx.fillStyle = "#bd4a42";
    ctx.fillRect(109, 66, 294, 91);
    ctx.strokeStyle = "#efefdf";
    ctx.lineWidth = 9;
    ctx.strokeRect(9, 9, 494, 494);
  } else if (p.kind === "calmed") {
    fill("#306391");
    ctx.strokeStyle = "#f0f0df";
    ctx.lineWidth = 10;
    ctx.strokeRect(9, 9, 494, 494);
    line(
      [
        [345, 305],
        [345, 132],
        [404, 77],
        [464, 132],
        [464, 305],
      ],
      "#efefdf",
      16,
    );
    line(
      [
        [330, 143],
        [404, 70],
        [478, 143],
      ],
      "#efefdf",
      16,
    );
    polygon(
      [
        [43, 343],
        [69, 284],
        [178, 284],
        [201, 343],
        [223, 353],
        [223, 405],
        [40, 405],
      ],
      "#efefdf",
    );
    circle(77, 409, 24, "#efefdf");
    circle(185, 409, 24, "#efefdf");
    circle(270, 182, 23, "#efefdf");
    line(
      [
        [270, 216],
        [270, 322],
        [240, 396],
      ],
      "#efefdf",
      22,
    );
    line(
      [
        [270, 319],
        [309, 389],
      ],
      "#efefdf",
      22,
    );
    line(
      [
        [224, 276],
        [270, 235],
        [315, 282],
      ],
      "#efefdf",
      18,
    );
    circle(359, 398, 19, "#efefdf");
  } else fill("#78817c");
  if (p.faded) {
    ctx.fillStyle = "#e2e5d7";
    ctx.globalAlpha = 0.47;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

export const Plate = ({
  p,
  mounted,
}: {
  p: StreetSignPlate;
  mounted: boolean;
}) => {
  const g = useMemo(() => streetSignGeometry(p.kind, p.width, p.sizeY), [p]);
  const texture = useMemo(() => signTexture(p), [p]);
  useEffect(
    () => () => {
      g.body.dispose();
      g.face.dispose();
      texture.dispose();
    },
    [g, texture],
  );
  const standOff = mounted ? 0.09 : 0;
  return (
    <group
      name={`Street plate: ${p.text ?? p.kind}`}
      position={[
        Math.sin(p.yaw) * standOff,
        p.height,
        Math.cos(p.yaw) * standOff,
      ]}
      rotation={[0, p.yaw, 0]}
    >
      <mesh geometry={g.body} position={[0, 0, 0.064]} castShadow>
        <meshStandardMaterial
          color="#9ba49c"
          roughness={0.65}
          metalness={0.55}
        />
      </mesh>
      <mesh geometry={g.face} position={[0, 0, 0.067]}>
        <meshStandardMaterial map={texture} roughness={0.7} />
      </mesh>
      {p.doubleFaced && (
        <mesh
          geometry={g.face}
          position={[0, 0, 0.061]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial map={texture} roughness={0.7} />
        </mesh>
      )}
      {[-0.06, 0.06].map((y) => (
        <mesh key={y} position={[0, y, 0.039]} castShadow>
          <boxGeometry args={[p.width * 0.45, 0.025, 0.035]} />
          <meshStandardMaterial
            color="#77867c"
            roughness={0.6}
            metalness={0.65}
          />
        </mesh>
      ))}
      {[-0.055, 0.055].map((y) => (
        <mesh key={y} position={[0, y, 0.069]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.004, 8]} />
          <meshStandardMaterial
            color="#c3c6b8"
            metalness={0.7}
            roughness={0.45}
          />
        </mesh>
      ))}
    </group>
  );
};

const ConcreteBin = ({ position }: { position: [number, number, number] }) => (
  <group name="Photo-interpreted open concrete litter bin" position={position}>
    <mesh position={[0, 0.32, 0]} castShadow>
      <cylinderGeometry args={[0.19, 0.17, 0.64, 24, 1, true]} />
      <meshStandardMaterial
        color="#a6aa98"
        roughness={0.98}
        side={DoubleSide}
      />
    </mesh>
    <mesh position={[0, 0.643, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.155, 0.194, 24]} />
      <meshStandardMaterial color="#b9bbac" roughness={0.92} />
    </mesh>
    <mesh position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.17, 24]} />
      <meshStandardMaterial color="#454d41" roughness={1} />
    </mesh>
  </group>
);

/** One code-controlled metric fixture layer; camera defaults remain independently
 * editable in Studio. No extra Canvas, wall-clock animation or global lights. */
export const ZscherbenerStreetSigns = ({
  data,
}: {
  data: NeighborhoodData;
}) => {
  const layout = useMemo(() => zscherbenerSignsLayout(data), [data]);
  return (
    <group name="Zscherbener to Tangermünder: surveyed signs and missed fixtures">
      {layout.sites.map((s) => (
        <group key={s.id} name={s.id} position={s.position}>
          {s.postHeight > 0 && (
            <FacadeRail
              a={[0, 0, 0]}
              b={[0, s.postHeight, 0]}
              radius={0.03}
              color="#a7b0a5"
            />
          )}
          {s.plates.map((p, i) => (
            <Plate key={i} p={p} mounted={Boolean(s.mount)} />
          ))}
        </group>
      ))}
      {layout.cabinets.map((c) => (
        <group
          key={c.id}
          name={`Electrical cabinet: ${c.id}`}
          position={c.position}
          rotation={[0, c.yaw, 0]}
        >
          <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
            <boxGeometry args={[c.width, c.height, c.depth]} />
            <meshStandardMaterial
              color="#bdc1b2"
              roughness={0.86}
              metalness={0.25}
            />
          </mesh>
          <mesh position={[0, 0.31, c.depth / 2 + 0.005]} castShadow>
            <boxGeometry args={[c.width - 0.045, 0.64, 0.012]} />
            <meshStandardMaterial color="#ad4644" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.817, c.depth / 2 + 0.005]}>
            <boxGeometry args={[c.width - 0.045, 0.35, 0.012]} />
            <meshStandardMaterial color="#dcdfd0" roughness={0.88} />
          </mesh>
          <mesh position={[c.width * 0.35, 0.57, c.depth / 2 + 0.022]}>
            <boxGeometry args={[0.019, 0.11, 0.021]} />
            <meshStandardMaterial
              color="#687367"
              metalness={0.5}
              roughness={0.66}
            />
          </mesh>
          {[0.2, 0.55, 0.91].map((y) => (
            <mesh key={y} position={[-c.width * 0.44, y, c.depth / 2 + 0.013]}>
              <boxGeometry args={[0.025, 0.07, 0.02]} />
              <meshStandardMaterial
                color="#9ca497"
                metalness={0.4}
                roughness={0.7}
              />
            </mesh>
          ))}
        </group>
      ))}
      {layout.bins.map((b, i) => (
        <ConcreteBin key={i} position={b.position} />
      ))}
    </group>
  );
};
