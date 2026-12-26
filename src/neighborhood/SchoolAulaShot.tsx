import { Interactive } from "remotion";
import { AulaScene } from "./AulaScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({ showAttribution = true }: { showAttribution?: boolean }) => (
  <SchoolStoryTime shot="aula">
    <AulaScene view="stage" lightsOn showLegend={false} aulaShot />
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
export const SchoolAulaShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
  },
});
