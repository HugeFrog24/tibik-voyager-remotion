import type { FC } from "react";
import { AbsoluteFill } from "remotion";
import { FrogVoyagerScene, type FrogVoyagerProps } from "./FrogVoyagerScene";
import type { Point3 } from "./rigMath";

import { VastSkyAccents, type VastSpaceDesign } from "./VastSkyAccents";
export type VastSpaceStudyProps = FrogVoyagerProps & { design: VastSpaceDesign };

const views: Record<VastSpaceDesign, { yaw: number; distance: number; aim: Point3; scale: number }> = {
  "quiet-void": { yaw: .45, distance: 36, aim: [5.5, 1.1, 0], scale: .13 },
  "remote-galaxy": { yaw: 2.7, distance: 42, aim: [-5.8, .2, 0], scale: .14 },
  "stellar-drift": { yaw: -1.08, distance: 40, aim: [5.7, -1.2, 0], scale: .11 },
};

/** Still-frame studies for a sparse, natural wide shot; not a new film pass. */
export const VastSpaceStudyScene: FC<VastSpaceStudyProps> = ({ design, ...props }) => {
  const view = views[design];
  return <AbsoluteFill>
    <FrogVoyagerScene {...props} cameraYaw={view.yaw} cameraDistance={view.distance} cameraAimOffset={view.aim} craftScale={view.scale} showHud={false} />
    <VastSkyAccents design={design} />
  </AbsoluteFill>;
};
