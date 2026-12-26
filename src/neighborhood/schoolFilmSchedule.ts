import { movieTimeAtFrame, type MovieClockConfig } from "./movieClock.ts";
import { schoolBellEvents } from "./schoolBellSchedule.ts";
import { SCHOOL_CALENDAR_2026 } from "./schoolCalendar2026.ts";

/** Editorial fiction, using the existing eight-lesson bell timetable. Berlin CEST. */
const SCHOOL_FILM_DAY = "2026-05-13";
export type SchoolFilmPart = 1 | 2;
const SCHOOL_FILM_SCHEDULE = [
  {
    id: "establish",
    animationAt: 0,
    part: 1,
    bells: false,
    at: 0,
    seconds: 1.5,
    begin: "07:20",
    end: "07:21",
    activity: "School opens / north entrance",
  },
  {
    id: "arrival",
    animationAt: 3,
    part: 1,
    bells: false,
    at: 1.5,
    seconds: 10,
    begin: "07:21",
    end: "07:28",
    activity: "Walk to the west entrance",
  },
  {
    id: "door",
    animationAt: 13,
    part: 1,
    bells: false,
    at: 11.5,
    seconds: 3,
    begin: "07:28",
    end: "07:30",
    activity: "Stair landing and classroom 306 plate",
  },
  {
    id: "classroom",
    animationAt: 16,
    part: 1,
    bells: true,
    at: 14.5,
    seconds: 9,
    begin: "07:30",
    end: "08:15",
    activity: "First lesson",
  },
  {
    id: "aquarium",
    animationAt: 25,
    part: 1,
    bells: false,
    at: 23.5,
    seconds: 9,
    begin: "08:15",
    end: "08:20",
    activity: "Break / aquarium and braille board",
  },
  {
    id: "afternoon-establish",
    part: 2,
    bells: false,
    at: 0,
    seconds: 2,
    begin: "13:00",
    end: "13:00",
    activity: "Afternoon school entrance / lunch begins",
  },
  {
    id: "aula",
    part: 2,
    bells: false,
    at: 2,
    seconds: 8,
    begin: "13:00",
    end: "13:20",
    activity: "Lunch / Aula performance",
  },
  {
    id: "balcony",
    part: 2,
    bells: false,
    at: 10,
    seconds: 4,
    begin: "13:20",
    end: "13:25",
    activity: "Aula balcony before afternoon lessons",
  },
  {
    id: "gym",
    part: 2,
    bells: true,
    at: 14,
    seconds: 6,
    begin: "13:30",
    end: "14:15",
    activity: "Seventh lesson / physical education",
  },
  {
    id: "swing",
    part: 2,
    bells: false,
    at: 20,
    seconds: 8,
    begin: "15:10",
    end: "15:20",
    activity: "After the eighth lesson / courtyard swing",
  },
  {
    id: "drum",
    part: 2,
    bells: false,
    at: 28,
    seconds: 4,
    begin: "15:20",
    end: "15:21",
    activity: "Courtyard hand drum performance",
  },
  {
    id: "courtyard",
    part: 2,
    bells: false,
    at: 32,
    seconds: 5,
    begin: "15:25",
    end: "15:30",
    activity: "Afternoon courtyard",
  },
  {
    id: "sports",
    part: 2,
    bells: false,
    at: 37,
    seconds: 5,
    begin: "15:30",
    end: "15:35",
    activity: "Afternoon sports field",
  },
  {
    id: "departure",
    part: 2,
    bells: false,
    at: 42,
    seconds: 6,
    begin: "15:40",
    end: "15:41",
    activity: "West entrance departure / Transit and courtyard reveal",
  },
  {
    id: "katharinen-corner",
    part: 2,
    bells: false,
    at: 48,
    seconds: 5,
    begin: "15:41",
    end: "15:42",
    activity: "Katharinen southeast corner / homeward cut",
  },
] as const;
export type SchoolFilmShot = (typeof SCHOOL_FILM_SCHEDULE)[number]["id"];
export const schoolFilmShot = (id: SchoolFilmShot) =>
  SCHOOL_FILM_SCHEDULE.find((shot) => shot.id === id)!;
/** Editing a hook changes cut positions, not approved fish/wind animation phase.
 * Story clocks still derive from each shot's scheduled begin/end. */
export const schoolShotAnimationOffset = (id: SchoolFilmShot) => {
  const shot = schoolFilmShot(id);
  return "animationAt" in shot ? shot.animationAt : shot.at;
};
/** @internal Build/test inspection API: editorial browser cuts; export chunks stay6s. */
export const schoolFilmRenderCuts = (
  fps: number,
  part: SchoolFilmPart | "full",
) => {
  if (!Number.isFinite(fps) || fps <= 0) throw Error("Invalid render fps");
  const firstPartSeconds = Math.max(
    ...SCHOOL_FILM_SCHEDULE.filter((s) => s.part === 1).map(
      (s) => s.at + s.seconds,
    ),
  );
  return SCHOOL_FILM_SCHEDULE.filter(
    (s) => part === "full" || s.part === part,
  ).map((s) =>
    Math.round(
      (s.at + (part === "full" && s.part === 2 ? firstPartSeconds : 0)) * fps,
    ),
  );
};
const instant = (time: string) => `${SCHOOL_FILM_DAY}T${time}:00+02:00`;
const schoolShotClock = (id: SchoolFilmShot): MovieClockConfig => {
  const shot = schoolFilmShot(id);
  return {
    start: instant(shot.begin),
    timeScale:
      (Date.parse(instant(shot.end)) - Date.parse(instant(shot.begin))) /
      1000 /
      shot.seconds,
  };
};
export const schoolShotTime = (
  id: SchoolFilmShot,
  localFrame: number,
  fps: number,
) => movieTimeAtFrame(schoolShotClock(id), localFrame, fps);

/** Include only instants actually visited by an authored shot, never skipped lessons.
 * Ring recordings retain their natural duration, independently of story-time compression. */
export const schoolFilmBellEvents = (
  fps: number,
  durationInFrames: number,
  part: SchoolFilmPart = 1,
) =>
  SCHOOL_FILM_SCHEDULE.filter(
    (shot) => shot.part === part && shot.bells,
  ).flatMap((shot) => {
    const offset = Math.round(shot.at * fps);
    const frames = Math.min(
      Math.round(shot.seconds * fps),
      durationInFrames - offset,
    );
    if (frames <= 0) return [];
    return schoolBellEvents(
      schoolShotClock(shot.id),
      fps,
      frames,
      SCHOOL_CALENDAR_2026,
    )
      .filter((event) => event.frame >= 0)
      .map((event) => ({ ...event, frame: event.frame + offset }));
  });
