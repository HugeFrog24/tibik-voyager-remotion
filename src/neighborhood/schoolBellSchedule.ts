import {
  movieTimeAtFrame,
  schoolDayStatus,
  type MovieClockConfig,
  type SchoolCalendar,
} from "./movieClock.ts";

/** User-confirmed eight-lesson timetable; the first/last boundary rings too. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const SCHOOL_LESSONS = [
  ["07:30", "08:15"],
  ["08:25", "09:10"],
  ["09:30", "10:15"],
  ["10:25", "11:10"],
  ["11:20", "12:05"],
  ["12:15", "13:00"],
  ["13:30", "14:15"],
  ["14:25", "15:10"],
] as const;
/** Unmodified user recording: 353325 sample frames at 44100 Hz. */
export const SCHOOL_BELL_DURATION_SECONDS = 353325 / 44100;
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const offsetFormat = new Intl.DateTimeFormat("en", {
  timeZone: "Europe/Berlin",
  timeZoneName: "longOffset",
});

// School days never include Sunday's DST transitions; all sixteen timetable
// times share the civil day's noon offset. No host-local Date constructors.
const bellInstant = (day: string, time: string) => {
  const zone = offsetFormat
    .formatToParts(new Date(`${day}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName")!.value;
  const match = zone.match(/GMT([+-])(\d{2}):(\d{2})/);
  const offset = match
    ? (Number(match[2]) * 60 + Number(match[3])) * (match[1] === "+" ? 1 : -1)
    : 0;
  return Date.parse(`${day}T${time}:00Z`) - offset * 60_000;
};
export const schoolBellEvents = (
  clock: MovieClockConfig,
  fps: number,
  durationInFrames: number,
  calendar: SchoolCalendar,
) => {
  const start = movieTimeAtFrame(clock, 0, fps).getTime();
  if (clock.timeScale === 0) return [];
  const durationFrames = Math.ceil(SCHOOL_BELL_DURATION_SECONDS * fps);
  const from = dayFormat.format(movieTimeAtFrame(clock, -durationFrames, fps));
  const through = dayFormat.format(
    movieTimeAtFrame(clock, durationInFrames - 1, fps),
  );
  const first = from < calendar.from ? calendar.from : from,
    last = through > calendar.through ? calendar.through : through;
  const events: {
    frame: number;
    instant: number;
    day: string;
    time: string;
    lesson: number;
    boundary: "start" | "end";
  }[] = [];
  for (
    let cursor = Date.parse(`${first}T12:00:00Z`);
    cursor <= Date.parse(`${last}T12:00:00Z`);
    cursor += 86_400_000
  ) {
    const date = new Date(cursor),
      day = date.toISOString().slice(0, 10);
    if (schoolDayStatus(date, calendar) !== "school-day") continue;
    SCHOOL_LESSONS.forEach(([begin, end], i) => {
      for (const [time, boundary] of [
        [begin, "start"],
        [end, "end"],
      ] as const) {
        const instant = bellInstant(day, time),
          frame = Math.round(
            ((instant - start) / 1000 / clock.timeScale) * fps,
          );
        if (frame < durationInFrames && frame + durationFrames > 0)
          events.push({ frame, instant, day, time, lesson: i + 1, boundary });
      }
    });
  }
  return events.sort((a, b) => a.frame - b.frame);
};
