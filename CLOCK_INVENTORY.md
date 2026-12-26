# Clock and time-display inventory

Code/geometry inventory, including the user-requested classroom addition. A model
inventory cannot establish which unmodeled objects exist at the real school.

| Object                                               | Location / implementation                                                                              | Time source and action                                                                                                                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Analog wall clock                                    | Aula east wall, room-local `(width − 0.035, 3.85, 13.2)`; `AulaInterior.tsx`                           | Previously two fixed, off-center hand meshes. Now shared `SchoolWallClock`, hands pivoting at the center and driven by the scene's Berlin civil time.                                                                    |
| New round analog clock                               | Classroom west wall, centered above the washbasin/mirror; `classroomWallClock()`                       | 34 cm diameter; positive-X face toward the room; same civil-time source and hand math as the Aula. Added at the user's request, rather than asserted from a photograph.                                                  |
| High round wall unit, identity unconfirmed           | Classroom north details near the northeast bay; 27 cm circular face on a square backing, height 3.03 m | Clock-shaped candidate, but the original reference notes explicitly leave its function unknown. Retained as an unidentified round utility: no invented hands or clock function. It is separate from the new basin clock. |
| Digital date/time overlay                            | Dated Halle inspection compositions; `HalleNeighborhoodScene.tsx`                                      | Already uses `formatMovieTime(movieTime)`. Shares the instant used for sun/atmosphere and now the physical clocks. The main film keeps this overlay hidden.                                                              |
| Elapsed-time camera readouts, landscape and portrait | Separate Voyager film, `TechnicalCameraHUD.tsx` / `PortraitCameraHUD.tsx`                              | Frame-derived `T+… S` and frame counter. Mission elapsed time, not a local school-day wall clock; not present in the school movie.                                                                                       |
| Circular radar sweep / course graphic                | Same Voyager HUDs                                                                                      | Time-animated navigation graphics; not civil-time dials. Kept in their existing Voyager animation domain.                                                                                                                |

No additional analog/digital clock, wristwatch, stopwatch, gym scoreboard timer
or bell countdown was found in the procedural school, vehicle or residential
models. The sole packaged GLB is the Voyager probe, not a clock model.
Clock-position labels (`3:00`, `4:30`, etc.) in `fanBenchLayout.ts` describe seat
directions. Its circular stump rings, classroom sink drains, Turnhalle floor
sockets, manholes, traffic lamps and circular road signs are not clock faces.

## Shared story time

`schoolFilmSchedule.ts` is the proposed editorial school day, on 13 May 2026 in
Europe/Berlin. It preserves the existing eight-lesson bell timetable. Scene
instants are calculated directly from local clip frame/FPS, interpolating
proportionally within each shot and skipping off-screen hours at cuts. No
system clock, accumulated delta or browser playback timer is used.

`SchoolStoryTime` supplies one instant to daylight, sky, physical clock hands and
any digital scene readout. The film bell planner uses the same shot mappings;
it emits only bells whose instants are actually shown. The supplied bell
recording retains its natural speed; complete assemblies keep its full duration.
At the authored classroom
cut (film second 16 / frame 480), the scene starts at 07:30 and the first-lesson
bell starts at that same frame. Part 1 keeps the entire 07:30 recording; the
08:15 aquarium bell is deliberately omitted, as is its ambience duck. The
aquarium still starts at second 25 / frame 750 and story time 08:15. Part 2
starts its own timeline at 13:00, with a three-second afternoon establishment
holding that instant, then the Aula lunch panorama progressing from 13:00 to
13:20, followed by the balcony shot from 13:20 to 13:25. Clock hands and sun
share the same story instant throughout. The Turnhalle begins at second 15 /
frame 450, with the seventh-lesson bell at 13:30, and advances toward 14:15 over
six movie seconds. The existing gym has no physical clock or scoreboard timer;
its sunlight consumes the same story instant. The lunch/balcony opening is
silent apart from the ambience; the underlying eight-lesson timetable remains
available to other inspections. The retained allocation is 34 seconds for Part 1
and 43 for Part 2, of which the first 33 seconds are authored. Each may grow
to 60 seconds. Bell events use part-local coordinates to prevent morning events
from appearing in the afternoon export.

The courtyard swing follows at movie second 21 / frame 630, beginning at 15:10
and progressing to 15:20 over eight movie seconds. Its light and any visible
time-aware props share the scheduled instant. The shot has no added physical
clock and triggers no bell. The current 33-second assembly retains the full
8.012-second 13:30 bell recording across the gym/outdoor cut. The standalone
six-second gym inspection retains its 0.25-second end fade. Main playback uses
only the master bell event, avoiding doubling.

Walking, camera motion and wind use movie seconds rather than the accelerated
civil time. Existing undated inspections retain their original lighting and
use a seekable 07:20 clock fallback. Explicit inspection `movieClock` settings
override this fallback. Future time-telling props must consume the shared scene
instant / `useSchoolClockTime`, rather than hardcoding pointer angles or text.

The courtyard hand-drum shot begins at movie second 29 / frame 870, at 15:20,
and advances to 15:21 over four seconds. The drum impacts and hip/head dance
accents share movie-time events; the sunlight still uses the shared civil clock.
The later planned courtyard and sports shots move to seconds 33 and 38, starting
at 15:25 and 15:30. Drum playback adds no school-bell event.
