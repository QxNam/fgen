# FGEN — repository instructions for coding agents

## Product and scope
- FGEN is a Vietnamese genealogy SaaS for multiple independent clans, for relatives to browse their genealogy. The existing prototype uses synthetic/demo data only.
- Accepted foundation: Supabase (PostgreSQL/Auth/Storage), email OTP, self-service clan onboarding. Follow accepted ADRs; do not implement conditional/proposed decisions as accepted without owner confirmation.
- Current code is React/Vite/TypeScript with localStorage, not a production multi-tenant system. Preserve existing behavior and data during incremental migration. No real genealogy data, credentials, or private backups in this public repository.

## Read first
1. [Product direction](docs/product/product-direction.md)
2. [ADR register](docs/architecture/adr-register.md) (latest accepted decisions override earlier proposals)
3. [System architecture](docs/architecture/system-architecture.md)
4. [Development backlog](docs/development/backlog.md) and [progress](docs/development/progress.md)
5. Relevant [database](docs/database/database-specification.md), [API](docs/api/api-specification.md) and [OpenAPI](docs/api/openapi.json) contracts.
6. [Initial audit](docs/reviews/initial-audit.md) is historical evidence, not current runtime state. [Docs index](docs/README.md) bridges original filenames.

## Task protocol
- Start from actual Git status, HEAD, current branch and dependencies. Read the exact task ID, scope, acceptance criteria and relevant ADRs. Do not overwrite unrelated local changes.
- Implement one requested task at a time. Do not expand scope, silently change contracts, rewrite UI/CSS/tree, or introduce unnecessary dependencies. If requirements conflict or a prerequisite is blocked, explain it.
- Keep historical design specifications versioned. Record proposed changes and ask for confirmation rather than silently replacing accepted decisions.
- Add targeted tests and execute relevant verification. Distinguish local pass, remote CI pass, failures, and blocked steps. Never claim tests or screenshots not run.
- Update docs/development/progress.md with task ID, status, changes, test evidence, known limits and next steps. Mark Done only after owner acceptance; record dependency blockers.
- Work on develop or a task branch. Do not commit, push, merge, deploy, apply remote migrations, or change GitHub/Supabase settings without explicit owner authorization. Never force-push or delete branches unless specifically authorized.

## Engineering baseline
- Reference runtime Node.js 24.24.0 / npm 11.21.3. Use npm ci from package-lock.json.
- Commands: npm run typecheck; npm run lint (typecheck alias); npm test; npm run check:secrets (Git checkout required); npm run build.
- Local development: npm run dev; production smoke: npm run preview -- --host 127.0.0.1.
- Test data must be synthetic. Existing sample fixture has 38 members. Test runner: node:test + tsx.
- Preserve existing localStorage records unless a task explicitly implements safe validation/migration/backup. Never treat client-selected clan/role as authorization once server-backed.
- Keep secrets server-side, use deny-by-default auth and tenant isolation per design. No service-role or database owner credential in client. Do not log credentials or personal data.
- The secret check is heuristic only; review changes for private information before publishing.
- Known UI baseline defects: mobile tree fit and mobile A4 preview controls; see report. Don't conflate them with regressions or fix outside scope.

@RTK.md
