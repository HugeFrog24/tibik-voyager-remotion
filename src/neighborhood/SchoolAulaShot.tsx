import { Interactive } from "remotion";
import { AulaScene } from "./AulaScene";
import { SchoolStoryTime } from "./SchoolStoryTime";
import { SchoolShotCredits } from "./SchoolShotCredits";

const Inner = ({
  showAttribution = true,
  balcony = false,
}: {
  showAttribution?: boolean;
  balcony?: boolean;
}) => (
  <SchoolStoryTime shot={balcony ? "balcony" : "aula"}>
    <AulaScene
      view={balcony ? "balcony" : "stage"}
      lightsOn
      showLegend={false}
      aulaShot={balcony ? "balcony" : true}
    />
    {showAttribution ? <SchoolShotCredits /> : null}
  </SchoolStoryTime>
);
const attributionSchema = {
  showAttribution: {
    type: "boolean",
    default: true,
    hiddenFromList: false,
    description: "Source credits in standalone inspection",
  },
} as const;
export const SchoolAulaShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: attributionSchema,
});
const BalconyInner = ({
  showAttribution = true,
}: {
  showAttribution?: boolean;
}) => <Inner balcony showAttribution={showAttribution} />;
export const SchoolAulaBalconyShot = Interactive.create({
  Component: BalconyInner,
  layout: "absolute-fill",
  schema: attributionSchema,
});
