import { useEffect, useLayoutEffect, useState } from "react";
import {
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";
import type { NeighborhoodData } from "./neighborhoodData";

export const useSchoolData = (label: string, errorLabel: string) => {
  const [handle] = useState(() => delayRender(label));
  const [data, setData] = useState<NeighborhoodData | null>(null);
  useEffect(() => {
    let active = true;
    fetch(staticFile("neighborhood/halle-oebisfelder/scene.json"))
      .then((response) => {
        if (!response.ok) throw Error(`${errorLabel} HTTP ${response.status}`);
        return response.json();
      })
      .then((value) => {
        if (active) setData(value);
      })
      .catch((error) => {
        if (active) cancelRender(error);
      });
    return () => {
      active = false;
    };
  }, [errorLabel]);
  useLayoutEffect(() => {
    if (data) continueRender(handle);
  }, [data, handle]);
  return data;
};
