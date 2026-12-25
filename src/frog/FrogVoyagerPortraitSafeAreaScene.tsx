import { SocialSafeArea } from "../SocialSafeArea";
import type { FC } from "react";
import { AbsoluteFill } from "remotion";
import { FrogVoyagerScene, type FrogVoyagerProps } from "./FrogVoyagerScene";

/** Editing overlay approximating the strictest common social-video UI footprint. */
export const FrogVoyagerPortraitSafeAreaScene: FC<FrogVoyagerProps> = (props) => <AbsoluteFill>
  <FrogVoyagerScene {...props} />
  <SocialSafeArea />
</AbsoluteFill>;
