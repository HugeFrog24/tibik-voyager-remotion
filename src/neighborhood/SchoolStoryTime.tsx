import { createContext, useContext, type ReactNode } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  schoolShotAnimationOffset,
  schoolShotTime,
  type SchoolFilmShot,
} from "./schoolFilmSchedule";
import { movieTimeAtFrame } from "./movieClock";

const Context = createContext<{
  instant: Date;
  animationOffset: number;
} | null>(null);
export const useSchoolStoryTime = () => useContext(Context);
/** Inspections have an explicit, seekable morning fallback without changing their lighting. */
export const useSchoolClockTime = (explicit?: Date) => {
  const story = useSchoolStoryTime(),
    frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    explicit ??
    story?.instant ??
    movieTimeAtFrame(
      { start: "2026-05-13T07:20:00+02:00", timeScale: 1 },
      frame,
      fps,
    )
  );
};
/** Local clip frames map to story time; physical walking/wind stay at film speed. */
export const SchoolStoryTime = ({
  shot,
  children,
}: {
  shot: SchoolFilmShot;
  children: ReactNode;
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <Context.Provider
      value={{
        instant: schoolShotTime(shot, frame, fps),
        animationOffset: schoolShotAnimationOffset(shot),
      }}
    >
      {children}
    </Context.Provider>
  );
};
