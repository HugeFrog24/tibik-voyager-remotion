# Fresh checkout validation

Tested the GitHub revision `e9b619e` in a separate Windows x64 checkout on
2026-12-25. The clone came from the remote, with its own empty npm cache,
installed dependencies, downloaded headless browser and Python virtual
environment. No private references, environment files, node_modules, render
caches or assets were copied from the development checkout.

| Check | Result |
| --- | --- |
| `npm ci` | 433 packages installed; lockfile unchanged |
| `npm test` on Node 22.18.0, 24.24.0 and 26.15.1 | 182 passed, two private-frame tests skipped, zero failures on each runtime |
| `npm run lint` | ESLint and TypeScript passed |
| `npm run build` | Passed on Node 22.18.0 and 26.15.1 |
| Studio on a separate port | 133 unique composition IDs, no error overlay or console errors in the inspected rear view |
| Still exports | Katharinen rear facade, west ground hallway and Voyager1 rendered and were visually inspected |
| Fresh headless browser | Downloaded into this checkout, then rendered successfully |
| `npm run test:python` | Three tests passed, including in an empty Python 3.15.3 virtual environment |
| `npm run check:publication` | Passed |

The original engines range incorrectly allowed Node 20.19 and 22.13: both
failed to run `.ts` tests with `ERR_UNKNOWN_FILE_EXTENSION`. The supported
minimum is now Node 22.18.0, which passed the full public suite, bundle and rear
still export. Node's [TypeScript documentation](https://nodejs.org/api/typescript.html)
records when type stripping became enabled by default. The README now includes
fresh-clone setup, validation commands and the optional/private boundaries.

Two existing issues were observed separately from startup:

- Some inspection presets use shared expressions in `defaultProps`. They preview
  and render, but Studio shows a warning that it cannot save edited default props
  back to the source. Edit their defaults in `src/Root.tsx`, or supply a props file
  when rendering. See [Remotion's explanation](https://www.remotion.dev/docs/troubleshooting/cannot-save-default-props).
- `npm audit` reports five moderate entries in the Remotion tooling dependency
  chain, all tracing to the same [node-semver advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6).
  No high or critical entries were reported. No dependency upgrade was made as
  part of this checkout test.

This verifies a fresh filesystem checkout on the current Windows host, including
several Node runtimes. It is not a separate physical machine or an executed
Linux/macOS test. GPU drivers and system libraries on other hosts remain outside
this check. Full movie/audio export was not part of this smoke test.
