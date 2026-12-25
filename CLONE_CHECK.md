# Fresh checkout validation

Retested on 2026-12-25 in a separate Windows x64 checkout after fixing Studio
prop saving and upgrading Remotion. A fresh GitHub clone of `1df023e` received
the exact candidate patch; its Git tree matched the staged candidate before
installation. It had its own empty npm cache, installed dependencies, downloaded
headless browser and Python virtual environment. No private references,
environment files, node_modules, render caches or assets were copied from the
development checkout.

| Check | Result |
| --- | --- |
| `npm ci` | 427 packages installed; lockfile unchanged |
| `npm audit` | Zero vulnerabilities, including zero moderate findings |
| `npx remotion versions` | All Remotion packages aligned at 4.0.551 |
| `npm test` on Node 22.18.0, 24.24.0 and 26.15.1 | 184 passed, two private-frame tests skipped, zero failures on each runtime |
| `npm run lint` | ESLint and TypeScript passed |
| `npm run build` | Passed on Node 22.18.0 and 26.15.1 |
| Studio on a separate port | 133 unique composition IDs, no prop-saving warning or error overlay in the inspected rear view |
| Studio edit/save/reload | Edited the rear preset's inspection title, verified persistence after reload, then restored and saved the original value |
| Preset preservation | All 133 runtime presets, dimensions, timings and resolved props match the pre-fix baseline, including after the live save/restore test |
| Still exports | Katharinen rear facade, west ground hallway and Voyager1 rendered, were visually inspected and are byte-identical to the earlier clean-clone exports |
| Fresh headless browser | Downloaded into this checkout, then rendered successfully |
| `npm run test:python` | Three tests passed, including in an empty Python 3.15.3 virtual environment |
| `npm run check:publication` | Passed |
| Both Knip modes | Passed |

The original engines range incorrectly allowed Node 20.19 and 22.13: both
failed to run `.ts` tests with `ERR_UNKNOWN_FILE_EXTENSION`. The supported
minimum is now Node 22.18.0, which passed the full public suite, bundle and rear
still export. Node's [TypeScript documentation](https://nodejs.org/api/typescript.html)
records when type stripping became enabled by default. The README now includes
fresh-clone setup, validation commands and the optional/private boundaries.

The two earlier findings are resolved:

- Twenty-five inspection presets referenced shared metadata expressions, and
  five views used computed IDs in loops. These are now independent registrations
  with literal IDs and inline data, as required by
  [Remotion's source editor](https://www.remotion.dev/docs/troubleshooting/cannot-save-default-props).
  The IDs, default values, camera settings and timing are preserved. Tests use
  Remotion's own source reader for all 133 registrations and its save API to
  exercise edited-value round trips. Metadata types remain shared; preset data
  stays inline so each view can be edited independently in Studio.
- All Remotion packages were upgraded together from 4.0.550 to 4.0.551. The
  dependency graph now uses semver 7.8.6, resolving the five moderate entries
  associated with the [node-semver advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6).
  A fresh install's full `npm audit` reports zero findings; no forced override or
  audit suppression is used.

`tests/fixtures/composition-presets.json` records the reviewed preset values for
regression checks. Deliberate future changes to a preset also require reviewing
and updating its fixture hash; source formatting alone does not affect the hash.

This verifies a fresh filesystem checkout on the current Windows host, including
several Node runtimes. It is not a separate physical machine or an executed
Linux/macOS test. GPU drivers and system libraries on other hosts remain outside
this check. Full movie/audio export was not part of this smoke test.
