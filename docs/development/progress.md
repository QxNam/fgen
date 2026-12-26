# FGEN development progress register

Updated: 2026-12-26. Backlog v1.0 is retained as the historical planning baseline. This register reflects work actually implemented, not merely planned. Integration on develop does not imply merge, deployment or acceptance by the owner.

| Task | Status | Evidence |
| --- | --- | --- |
| FGEN-002.01 | Implemented; owner acceptance pending | Lockfile v3, README, blank env template; npm ci, typecheck, build and preview pass. [Report](reports/FGEN-002.01_Implementation_Report.md) |
| FGEN-002.02 | Implemented; remote CI to verify | node:test/tsx harness, heuristic secret check and CI; 8 unit tests originally pass; [report](reports/FGEN-002.02_Implementation_Report.md). |
| FGEN-002.03 | Baseline captured; owner acceptance pending | 31/34 smoke checks after recheck, 38 screenshots retained in Project; two mobile defects. [Report](reports/FGEN-002.03_UI_Regression_Report.md) |
| FGEN-006.01 | Implemented; owner acceptance pending | Config-specific defaults, demo compatibility, 16/16 unit tests; UI smoke A/B/demo pass. [Report](reports/FGEN-006.01_Implementation_Report.md) |
| Branch convention | Updated; owner acceptance pending | GitHub Actions and current setup guidance now use `develop`; historical reports and versioned backlog are unchanged. `npm ci`, `npm run check:secrets`, `npm run typecheck`, `npm test` (16/16) and `npm run build` passed on Node 26.10.0/npm 12.2.3. |
| FGEN-003.01 | Implemented; owner acceptance pending | Runtime validation covers backup import and legacy localStorage startup; invalid input is rejected before state update and invalid stored data is not overwritten. `npm test` (23/23), typecheck, secret check and build pass. [Report](reports/FGEN-003.01_Implementation_Report.md) |
| FGEN-005.01 | Implemented locally; owner acceptance pending | Parentage cycles rejected with safe issue paths; iterative ancestor/descendant traversal uses separate visited sets and passes a 15,000-node fixture. `npm test` (27/27), typecheck pass. [Sprint 1 report](reports/Sprint-1_Data-Safety_Implementation_Report.md) |
| FGEN-004.01 | Implemented locally; owner acceptance pending | Versioned single-envelope local repository, legacy-key migration, previous-snapshot recovery, guarded writes on quota errors; preserve invalid stored data. Coverage in Sprint 1 report. |
| FGEN-003.02 | Implemented locally; owner acceptance pending | Valid import is previewed with counts and needs explicit confirmation; invalid import does not mutate; save failure preserves prior repository snapshot. Reset requires existing confirmation and only reports success after persisted save. |
| FGEN-007.01 | Implemented locally; owner acceptance pending | Added canonical tenant types, cross-tenant invariant fixture validation, two synthetic clans and one account with distinct viewer/admin memberships; unresolved policy recorded in report. |
| FGEN-002.04 | Implemented; owner acceptance pending | Compose config valid; existing local `postgres:17` started with pull disabled, healthy on `127.0.0.1:5433`; authenticated SQL check passed and one smoke row survived container restart. Smoke table removed; `npm run check:secrets` passed. |

All remaining backlog tasks retain their planned status unless recorded here. FGEN-002.03 was reference-only, not an app code change. The previous implementation reports describe the local pre-integration state; their "not pushed" wording is historical.

## Next recommended task
Sprint 2 — Canonical model + feasibility. FGEN-008.01 is the next dependency chain after owner review of the local Sprint 1 implementation. Database-backed enforcement, RLS and remote integration remain future tasks.

## Known limitations
- FGEN-BASE-UI-01: mobile tree fit clips nodes; horizontal root outside viewport.
- FGEN-BASE-UI-02: mobile print preview overflow makes controls inaccessible.
- External fonts unavailable in prior sandbox; screenshots use fallback.
- Vite bundle >500 kB warning, deprecated transitive dependency; not resolved outside scope.
- Application is still localStorage prototype. Supabase/OTP/tenant isolation are designed but not implemented.
- No GitHub branch protection or deployment configuration changed. Verify actual CI result on the pushed commit before treating pipeline as passing.
