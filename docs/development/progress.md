# FGEN development progress register

Updated: 2026-12-26. Backlog v1.0 is retained as the historical planning baseline. This register reflects work actually implemented, not merely planned. Integration on development does not imply merge, deployment or acceptance by the owner.

| Task | Status | Evidence |
| --- | --- | --- |
| FGEN-002.01 | Implemented; owner acceptance pending | Lockfile v3, README, blank env template; npm ci, typecheck, build and preview pass. [Report](reports/FGEN-002.01_Implementation_Report.md) |
| FGEN-002.02 | Implemented; remote CI to verify | node:test/tsx harness, heuristic secret check and CI; 8 unit tests originally pass; [report](reports/FGEN-002.02_Implementation_Report.md). |
| FGEN-002.03 | Baseline captured; owner acceptance pending | 31/34 smoke checks after recheck, 38 screenshots retained in Project; two mobile defects. [Report](reports/FGEN-002.03_UI_Regression_Report.md) |
| FGEN-006.01 | Implemented; owner acceptance pending | Config-specific defaults, demo compatibility, 16/16 unit tests; UI smoke A/B/demo pass. [Report](reports/FGEN-006.01_Implementation_Report.md) |

All remaining backlog tasks retain their planned status unless recorded here. FGEN-002.03 was reference-only, not an app code change. The previous implementation reports describe the local pre-integration state; their "not pushed" wording is historical.

## Next recommended task
FGEN-003.01 — Runtime legacy schema & validation (Sprint 1 — Data Safety). Follow the exact acceptance criteria and dependencies in the backlog, protect current stored data, do not change backend before its task.

## Known limitations
- FGEN-BASE-UI-01: mobile tree fit clips nodes; horizontal root outside viewport.
- FGEN-BASE-UI-02: mobile print preview overflow makes controls inaccessible.
- External fonts unavailable in prior sandbox; screenshots use fallback.
- Vite bundle >500 kB warning, deprecated transitive dependency; not resolved outside scope.
- Application is still localStorage prototype. Supabase/OTP/tenant isolation are designed but not implemented.
- No GitHub branch protection or deployment configuration changed. Verify actual CI result on the pushed commit before treating pipeline as passing.
