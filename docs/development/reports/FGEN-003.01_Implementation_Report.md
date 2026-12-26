# FGEN-003.01 — Runtime legacy schema & validation

**Ngày:** 26/12/2026 (GMT+7)
**Backlog:** P0 · 5 SP · depends FGEN-002.02
**Branch:** `develop`
**Status:** Implemented locally / pending owner review and acceptance.

## 1. Scope

Validate the existing local/demo data shape at JSON import and localStorage
startup. Reject invalid members, clan config and events before applying import
state. Preserve invalid stored records and prevent the startup fallback fixture
from being written over them. No backend, Supabase, UI redesign or graph-cycle
work was added.

## 2. Changes

| Path | Change |
| --- | --- |
| `src/utils/legacyValidation.ts` | Pure structural/runtime validation, bounded JSON/collection/text/photo sizes, safe issue codes and paths, legacy backup parser, and guarded localStorage loader. Checks required types, date years/calendar dates, IDs, duplicate IDs, dangling references and self references. |
| `src/App.tsx` | Validate localStorage data on startup; hold persistence writes when saved data is invalid or from an unexpected version; validate imports before state setters; allow writes again after valid import or explicit reset. |
| `src/components/SettingsTab.tsx` | Enforce file size before reading, validate parsed backup before callback, show bounded safe issues, handle file read errors. |
| `tests/legacyValidation.test.ts` | Seven tests for valid backup, current 38-member fixture parity, malformed/oversized JSON, invalid shapes, duplicate/orphan/self references, invalid years/dates and preservation of malformed stored bytes. |
| `docs/development/progress.md` | Record implementation, evidence and next dependency task. |

No package or lockfile changes. The original sample fixture passes validation and
the test asserts the 38-member data remains byte-for-byte equivalent in shape.
Validation issue messages contain codes and schema paths only; they do not
include record values. A JSON file is limited to 25 MiB, datasets to 10,000
members and events each, text fields to 100,000 characters and member photo
arrays to 200 entries.

## 3. Acceptance criteria

| Criterion | Result |
| --- | --- |
| Malformed JSON and invalid member/config/event data rejected before import state updates | PASS — parser and App callback validate before setters |
| Orphan references, duplicate IDs, self edges and invalid years rejected | PASS — targeted unit coverage |
| Invalid localStorage data does not get replaced by startup defaults | PASS — persistence effects are gated until valid import or explicit reset |
| Safe structured issues without echoing private record content | PASS — only issue code and field path are returned/displayed |
| Existing valid demo data remains accepted | PASS — existing 38-member fixture and events validate unchanged |

## 4. Verification

Local runtime: Node v26.10.0 / npm 12.2.3 (repository reference is Node
24.24.0 / npm 11.21.3).

| Command | Result |
| --- | --- |
| `npm test` | PASS — 23/23 tests, including 7 new validation tests |
| `npm run typecheck` | PASS — exit 0 |
| `npm run check:secrets` | PASS — local heuristic scan |
| `npm run build` | PASS — production bundle generated; existing >500 kB chunk warning remains |
| `git diff --check` | PASS |

Remote GitHub Actions and browser interaction smoke were not run. This task
does not validate ancestor cycles; that work remains in FGEN-005.01. The
localStorage write gate protects persisted records, while the existing UI can
still display fallback demo state until a valid backup is loaded or the user
confirms reset.

## 5. Handoff

No commit, push, merge or deploy was performed. Next scoped task: FGEN-005.01 —
cycle-safe lineage and graph validation.
