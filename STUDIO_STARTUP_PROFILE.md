# Studio startup profile — 2026-12-27

Retain the lazy-loading change: seven paired measurements of Studio opening the
current cover improved from **8.609 s to 7.369 s**, a **1.240 s / 14.4%** median
reduction. Every pair improved. This measures server startup through the ready
cover and sidebar, not 3D rendering speed. The structured evidence is in
[the profiling report](reports/studio-startup-profile-2026-12-27.json).

## Change and reason

`Root.tsx` still registers all **222** compositions and stills. All IDs, folders,
inspection views, inline default props, metadata callbacks, dimensions, frame
rates and durations remain intact. Only 13 inactive legacy/rig compositions use
Remotion's supported [`lazyComponent`](https://www.remotion.dev/docs/composition#component-or-lazycomponent)
property instead of eager component imports. School scenes and covers remain
eager. There are nine stable loader functions in `src/compositionLoaders.ts`;
each resolves the original component, without a scene wrapper. Stable imported
loaders also avoid changing loader identity when Studio edits defaults in Root.

The CPU profile identifies an existing module-level `assertFlightClearance()` in
`src/frog/FrogVoyagerScene.tsx`. Importing the inactive Voyager movie previously
ran dense flight/collision checks while opening a school cover. Dynamic imports
defer that work until Voyager is requested. The safety checks are unchanged.
The baseline profile contains the associated `headGap`, `headRigClearanceAt`
and quaternion/Euler work; the candidate startup profile does not.

This is a work deferral, with a first-use cost: an isolated import-only probe
measured the first deferred Voyager import at **1.356 s**, versus approximately
0.1 ms when already eagerly imported. The second import took approximately
0 ms in both variants. That probe is one observation of module import latency,
not a scene-ready or GPU benchmark. It fetched four additional script resources
totaling 424,668 decoded bytes. Neither variant requested external `/models/`
or `/neighborhood/` assets to open the cover; preventing media prefetch is not
the explanation for this improvement.

## Measurement

Baseline commit: `12842e2`. Baseline and candidate were separate worktrees, with
identical tracked assets, lockfile, dependency installation and configuration.
The final Root matches the measured candidate. Final cleanup removes only one
trailing blank line from the loader module; TypeScript emits identical JavaScript
before and after that cleanup. Measured and delivered SHA-256 hashes are recorded
in the JSON report.

Environment: Windows, Node 24.12.0, installed Remotion 4.0.551, the project's
Rspack configuration, Remotion's bundled Chrome Headless Shell 158 and ANGLE.
Viewport 1280 × 900, device scale factor 1. No dependencies were upgraded.

Each sample used a new Studio server and new browser with HTTP cache disabled.
The selected route was `/HalleSchoolCoverYellowCollage`. Seven alternating
baseline/candidate pairs reduced order bias. OS filesystem caches were warm;
this is not a reboot-cold disk benchmark. CPU profiling was a separate run,
outside the seven timing pairs.

Readiness required all 222 unique IDs, the selected composition, its thumbnail
images, loaded fonts, no pending Remotion render handles, 200 ms of stable ready
state and 250 ms of quiet asset requests. The timer begins immediately before
spawning Studio, after creating the otherwise identical empty browser.

| Metric, median of seven trials | Eager baseline | Lazy candidate |
| --- | ---: | ---: |
| Process start → cover ready | 8,609 ms | 7,369 ms |
| Navigation → sidebar/selected composition | 7,525 ms | 6,253 ms |
| Decoded initial JavaScript | 22,602,017 B | 21,921,908 B |
| Browser script CPU time | 2.063 s | 0.786 s |

The paired bootstrap 95% interval for the startup saving is 1,174–1,283 ms;
the exact paired sign-flip two-sided p-value is 0.015625. Server-ready and
bundling stages were essentially unchanged. Decoded JavaScript fell 680,109 B
(3.0%); script CPU fell 61.9%. Heap samples varied with garbage collection and
do not establish a memory improvement.

## Preservation checks and limits

- Official renderer inventories compare equal for all 222 compositions, including
  their complete runtime metadata and defaults.
- Eleven independently rendered native PNG pairs are byte-identical: the current
  cover, full-school movie departure frame, Voyager1, ImpactStudy, PlushFrogRig,
  ClawdRig, CapeStudentRig, VastSpaceStellarDrift, FrogVoyagerPortrait, its motion
  blur view and its safe-area view. Input props include architectural optical mode.
- The baseline and candidate Studio cover screenshots are also byte-identical.
- Existing composition/default-prop preservation and Studio default-prop codemod
  tests pass. The main-checkout release suite and static-check outcomes are
  recorded in the JSON report.
- Existing 4K and 1080p movie files were not re-exported or changed.

The full 3D Studio preview was not a reliable timing target in this headless
setup. The unchanged baseline stalled during observation. A global render-ready
probe also included hidden premounted scenes, so it was unsuitable for measuring
the visible full-film preview. Those probes, and a draw-instrumented probe, are
excluded from the accepted timing data. No claim is made about GPU throughput,
full-film preview startup or total first-visit time for inactive 3D scenes.
Native renderer snapshots validate image preservation separately.

## Local reproduction and retained artifacts

Operational scripts, raw measurements, resource lists, server logs, inventories,
CPU profiles and PNG pairs remain under the ignored
`outputs/studio-startup-profile/` directory. They are profiling artifacts, not
application dependencies. Its `baseline` and `candidate` worktrees preserve the
measured variants. The extra `profile-entry.ts` in each worktree is used only
by the import probe; ordinary Studio and snapshot runs use `src/index.ts`.

- `benchmark.mjs --mode final` produced the seven cover pairs named
  `final-{1..7}-{baseline,candidate}-HalleSchoolCoverYellowCollage.json`.
  Its subsequent 3D probes failed on the baseline and are excluded; stop after
  the cover pairs when repeating only this measurement.
- `benchmark.mjs --mode cpu` captures the separate CPU profiles.
- `import-probe.mjs` measures the first and cached Voyager imports from the cover.
- `validate.mjs` bundles both worktrees using the CLI/project configuration,
  compares runtime inventories and renders the eleven PNG pairs.

Run these scripts from the repository root with Node 24.12.0. They require the
existing local worktrees and use their own temporary Studio ports. The report
retains all seven paired samples, hashes and limitations independently of these
local files. No user Studio server or browser was terminated by the profiler.
