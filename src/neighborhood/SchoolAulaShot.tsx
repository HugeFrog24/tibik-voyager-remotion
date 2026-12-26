import { Interactive } from "remotion";
import { AulaScene } from "./AulaScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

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
    {showAttribution ? (
      <div
        style={{
          position: "absolute",
          left: 24,
          bottom: 22,
          fontFamily: "Arial, sans-serif",
          fontSize: 12,
          color: "#35434a",
          background: "rgba(245,245,236,.85)",
          padding: "5px 8px",
        }}
      >
        © GeoBasis-DE / LVermGeo ST · dl-de/by-2-0 · © OpenStreetMap
        contributors · ODbL
      </div>
    ) : null}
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
