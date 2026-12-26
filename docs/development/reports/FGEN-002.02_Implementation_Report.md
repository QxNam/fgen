# FGEN-002.02 — Implementation & verification report

**Ngày:** 26/12/2026 (GMT+7)  
**Backlog:** Development Backlog v1.0 · P0 · 3 SP · depends FGEN-002.01  
**Status:** Implemented locally / pending integration and remote CI verification  
**Repository:** https://github.com/QxNam/fgen  
**Remote baseline:** main, f069f4385761f33966c7028652b85dd077bec083

## 1. Scope and dependencies

GitHub main was rechecked and still points to the baseline above. FGEN-002.01
was implemented and tested in the local snapshot and is not yet integrated into
GitHub. FGEN-002.02 is built on those local changes; both patches apply sequentially
to the original GitHub snapshot. No commit, push, merge, deploy, or repository
settings modification was performed.

Node 24.24.0 / npm 11.21.3 remain the reference runtime. The selected test runner
is Node's built-in node:test with the existing tsx loader (node --import tsx).
No dependency was added or upgraded; package-lock.json is byte-identical to
FGEN-002.01. The tsx CLI itself attempted an IPC socket and was denied in this
environment; using Node's loader avoids that limitation and passes the tests.

## 2. Changes

| Path | Status | Purpose |
| --- | --- | --- |
| package.json | Modified | typecheck, lint alias, test, check:secrets scripts; build unchanged |
| tests/family.smoke.test.ts | Added | 6 tests for fixture and existing genealogy helpers |
| tests/secrets.test.ts | Added | 2 tests for secret check rules |
| scripts/check-secrets.ts | Added | Git tracked/unignored worktree text heuristic secret check; no secret value logging |
| .github/workflows/ci.yml | Added | GitHub Actions FGEN CI / verify: clean Ubuntu runner, npm cache keyed by lockfile, npm ci, secret check, typecheck, tests, build |
| README.md | Modified | developer commands, CI failure gate, owner-side branch protection/ruleset, secret check limits |

No src/ file, CSS source, FamilyTreeCanvas, sample data, Vite configuration,
dependency declaration, lockfile or environment template changed in this task.
Diff: 6 files, 229 insertions, 5 deletions. Source checked byte-for-byte against
GitHub baseline. The production CSS artifact adds one Tailwind utility
(.contents {display:contents}) through automatic source discovery of the new
files. No CSS source was rewritten; no UI visual/E2E assertion was performed.

## 3. CI design and merge gate

Triggers: pull_request targeting main, push to main. One verify job on
ubuntu-latest, timeout 15 minutes, contents read, checkout with credentials
not persisted, no privileged triggers or secrets. setup-node@v6 with Node
24.24.0 and cache: npm, cache-dependency-path: package-lock.json. npm 11.21.3
pinned explicitly in the workflow (registry version independently verified).
All commands fail the job on nonzero exit; no continue-on-error.

Owner must configure the main branch protection or ruleset to require PRs
and the actual check context for verify in workflow FGEN CI. The workflow
alone does not prevent merging. No ruleset was enabled by this task, and
actual check naming and remote run are pending first integration.
Official documentation:
- https://github.com/actions/setup-node
- https://github.com/actions/checkout
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches

## 4. Acceptance criteria and verification

| Requirement | Result | Evidence |
| --- | --- | --- |
| CI runs test/typecheck/build | PASS locally / remote pending | Workflow YAML validated; same app commands executed in a fresh temporary Git checkout with no node_modules, all exit 0 |
| Failed CI merge gate clearly documented | PASS documentation | README specifies required status check; settings not changed |
| Current CSS/tree not rewritten | PASS source | src/ byte-identical, no UI change |
| Smoke fixture | PASS | 38 unique members, seven generations, resolvable non-self references, empty initial events |
| Unit smoke/typecheck | PASS | 8/8 tests; 0 TypeScript errors |
| Secret check | PASS | 28 repository files scanned; synthetic GitHub token and staged .env.local correctly returned exit 1 without displaying value |
| Lockfile caching | Configured, remote pending | cache: npm, cache-dependency-path: package-lock.json |

Verification: actual GitHub Actions logs cannot be produced without integration
and triggering a workflow. Local command logs are attached inline below.
Workflow YAML parsed and validated for event filters, permissions, required
commands, and absence of continue-on-error. No actionlint/act was present; this
is not a remote runner execution or full GitHub workflow schema validation.

Secret check is intentionally narrow: current text files, common private key,
GitHub, Google, Supabase, AWS access key and JWT-like patterns, nonempty env
example and tracked env file. It can miss other credentials, binaries and
historical secrets; it is not a replacement for dedicated secret scanning,
dependency audit, or review. No actual secret used in tests.

Known warnings: npm http-proxy, deprecated node-domexception and install-scripts,
Vite JS bundle >500 kB. No dependency audit or functional browser test performed.

## 5. Handoff

Incremental patch FGEN-002.02.patch must be applied after FGEN-002.01.patch.
SHA-256: a5ac882b16126fd822d647d4c9c812ac61fe02d7d706198f0bd5087cc29c0315.
Patch application from original source with .01 followed by .02 reproduced
the entire working snapshot byte-for-byte (ignoring build and install outputs).
On a clean clone at baseline:

```sh
git apply --check /path/to/FGEN-002.01.patch
git apply /path/to/FGEN-002.01.patch
git apply --check /path/to/FGEN-002.02.patch
git apply /path/to/FGEN-002.02.patch
npm ci
npm run check:secrets
npm run typecheck
npm test
npm run build
git status --short
```

If .01 already applied, skip its two git apply commands. Owner review and
actual GitHub CI confirmation remain required before marking Done. Next task:
FGEN-002.03 — Baseline UI regression references. Backlog source is unchanged.

## 6. Local clean-run command log

```text
>>> node --version
v24.24.0
EXIT=0
>>> npm --version
11.21.3
EXIT=0
>>> npm ci
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
npm warn deprecated node-domexception@1.0.0: Use your platform's native DOMException instead

added 214 packages in 6s
npm warn install-scripts 4 packages have install scripts not yet covered by allowScripts:
npm warn install-scripts   @google/genai@2.32.0 (preinstall: echo 'preinstall: no-op')
npm warn install-scripts   esbuild@0.25.12 (postinstall: node install.js)
npm warn install-scripts   protobufjs@7.6.6 (postinstall: node scripts/postinstall)
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
EXIT=0
>>> npm run check:secrets
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 check:secrets
> node --import tsx scripts/check-secrets.ts

Secret check passed: 28 files checked (heuristic, not a full security scan).
EXIT=0
>>> npm run typecheck
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 typecheck
> tsc --noEmit

EXIT=0
>>> npm test
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 test
> node --import tsx --test tests/*.test.ts

✔ baseline fixture: 38 unique members across seven generations (1.789795ms)
✔ baseline fixture: parent and spouse links resolve without self-links (0.379764ms)
✔ legacy spouse ID resolves against the sample fixture (0.416187ms)
✔ spouse normalization deduplicates legacy IDs, ignores self-links and handles reverse links (0.649714ms)
✔ unresolvable spouse is omitted from resolved results (0.156893ms)
✔ domain labels remain Vietnamese and preserve defaults (0.240456ms)
✔ secret check permits the empty environment template and flags populated env files (4.087174ms)
✔ secret check flags constructed synthetic credential patterns without logging values (0.548964ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 413.626165
EXIT=0
>>> npm run build
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 build
> vite build

vite v6.4.6 building for production...
transforming...
✓ 2086 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.41 kB │ gzip:   0.28 kB
dist/assets/index-DCZnkQXH.css   92.75 kB │ gzip:  14.19 kB
dist/assets/index-BtEN0uMm.js   558.19 kB │ gzip: 157.88 kB

(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/#output-manualchunks
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 5.80s
EXIT=0
>>> npm run lint
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 lint
> npm run typecheck

npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 typecheck
> tsc --noEmit

EXIT=0

```

### Negative secret gate

```text
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> react-example@0.0.0 check:secrets
> node --import tsx scripts/check-secrets.ts

Secret check: "synthetic-secret-test.txt" (github-token)
Secret check: ".env.local" (environment-file)
Secret check failed; no matched values were printed.

Expected exit: 1. Actual exit: 1. Synthetic value not printed. Cleanup followed by exit 0, 28 files.
```
