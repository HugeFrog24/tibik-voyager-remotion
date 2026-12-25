const HALLE_TIME_ZONE = "Europe/Berlin";
export type MovieClockConfig = {
  /** ISO date/time with explicit UTC offset, e.g. 2026-05-13T11:20:00+02:00. */
  start: string;
  /** World seconds per movie second: 1 = real time, 3600 = one hour/second. */
  timeScale: number;
};

/** Direct frame-to-instant mapping, independent of render order and machine time. */
export const movieTimeAtFrame = (
  clock: MovieClockConfig,
  frame: number,
  fps: number,
) => {
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(clock.start))
    throw new Error("Movie start must include Z or an explicit UTC offset.");
  const start = Date.parse(clock.start);
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(frame) ||
    !Number.isFinite(fps) ||
    fps <= 0 ||
    !Number.isFinite(clock.timeScale) ||
    clock.timeScale < 0
  )
    throw new Error("Invalid movie clock configuration.");
  const date = new Date(start + (frame / fps) * clock.timeScale * 1000);
  if (!Number.isFinite(date.getTime()))
    throw new Error("Movie clock exceeds the supported date range.");
  return date;
};
const formatter = new Intl.DateTimeFormat("de-DE", {
  timeZone: HALLE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
export const formatMovieTime = (date: Date) => formatter.format(date);

const clockFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: HALLE_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
/** Shared civil-time dial math for all future analog clocks; includes fractional hands. */
export const analogClockAngles = (date: Date) => {
  const parts = clockFormatter.formatToParts(date);
  const number = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)!.value);
  const seconds = number("second") + date.getUTCMilliseconds() / 1000;
  const minutes = number("minute") + seconds / 60;
  const hours = (number("hour") % 12) + minutes / 60;
  return {
    hour: (-hours * Math.PI) / 6,
    minute: (-minutes * Math.PI) / 30,
    second: (-seconds * Math.PI) / 30,
  };
};

export type SchoolCalendar = {
  from: string;
  through: string;
  holidays: readonly string[];
  breaks: readonly (readonly [string, string])[];
  schoolClosures?: readonly string[];
};
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: HALLE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
/** Unknown calendar years are explicit, so missing vacation data cannot cause a ring. */
export const schoolDayStatus = (
  date: Date,
  calendar: SchoolCalendar,
):
  | "school-day"
  | "weekend"
  | "holiday"
  | "school-break"
  | "school-closure"
  | "unknown" => {
  const day = dayFormatter.format(date);
  if (day < calendar.from || day > calendar.through) return "unknown";
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  if (weekday === 0 || weekday === 6) return "weekend";
  if (calendar.holidays.includes(day)) return "holiday";
  if (calendar.breaks.some(([from, through]) => day >= from && day <= through))
    return "school-break";
  if (calendar.schoolClosures?.includes(day)) return "school-closure";
  return "school-day";
};
