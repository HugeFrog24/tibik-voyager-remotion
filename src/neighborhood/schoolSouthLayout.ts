import {
  type NeighborhoodData,
  type SchoolSouthFacade,
} from "./neighborhoodData.ts";
import {
  courtyardPanels,
  facadePanel,
  insideCourtyardPolygon,
} from "./schoolCourtyardLayout.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import {
  groundLevelEntrance,
  schoolEntranceOpening,
  type GroundLevelEntrance,
} from "./schoolEntranceLayout.ts";

export type SouthPanel = FacadePanel & { source: SchoolSouthFacade };
export type SouthEntrance = GroundLevelEntrance;

/** Fifteen interpreted window modules; portals line up with the three corridor axes. */
export const southEntrances = (
  panel: FacadePanel,
  data: NeighborhoodData,
): SouthEntrance[] => {
  const pitch = (panel.bounds.right - panel.bounds.left) / 15;
  return [2, 7, 12].map((bay) => {
    const center = panel.bounds.left + (bay + 0.5) * pitch;
    return groundLevelEntrance(panel, data, center, 3.24);
  });
};

export const southPanels = (data: NeighborhoodData): SouthPanel[] =>
  data.schoolSouthFacades.map((source) => {
    if (source.profile === "teaching-three") {
      const [panel] = courtyardPanels([
        {
          ...source,
          courtyard: "south exposed middle block",
          profile: "teaching-three",
        },
      ]);
      panel.openings.forEach((opening) => {
        opening.layout = "four-over-two";
      });
      return { ...panel, source };
    }
    const panel = { ...facadePanel(source), source };
    const { left, right, bottom } = panel.bounds,
      span = right - left;
    if (source.profile === "teaching-front") {
      const pitch = span / 15;
      for (let bay = 0; bay < 15; bay++) {
        const x = left + (bay + 0.5) * pitch,
          width = pitch - 0.28;
        panel.openings.push({
          x,
          y: bottom + 4.8 + 1.35 / 2,
          width,
          height: 1.35,
          panes: 4,
          layout: "four-over-two",
        });
        if (![2, 7, 12].includes(bay))
          panel.openings.push({
            x,
            y: bottom + 0.72 + 1.65 / 2,
            width,
            height: 1.65,
            panes: 4,
            layout: "four-over-two",
          });
      }
      southEntrances(panel, data).forEach((entry) =>
        panel.openings.push(schoolEntranceOpening(entry)),
      );
    } else if (source.profile === "teaching-upper") {
      // Above the connector roofs, complete the same upper row as the adjacent courtyard panels.
      const width = Math.min(3.3, span - 0.5),
        y = 8.349 + 6.74 + 1.7 / 2,
        x = (left + right) / 2;
      if (
        [-1, 1].every((sx) =>
          [-1, 1].every((sy) =>
            insideCourtyardPolygon(
              x + sx * (width / 2 + 0.09),
              y + sy * (1.7 / 2 + 0.12),
              panel.polygon,
            ),
          ),
        )
      ) {
        panel.openings.push({
          x,
          y,
          width,
          height: 1.7,
          panes: 4,
          layout: "four-over-two",
        });
      }
    }
    return panel;
  });
