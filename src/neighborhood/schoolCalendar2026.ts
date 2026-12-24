import type { SchoolCalendar } from "./movieClock";

/** State-wide dates only; the school's movable closure days must be supplied separately.
 * Holidays: https://statistik.sachsen-anhalt.de/news/news-details/zahl-der-woche-253
 * https://www.landtag.sachsen-anhalt.de/fileadmin/Downloads/Terminuebersicht/2027_Terminuebersicht_Ausschusssitzungen/Terminuebersicht_LT_Ausschuesse_2026.pdf
 * Breaks: https://mb.sachsen-anhalt.de/api/media/Ferienregelung_2024_bis_2030.pdf?collection=document
 * Snapshot checked 2026-12-22. Ranges inclusive, local Europe/Berlin dates.
 */
export const SCHOOL_CALENDAR_2026: SchoolCalendar = {
  from: "2026-01-01", through: "2026-12-31",
  holidays: ["2026-01-01", "2026-01-06", "2026-04-03", "2026-04-06", "2026-05-01", "2026-05-14", "2026-05-25", "2026-10-03", "2026-10-31", "2026-12-25", "2026-12-26"],
  breaks: [["2025-12-22", "2026-01-05"], ["2026-01-31", "2026-02-06"], ["2026-03-30", "2026-04-04"], ["2026-05-26", "2026-05-29"],
    ["2026-07-04", "2026-08-14"], ["2026-10-19", "2026-10-30"], ["2026-12-21", "2027-01-02"]],
  // School's own 2026/27 calendar: https://www.sos-helmholtz.bildung-lsa.de/veranstaltungen-termine-/
  schoolClosures: ["2026-11-30"],
};
