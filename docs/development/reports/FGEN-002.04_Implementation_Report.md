# FGEN-002.04 — Local Database Development Environment

**Ngày:** 26/12/2026 (GMT+7)
**Backlog:** P1 · 2 SP · depends FGEN-002.02
**Branch:** `develop`
**Status:** Implemented locally / pending owner review and acceptance.

## Scope and changes

Added an optional local PostgreSQL 17 service for development and connection
checks. It does not connect the current frontend to a database, create a
genealogy schema, add migrations or change the accepted Supabase architecture.

| Path | Change |
| --- | --- |
| `docker-compose.yaml` | `postgres:17`, `pull_policy: never`, loopback host port 5433, named volume, environment interpolation and healthcheck. |
| `.env.example` | Blank local PostgreSQL variable names; Compose supplies local DB/user defaults and requires a locally set password. |
| `.gitignore` | Explicitly ignores machine-specific `docker-compose.override.yaml`; existing `.env*` rule continues to ignore `.env`. |
| `README.md` | Local start/readiness/SQL/restart instructions, port and volume behavior, and explicit distinction from current app/Supabase. |
| `docs/development/backlog.md` | Adds FGEN-002.04 scope, dependency, acceptance criteria and verification steps. |
| `docs/development/progress.md` | Records implementation and local verification. |

Created a local ignored `.env` for the running development container. It is not
tracked. The existing `postgres:17` image was inspected locally before startup;
Compose started it with `--pull never`.

## Verification

| Check | Result |
| --- | --- |
| `docker compose config --quiet` | PASS — Compose v5.5.1 configuration parsed |
| Local image inspection | PASS — `postgres:17` already present |
| `docker compose up -d --pull never db` | PASS — no pull; container started |
| Healthcheck | PASS — container healthy, `pg_isready` accepts connections |
| Host port | PASS — TCP reachable at `127.0.0.1:5433` |
| SQL connection | PASS — authenticated `psql` query returned the configured database; `SELECT 1` returned `1` |
| Persistence | PASS — a temporary smoke row was read after restarting the container; temporary table was dropped afterward |
| `npm run check:secrets` | PASS — heuristic check passed, 56 files checked |
| `git diff --check` | PASS |

No npm build or app test suite was run because this task changes local
development infrastructure and documentation only. No remote CI, Supabase
project, schema, migration or production resource was created or changed.

## Handoff

The local container remains running and healthy. Use `docker compose down` to
stop it while preserving its volume; `docker compose down -v` removes the local
database volume. No commit, push, merge or deploy was performed.
