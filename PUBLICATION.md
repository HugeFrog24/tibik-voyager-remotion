# Publication boundary

The repository includes executable source, numerical regression fixtures, runtime
assets, required source-preservation inputs and license credits. It excludes
private footage, frame captures, annotated sketches, photo EXIF originals,
conversation/review notes, raw map-contributor dumps and machine-specific media
configuration. Public layout geometry is part of the project itself.

Research originals are retained locally under the ignored `.private/` directory.
They are outside Remotion's public asset tree and are not needed to preview,
bundle or run the public geometry regressions. Nothing in that directory should
be staged or uploaded. Existing runtime imagery/audio and the retained survey
inputs are unchanged. Author credits and data licenses remain in the project.

The seven designed school cover exports are authorized publication artwork,
retained at native resolution in `public/school-covers/`. Their manifest records
option 06 as selected and preserves integrity hashes for every alternative.
The editable source, bundled font, render plates and generator remain versioned.

Numerical classroom/gym fixtures include anonymous clip IDs, frame times and
integrity hashes. Separate local tests verify the original frame archive when it
is present; a public checkout skips only those two private-frame tests.

## Checks before publishing

```powershell
npm run check:publication
npm test
npm run test:python
npm run lint
npm run build
```

`check:publication` inventories Git publication candidates and reports forbidden
file types and local paths by location without echoing their contents. It
complements a credential scan; it does not replace one. This publication was
checked with Gitleaks 8.30.1 against Git history and the exact staged tree, using
redacted reports kept under the ignored outputs directory.

Optional research utilities use `.private/config/classroom-sources.json` and
`.private/config/media.json` for local media locations rather than hardcoded
drive/share paths. `PRIVATE_EVIDENCE_ROOT` can select an alternate private archive
for Python research tools. Configure these files locally if re-extracting private
references; never put the originals or configuration into `public/`.
