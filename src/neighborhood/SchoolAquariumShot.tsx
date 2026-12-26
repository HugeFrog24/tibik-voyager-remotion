import { AbsoluteFill, Interactive } from "remotion";
import { AulaScene } from "./AulaScene";
import { SchoolStoryTime } from "./SchoolStoryTime";

const Inner = ({
  showAttribution = true,
  depthOfField = true,
}: {
  showAttribution?: boolean;
  depthOfField?: boolean;
}) => (
  <SchoolStoryTime shot="aquarium">
    <AbsoluteFill>
      <AulaScene
        view="west-aquarium"
        lightsOn
        showLegend={false}
        aquariumShot
        depthOfField={depthOfField}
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
    </AbsoluteFill>
  </SchoolStoryTime>
);

export const SchoolAquariumShot = Interactive.create({
  Component: Inner,
  layout: "absolute-fill",
  schema: {
    depthOfField: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Lens focus pull from the fish tank to the Braille board",
    },
    showAttribution: {
      type: "boolean",
      default: true,
      hiddenFromList: false,
      description: "Source credits in standalone inspection",
    },
  },
});
