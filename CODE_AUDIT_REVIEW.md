# Remaining broad audit recommendations

These tables enumerate the final broad SonarJS/Ruff report snapshot. They are not zero-warning gates. Fixed correctness/dead-code/cycle/clone work is described in CODE_AUDIT.md. Context entries record a reviewed reason; maintainability entries remain suggestions for future focused refactoring.

## SonarJS

All 296 rules enabled; 244 files, 1663 reported recommendations/context mismatches. No parser errors were accepted.

| Rule | Count | Disposition | Reason |
| --- | ---: | --- | --- |
| sonarjs/arrow-function-convention | 679 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/file-header | 244 | context retained | No project copyright/header convention is mandated; do not invent ownership text. |
| sonarjs/no-empty-test-file | 197 | context retained | All-source scan applies a test-only rule to production/config modules; Node tests are registered separately. |
| sonarjs/composite-assertions | 119 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/no-nested-conditional | 79 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/cognitive-complexity | 61 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/shorthand-property-grouping | 55 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/cyclomatic-complexity | 55 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/nested-control-flow | 44 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/expression-complexity | 20 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/no-duplicate-string | 16 | context retained | Mostly independent fixture colors, source/report fields and labels; avoid coupling models through coincident literals. |
| sonarjs/function-name | 15 | context retained | React/Three component factory names intentionally use PascalCase. |
| sonarjs/no-floating-point-equality | 14 | context retained | Exact deterministic keyframe, canonical-coordinate or sentinel comparisons; tolerances already cover approximate geometry checks. |
| sonarjs/max-union-size | 11 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/elseif-without-else | 7 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/max-lines-per-function | 6 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/strings-comparison | 6 | context retained | ISO date strings are deliberately ordered chronologically in movieClock/schoolBellSchedule. |
| sonarjs/too-many-break-or-continue-in-loop | 5 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/destructuring-assignment-syntax | 5 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/no-nested-incdec | 4 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/no-misleading-array-reverse | 3 | context retained | The sorted arrays are local temporary candidates/lists, not shared model inputs. |
| sonarjs/arguments-order | 3 | context retained | Classroom X-depth/Z-width and decorrelated groundNoise(z,x) are intentional; swapping them changes the model. |
| sonarjs/no-alphabetical-sort | 3 | context retained | Canonical geometry keys deliberately use stable code-unit ordering; locale sorting would alter identity keys. |
| sonarjs/conditional-indentation | 3 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/no-os-command-from-path | 2 | context retained | ffmpeg/Java are deliberate local tools, invoked with fixed command names and argument arrays; trusted tool installation/PATH remains required. |
| sonarjs/max-lines | 2 | maintainability backlog | Long procedural model builders and explicit view unions remain candidates for targeted readability work; not an observed geometry regression. |
| sonarjs/no-wildcard-import | 1 | context retained | Existing module namespace usage; not an unused export or runtime failure. |
| sonarjs/prefer-immediate-return | 1 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/misplaced-loop-counter | 1 | context retained | AWO tile loop updates x=end inside the body; col increments the material/color pattern. |
| sonarjs/no-nested-template-literals | 1 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |
| sonarjs/prefer-regexp-exec | 1 | style/readability retained | Optional syntax, assertion grouping, indentation, temporary-name or expression-style recommendation; no behavior change required. |

## Ruff

ALL + preview; 692 remaining broad recommendations. The separate correctness/suspicious scan has zero findings.

| Rule | Count | Disposition | Reason |
| --- | ---: | --- | --- |
| E501 | 350 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| COM812 | 72 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| ANN001 | 42 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PLR2004 | 40 | context retained | Explicit measured/interpreted geometry and raster constants are retained at their evidence call sites. |
| ANN201 | 26 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| D103 | 23 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| T201 | 16 | context retained | CLI tools intentionally print their results. |
| TRY003 | 16 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| INP001 | 15 | context retained | Standalone CLI scripts and Python namespace imports do not require new package entry points. |
| CPY001 | 15 | context retained | No project copyright/header convention is mandated. |
| EM101 | 12 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| RUF001 | 8 | context retained | Mathematical multiplication signs, German typography and evidence captions are intentional. |
| C420 | 6 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PT009 | 6 | context retained | Project uses unittest, not pytest; unittest assertion methods are intentional. |
| C408 | 4 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| EM102 | 4 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| D102 | 3 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PLC1802 | 2 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| C401 | 2 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| A001 | 2 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PERF401 | 2 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| PLR0914 | 2 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| PLR6201 | 2 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| S603 | 2 | context retained | Media commands use argument arrays without shell execution, with user-authorized source/target paths. |
| D205 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| FURB118 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| FURB140 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PLR6104 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| S405 | 1 | context retained | ElementTree only constructs/serializes; all input parsing uses defusedxml. |
| FBT002 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| C901 | 1 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| PLR0912 | 1 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| PLR0915 | 1 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| ANN202 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| FURB167 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PLC0415 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| UP017 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| S404 | 1 | context retained | subprocess is necessary for the explicit ffprobe/ffmpeg CLI workflow. |
| S607 | 1 | context retained | ffprobe is a deliberate installed local tool; trusted PATH is required. |
| PLR0913 | 1 | maintainability backlog | Procedural acquisition/layout tool complexity or optional optimization; no source acquisition rerun performed. |
| RUF003 | 1 | context retained | Mathematical multiplication sign in an evidence comment is intentional. |
| D100 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| D101 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |
| PLR6301 | 1 | style/documentation retained | Formatting policy, annotations/docstrings, naming, collection style or error-message convention; full broad finding remains in the raw report. |

## Clone candidates

Final jscpd raw counts: strict 657, weak 506, normalized 3493, semantic-coderank 469, semantic-jina 369. These include immutable XML, literal registrations, imports, tests and related geometry. Semantic candidates do not prove behavioral equivalence. Retained raw reports preserve every pair and location.

PMD CPD reports and alias-to-original paths are in outputs/code-audit. The biggest shared GLSL block was extracted while preserving shader text; report residual-statistics computation was shared. Remaining small schema/import, test and model-specific fragments are retained.

Only investigated common execution logic was consolidated. Further candidates are available in the raw reports; this audit does not certify that every possible clone has been eliminated.
