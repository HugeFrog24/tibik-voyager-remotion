# Code duplication and quality audit

Both requested passes are complete. Shared implementation logic and verified dead
code were cleaned up; the school layout, furniture placements and camera routes
retain their original numeric snapshots. Broad clone/style reports are **not
zero**, and are retained for review rather than described as a clean-code proof.

## Research and coverage

The first pass used jscpd 5.4.4 and Knip 6.58.0. After its regressions and Studio
checks finished, the queued second pass researched and ran these five tools:

| Tool | Purpose and configuration |
| --- | --- |
| [PMD CPD 7.30.0](https://pmd.github.io/pmd/pmd_userdocs_cpd.html) | Independent token clone engine, 30-token minimum; TypeScript/TSX, JavaScript/MJS/CJS and Python |
| [SonarJS 4.2.3](https://github.com/SonarSource/SonarJS) | All 296 exposed rules enabled, with TypeScript project information; source, tests, scripts and root JS configs |
| [dependency-cruiser 18.9.1](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md) | Recommended strict rules, including type-only dependencies, plus render-to-tooling/dev-package boundaries |
| [Ruff 0.17.8](https://docs.astral.sh/ruff/linter/) | `ALL`, preview rules; separate correctness/suspicious scan; all 15 authored Python files |
| [Vulture 2.16](https://github.com/jendrikseipp/vulture) | Source and tests together, lowest supported confidence 60%, sorted by size |

Vendor code, node_modules, rendered output, caches and temporary tool installations
are excluded from authored-code analysis. Original survey XML and derived plans
remain in jscpd's raw scan so their matches are visible. The literal Remotion
composition registrations remain independently editable.

### jscpd settings and semantic models

Read the [main documentation](https://github.com/kucherenko/jscpd),
[Rust CLI reference](https://github.com/kucherenko/jscpd/blob/master/docs/rust.md)
and [embedding-model calibration](https://jscpd.dev/project/benchmarks/embedding-models).
There is no single “most paranoid” preset: complementary passes are necessary.

- Strict and weak token passes, minimum 3 lines / 30 tokens, 20 MB file limit.
- Blind identifier normalization, ignored literals/annotations, up to 3 gap lines,
  and function syntax similarity 0.65 / minimum 10 nodes.
- Experimental Type-4 semantic detection with **two local models**:
  CodeRankEmbed, cross-language/same-language thresholds **0.35 / 0.55**;
  jina-embeddings-v2-base-code, **0.50 / 0.65**. These thresholds are below their
  documented calibrated defaults to increase recall.
- Auxiliary jscpd dead-code analysis was also reviewed. Its Python public-variable
  and test-callback findings were checked against actual consumers.

The embedding models were downloaded once and inference ran locally. Project code
was not uploaded to an embedding service. Lower thresholds deliberately return
many related but non-equivalent geometry functions; a similarity score alone is
not permission to combine two models.

PMD's rename/literal switches are language-specific and do not apply to this
project's TS/Python lexers. jscpd supplies that coverage. PMD 7.30 ignores `.tsx`,
`.mjs` and `.cjs` suffixes during collection, so `audit-cpd.mjs` creates
byte-identical aliases under outputs and records their original paths. Its final
file lists cover 228 TS/TSX, 18 JS/config/tooling and 15 Python files. No lexical
errors were accepted as a successful scan.

### Knip scope

Read [CLI](https://knip.dev/reference/cli),
[configuration](https://knip.dev/reference/configuration),
[issue types](https://knip.dev/reference/issue-types),
[production mode](https://knip.dev/features/production-mode) and
[JSDoc tags](https://knip.dev/reference/jsdoc-tsdoc-tags).
Both full-project and strict production scans ran with no suppression file.
Entry/subpath exports, namespace exports/types, cycles and configuration hints
are included. CLI/test/build scripts are explicit entry points.

Only verified test/build inspection APIs carry `@internal`: they have actual
consumers in the full scan but are outside the render graph. `ffmpeg` and `java`
are declared external operating-system binaries, not fictitious npm dependencies.

## Changes made

- Narrowed 28 unused exports and 6 unused exported types; removed two unreferenced
  pure helpers. Retained test/build APIs in their correct scope. Moved classroom
  fit/clearance reporting helpers into scripts/lib.
- Removed 7 runtime import cycles by separating Aula and ground-hall cameras from
  foundational layouts. The second tool wave also exposed 5 cycles through
  type-only edges; shared facade/box/ground types now live in dependency-free
  modules. Three.js addon resolution uses package exports rather than a false
  missing-module exception.
- Consolidated four identical scene-data loading hooks, plain box appenders,
  horizontal basis rotations, instanced-mesh uploads/bounds, rectangular ground
  patches, cart hardware allocation/disposal, cubic easing and video probing/frame
  extraction. Fixture-specific dimensions and transforms remain at their call sites.
- Extracted identical GLSL hash/trilinear-noise functions. The complete interpolated
  shader strings were checked during extraction; each shader retains its distinct
  FBM octave count, offsets and styling.
- Shared registration residual statistics without rerunning or overwriting the
  registration reports or original evidence.
- Corrected a sparse courtyard-door lookup to `Partial<Record<...>>`; its missing
  wall indices really can return undefined. Added explicit initial values to
  residential point reductions, renamed a type shadowing JavaScript's Proxy,
  and removed a redundant optional type.
- Replaced the deprecated Remotion Audio name with Html5Audio. Installed Remotion
  4.0.550 defines these as the identical component; source, timing and volume are
  unchanged. No soundtrack was generated or rendered during this audit.
- Replaced a repeated cross-log regex with a linear silence-event parser and a
  regression covering complete, incomplete, repeated and long event sequences.
- Removed 4 unused Python imports in the first pass, then 2 unused Python
  variables found by Vulture. Formatted Python sources and checked that formatting
  alone preserved their parsed syntax trees.
- Replaced 8 runtime Python assertions with explicit validation so optimization
  cannot discard the source/evidence checks. Made 4 paired-array zip lengths
  explicit. Parsing downloaded XML now uses
  [defusedxml](https://github.com/tiran/defusedxml); standard ElementTree only
  constructs/serializes output. Original evidence was not reacquired.
- Added repeatable audit commands/configuration and pinned analysis dependencies.
  TypeScript now scopes its input to authored src/tests/scripts instead of
  accidentally compiling temporary CPD aliases under outputs.

The earlier entrance regression froze source-file bytes. That guard correctly
noticed export/helper changes, despite identical geometry. It now freezes the
evaluated cellar/ramp boxes, rails, panels, openings, clipping planes and 121 ramp
samples. `tests/fixtures/serviceDoorGeometry.json` retains the historical inventory
hashes as provenance; **SCHOOL_ENTRANCE_INVENTORY.json was not rewritten**. The
corresponding local AGENTS note documents this migration.

## Results and retained findings

| Check | Final result |
| --- | --- |
| Knip whole project / strict production | 0 issues / 0 issues; no suppression-file entries |
| dependency-cruiser | 0 violations, including type-only edges |
| Vulture | 0 findings at 60% minimum confidence |
| Ruff correctness + suspicious | 0 findings |
| Full Ruff ALL/preview | 692 remaining style, documentation, maintainability and contextual recommendations; see generated review table for the exact snapshot |
| Full SonarJS all rules | Remaining recommendations and context mismatches are enumerated in CODE_AUDIT_REVIEW.md; this is deliberately not a zero-warning gate |
| Node / Python regressions | 157 / 3 passed |
| ESLint + TypeScript / Remotion bundle | Passed / passed |

Initial jscpd counts were strict 659, weak 507, normalized 3,144. The final raw
snapshot is in outputs/code-audit/after-summary.json. Counts include new audit
tooling, reformatted lines, imports, original XML and literal geometry data, so
before/after clone totals are not a meaningful percentage reduction metric.
The local semantic passes still produce hundreds of candidates. CPD also retains
short geometry/test/import matches. **No claim of zero duplication is made.**

Retained categories include:

- Original XML/SVG and evidence manifests: immutable source/derived evidence.
- Literal Studio registrations, independent furniture dimensions/colors,
  shader parameters, material declarations and distinct camera shots.
- Test setup/assertions and CLI report schemas; sharing their short syntax would
  couple independently reviewed evidence or reduce failure readability.
- Similar shape/texture builders with different dimensions, coordinate axes,
  palettes, noise functions or resource lifecycles.
- Optional style/complexity changes. Broad rule activation also applies test-only
  rules to production files and flags deliberate ISO-date ordering, canonical
  byte-sorted keys and decorrelated noise arguments. The full report preserves
  these findings rather than globally disabling the rules.

Manual clone review focused on common execution logic and the strongest overlaps.
The remaining raw candidates have not been proven semantically equivalent; they
are available for further targeted review. The separate review table distinguishes
contextual findings from remaining maintainability suggestions.

## Geometry preservation and visual inspection

All 165 existing public files in the pre-audit manifest retain their SHA-256 values.
The before/after numeric snapshot matches exactly for Aula, classroom, Turnhalle,
service rooms, west/ground/north hallways, facade panels, gym stairs and every
sampled frame of the bidirectional camera routes. Existing tests also cover the
eight south classroom windows, desk/seat counts, clearances, openings and source
triangle masks.

Paused Studio inspections covered the corridor benches at frame 683, Aula stage,
classroom map, gym interior, neighborhood, loaded trolley, aquarium/plant/Braille
board, complete 1OG, frog rig and galaxy/Voyager shaders. The final school view and
shader view reported no console errors. These were visual inspections, not an
exported film or pixel-difference proof; numeric snapshots supply the exact
placement comparison. Details are in outputs/code-audit/verification.json.

## Reproduce

```powershell
npm run audit:unused
npm run audit:unused:production
npm run audit:clones:semantic
npm run audit:dependencies
npm run audit:sonar
npm run audit:cpd
npm test
npm run test:python
npm run lint
npm run build
```

`audit:sonar` reports the intentionally broad rule set and exits nonzero while
recommendations remain. `audit:cpd` exits 4 when matches remain, and fails separately
on collection/lexing errors. These statuses must not be relabeled as clean gates.

PMD requires Java and the official
[7.30.0 release](https://github.com/pmd/pmd/releases/tag/pmd_releases/7.30.0).
Extract under outputs/code-audit/pmd/pmd-bin-7.30.0, or set CODE_AUDIT_PMD to the
extracted directory. The downloaded distribution and semantic models are local
tool caches, not source additions.

```powershell
python -m venv outputs/code-audit/tooling-venv
outputs/code-audit/tooling-venv/Scripts/python.exe -m pip install -r scripts/audit-requirements.txt
outputs/code-audit/tooling-venv/Scripts/python.exe -m ruff check scripts tests --select ALL --preview
outputs/code-audit/tooling-venv/Scripts/python.exe -m ruff check scripts tests --select correctness,suspicious --preview
outputs/code-audit/tooling-venv/Scripts/python.exe -m vulture scripts tests --min-confidence 60 --sort-by-size
```

Raw JSON/XML/Markdown reports and before/after logs remain in outputs/code-audit.
At the end of the code audit, no deployment, commit or push had been performed. npm still reports
5 moderate dependency advisories from the existing dependency tree; this audit did
not force an unrelated breaking Remotion upgrade.

## Publication cleanup

The subsequent publication review moved private references and working notes into
an ignored local archive, replaced public evidence fixtures with anonymous numeric
metadata, and removed machine-specific media locations from research tools. The
asset and test counts above describe the earlier audit snapshot. Geometry and
camera-route hashes are unchanged; see [PUBLICATION.md](PUBLICATION.md) for the
public checkout's validation and privacy boundary.
