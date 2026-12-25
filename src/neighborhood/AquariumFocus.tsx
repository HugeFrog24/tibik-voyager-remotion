import {
  DepthOfField,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { aquariumShotFocus } from "./aquariumLayout";
import type { NeighborhoodData } from "./neighborhoodData";

/** Stateless lens focus; the composer only renders the requested Remotion frame. */
export const AquariumFocus = ({ data }: { data: NeighborhoodData }) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig(),
    focus = aquariumShotFocus(data, frame / fps);
  return (
    <EffectComposer multisampling={4} enableNormalPass={false} depthBuffer>
      <DepthOfField
        focusDistance={focus.distance}
        focusRange={focus.range}
        bokehScale={focus.bokehScale}
        resolutionScale={1}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};
