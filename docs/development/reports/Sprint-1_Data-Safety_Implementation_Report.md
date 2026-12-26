# Sprint 1 — Data Safety implementation report

**Date:** 2026-12-26 (GMT+7)
**Branch:** `develop`
**Status:** Implemented locally; owner acceptance pending.

## Scope and changes

- **FGEN-003.01:** Kept the existing bounded runtime schema validation. Added iterative ancestor-cycle checks over father/mother parentage edges. Issue paths use array positions and do not expose imported IDs or field values.
- **FGEN-005.01:** Replaced recursive UI lineage highlighting with iterative traversal. Ancestor and descendant visited sets are independent, and partner edges do not create ancestry. Invalid cyclic input is rejected before import/save.
- **FGEN-004.01:** Added `LocalRepository` with a schema-versioned data envelope, monotonically increasing revision, one-key primary snapshot, and previous-snapshot recovery. Existing validated legacy keys load as the migration source. A failed/quota-limited save leaves the prior primary intact. Invalid startup data remains write-gated.
- **FGEN-003.02:** Import now parses and validates before showing a preview of member/event counts and clan name. Confirmation is required to save and apply it. Reset still requires explicit confirmation and now persists successfully before reporting success or changing React state.
- **FGEN-007.01:** Added tenant domain types and synthetic two-clan fixtures. A synthetic account has Viewer membership in Alpha and Admin membership in Beta. Fixture checks reject cross-clan branch, linked-person, parentage and union references. `Person` and `Account` remain distinct types.

The existing 38-person demo data and legacy view model remain in place. No accepted ADR, database contract, API contract, Supabase resource, or migration was changed. Calendar rules and viewer field visibility remain open as recorded in accepted ADRs; these types do not silently decide either policy. The fixtures validate domain references locally and do not claim database/RLS enforcement. Legacy `FamilyMember.branch` is a text label, not a branch ID, so runtime validation checks that label's shape; tenant-scoped branch ID checks are covered by the new canonical fixture and await explicit mapping in FGEN-008.

## Verification

| Check | Result |
| --- | --- |
| `npm test` | PASS — 27/27 tests, including malformed/cyclic data, 15,000-node traversal, local snapshot recovery/quota, and tenant fixtures |
| `npm run typecheck` | PASS |
| `git diff --check` | PASS |
| Browser interaction smoke | Not run |
| Remote CI / Supabase / RLS tests | Not run |

Runtime used: Node 26.10.0 / npm 12.2.3. Repository reference remains Node 24.24.0 / npm 11.21.3.

## Limits and next step

The local repository is synchronous browser storage, not a server repository. Snapshot recovery keeps the previous successful data snapshot, but cross-tab concurrency and browser-specific storage behavior are not coordinated. Import preview is local and has no stale-revision concern while the app is single-tab. Tenant constraints require server/database enforcement in later work.

No commit, push, merge, deploy, remote migration or settings change was performed. Next: owner review/acceptance, then continue the Sprint 2 canonical mapping/repository boundary task under its own scope.
