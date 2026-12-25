import { movieTimeAtFrame, type MovieClockConfig } from "./movieClock.ts";
import { schoolBellEvents } from "./schoolBellSchedule.ts";
import { SCHOOL_CALENDAR_2026 } from "./schoolCalendar2026.ts";

/** Editorial fiction, using the existing eight-lesson bell timetable. Berlin CEST. */
const SCHOOL_FILM_DAY = "2026-05-13";
const SCHOOL_FILM_SCHEDULE = [
  {
    id: "establish",
    at: 0,
    seconds: 6,
    begin: "07:20",
    end: "07:21",
    activity: "School opens / north entrance",
  },
  {
    id: "arrival",
    at: 6,
    seconds: 10,
    begin: "07:21",
    end: "07:28",
    activity: "Walk to the west entrance",
  },
  {
    id: "door",
    at: 16,
    seconds: 3,
    begin: "07:28",
    end: "07:30",
    activity: "Stair landing and classroom 306 plate",
  },
  {
    id: "classroom",
    at: 19,
    seconds: 9,
    begin: "07:30",
    end: "08:15",
    activity: "First lesson",
  },
  {
    id: "aquarium",
    at: 28,
    seconds: 5,
    begin: "08:15",
    end: "08:20",
    activity: "Break / aquarium and braille board",
  },
  {
    id: "aula",
    at: 33,
    seconds: 8,
    begin: "13:00",
    end: "13:20",
    activity: "Lunch / Aula performance",
  },
  {
    id: "balcony",
    at: 41,
    seconds: 4,
    begin: "13:20",
    end: "13:25",
    activity: "Aula balcony before afternoon lessons",
  },
  {
    id: "gym",
    at: 45,
    seconds: 6,
    begin: "13:30",
    end: "14:15",
    activity: "Seventh lesson / physical education",
  },
  {
    id: "swing",
    at: 51,
    seconds: 8,
    begin: "15:10",
    end: "15:20",
    activity: "After the eighth lesson / courtyard swing",
  },
  {
    id: "courtyard",
    at: 59,
    seconds: 5,
    begin: "15:20",
    end: "15:25",
    activity: "Afternoon courtyard",
  },
  {
    id: "sports",
    at: 64,
    seconds: 5,
    begin: "15:25",
    end: "15:30",
    activity: "Afternoon sports field",
  },
] as const;
export type SchoolFilmShot = (typeof SCHOOL_FILM_SCHEDULE)[number]["id"];
export const schoolFilmShot = (id: SchoolFilmShot) =>
  SCHOOL_FILM_SCHEDULE.find((shot) => shot.id === id)!;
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
export const schoolFilmBellEvents = (fps: number, durationInFrames: number) =>
  SCHOOL_FILM_SCHEDULE.flatMap((shot) => {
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
