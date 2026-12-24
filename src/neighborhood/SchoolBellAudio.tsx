import { useMemo } from "react";
import { Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { MovieClockConfig } from "./movieClock";
import { SCHOOL_CALENDAR_2026 } from "./schoolCalendar2026";
import { SCHOOL_BELL_DURATION_SECONDS, schoolBellEvents } from "./schoolBellSchedule";

export const SchoolBellAudio = ({ clock, closures = [] }: { clock: MovieClockConfig; closures?: string[] }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const events = useMemo(() => schoolBellEvents(clock, fps, durationInFrames, { ...SCHOOL_CALENDAR_2026,
    schoolClosures: [...(SCHOOL_CALENDAR_2026.schoolClosures ?? []), ...closures] }), [clock, fps, durationInFrames, closures]);
  return <>{events.map(event => <Sequence key={event.instant} from={event.frame}
    durationInFrames={Math.ceil(SCHOOL_BELL_DURATION_SECONDS * fps)} layout="none"
    name={`School bell · ${event.time} · ${event.lesson}. Stunde ${event.boundary}`}>
    <Html5Audio src={staticFile("neighborhood/halle-oebisfelder/school-bell.wav")} volume={1} />
  </Sequence>)}</>;
};
