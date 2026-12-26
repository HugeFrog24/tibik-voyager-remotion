import { appendBox } from "./boxLayout";
import { useMemo } from "react";
import { CanvasTexture } from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes.ts";
import {
  AULA_SERVICE,
  aulaDoors,
  aulaWardrobePavilion,
  type AulaRegistration,
} from "./aulaLayout";
import { GLASS_MATERIAL } from "./glassMaterials";
import { AulaKitchen } from "./AulaKitchen";
import { serviceRoomShell } from "./aulaConnectionLayout";
import { AulaServiceConnection } from "./AulaServiceConnection";

/** User's north service elevation: open pass-through, separate staff room,
 * matte door light, timber coat-hook area and support. Dimensions are estimates. */
export const AulaServiceArea = ({
  room: r,
  wood,
  cutaway,
  lightsOn,
  serviceDoorOpen,
}: {
  room: AulaRegistration;
  wood: CanvasTexture;
  cutaway: boolean;
  lightsOn: boolean;
  serviceDoorOpen: number;
}) => {
  const h = AULA_SERVICE.hatch,
    staff = AULA_SERVICE.room,
    pane = AULA_SERVICE.doorPane;
  const model = useMemo(() => {
    const timber: FacadeBox[] = [],
      silver: FacadeBox[] = [],
      walls: FacadeBox[] = serviceRoomShell(r, cutaway),
      accents: FacadeBox[] = [];
    const add = appendBox;
    // Wall-mounted timber apron, with a silver ledge passing through the REAL hole.
    add(timber, h.u, 0.52, 0.045, h.width + 0.1, 1.02, 0.08, "#c29b67");
    for (const s of [-1, 1])
      add(
        timber,
        h.u + s * (h.width / 2 + 0.035),
        h.bottom + h.height / 2,
        -0.06,
        0.07,
        h.height + 0.14,
        0.29,
        "#ba925b",
      );
    add(
      timber,
      h.u,
      h.bottom + h.height + 0.035,
      -0.06,
      h.width + 0.14,
      0.07,
      0.29,
      "#ba925b",
    );
    add(
      silver,
      h.u,
      AULA_SERVICE.countertop.height,
      0.035,
      h.width + 0.18,
      AULA_SERVICE.countertop.thickness,
      AULA_SERVICE.countertop.depth,
      "#bbc2c0",
    );
    // Three partly lowered blind strips, not glass or an opaque back panel.
    for (let i = 0; i < 3; i++)
      add(
        timber,
        h.u,
        h.bottom + h.height - 0.035 - i * 0.06,
        0.047,
        h.width - 0.016,
        0.052,
        0.045,
        "#bd945c",
      );
    add(
      timber,
      h.u,
      h.bottom + h.height + 0.065,
      0.072,
      h.width + 0.18,
      0.075,
      0.09,
      "#a97b46",
    );

    // Service door leaf is genuinely pierced for its matte glass light.
    const door = aulaDoors(r).find((d) => d.id === "north-service")!,
      leaf = door.width - 0.018;
    const side = (leaf - pane.width) / 2,
      top = pane.bottom + pane.height;
    add(
      timber,
      door.u,
      pane.bottom / 2,
      0.015,
      leaf,
      pane.bottom,
      0.05,
      "#c19a64",
    );
    add(
      timber,
      door.u,
      (door.height + top) / 2,
      0.015,
      leaf,
      door.height - top - 0.012,
      0.05,
      "#c19a64",
    );
    for (const s of [-1, 1])
      add(
        timber,
        door.u + s * (pane.width / 2 + side / 2),
        pane.bottom + pane.height / 2,
        0.015,
        side,
        pane.height,
        0.05,
        "#c19a64",
      );
    add(silver, door.u, 0.79, 0.055, leaf - 0.13, 0.22, 0.022, "#aeb6b4");
    add(silver, door.u + 0.23, 0.8, 0.1, 0.31, 0.025, 0.035, "#d1d6d3");

    // The wardrobe is a coat-hook rail on a clear wall, not a row of cupboards.
    add(timber, 2.25, 1.46, 0.08, 3.9, 0.28, 0.1, "#bd945c");
    for (let i = 0; i < 10; i++) {
      const x = 0.53 + i * 0.38;
      add(silver, x, 1.35, 0.17, 0.014, 0.17, 0.014, "#626f68");
      add(silver, x, 1.28, 0.21, 0.014, 0.025, 0.09, "#626f68");
      add(silver, x, 1.315, 0.25, 0.014, 0.075, 0.014, "#626f68");
    }
    const p = AULA_SERVICE.pillar,
      pavilion = aulaWardrobePavilion(r),
      supportHeight = r.balcony - 0.18;
    add(
      timber,
      p.x,
      supportHeight / 2,
      0.13,
      p.width,
      supportHeight,
      p.depth,
      "#b98e56",
    );
    add(
      timber,
      2.39,
      pavilion.beams[0].position[1],
      0.12,
      4.76,
      0.17,
      0.4,
      "#ba915b",
    );
    // User correction: deepen the surround into an open pavilion. The rail and
    // all ten hooks above retain their original positions, dimensions and finish.
    timber.push(...pavilion.posts, ...pavilion.beams);
    if (!cutaway) timber.push(pavilion.canopy);
    // Menu/pinboard at the east/right end; no invented menu or personal names.
    add(timber, r.width - 0.6, 1.34, 0.037, 0.97, 1.39, 0.06, "#80613e");
    add(accents, r.width - 0.6, 1.34, 0.076, 0.86, 1.28, 0.025, "#d9b746");
    return { timber, silver, walls, accents };
  }, [r, h, pane, cutaway]);
  const door = aulaDoors(r).find((d) => d.id === "north-service")!;
  return (
    <group name="North open serving hatch and staff room — corrected user sketch">
      <FacadeBatch boxes={model.walls} />
      <FacadeBatch boxes={model.timber} surfaceMap={wood} />
      <FacadeBatch boxes={model.accents} />
      <AulaKitchen room={r} lightsOn={lightsOn} cutaway={cutaway} />
      <AulaServiceConnection
        room={r}
        lightsOn={lightsOn}
        cutaway={cutaway}
        doorOpen={serviceDoorOpen}
      />
      {/* Metal material retains a silver reflection, rather than a gray wooden drawer front. */}
      {model.silver.map((b, i) => (
        <mesh key={i} position={b.position} receiveShadow castShadow>
          <boxGeometry args={b.scale} />
          <meshStandardMaterial
            color={b.color}
            metalness={0.75}
            roughness={0.3}
          />
        </mesh>
      ))}
      <mesh
        name="Frosted staff-door glass only; serving hatch remains unglazed"
        position={[door.u, pane.bottom + pane.height / 2, 0.015]}
      >
        <boxGeometry args={[pane.width, pane.height, 0.012]} />
        <meshPhysicalMaterial
          {...GLASS_MATERIAL}
          color="#a1c7ce"
          roughness={0.58}
          transmission={0.86}
          attenuationDistance={0.15}
        />
      </mesh>
      {lightsOn ? (
        <pointLight
          position={[h.u, 1.8, staff.back + 1.15]}
          intensity={5}
          distance={5}
          decay={2}
          color="#f1fbff"
        />
      ) : null}
    </group>
  );
};
