# FGEN — Development Backlog v1.0
26/12/2026 | Project fgen | Planning baseline; chưa triển khai

Căn cứ: Initial Audit, Product Direction v1.0, System Architecture v1.0, ADR Register v1.1, Database Specification v1.0 và API Specification/OpenAPI v1.0. Audit snapshot f069f43, không giả định HEAD vẫn như cũ. Supabase + Node/TypeScript BFF + PostgreSQL, OTP, self-service; private multi-tenant, admin quản lý / viewer tra cứu. Giữ ứng dụng React hiện hành và seed giả, không rewrite.

## 1. Scope & priority
- P0: gate integrity/security/architecture hoặc prerequisite; bắt buộc trước sử dụng dữ liệu thật. P1: chức năng MVP và chất lượng bắt buộc trước beta theo phạm vi này; P2 optional. Phase không đồng nghĩa độ ưu tiên. FGEN-001 chỉ seed classification đã xác nhận; repo policy chưa đóng. Tất cả task con trạng thái planned, không đánh dấu implementation done từ tài liệu.
- Exclusions: billing, public tree/guest access, crowdsourced editor workflow, advanced GEDCOM, native app, AI/OCR, cross-clan linking, multi-channel notifications. Không tự triển khai nếu chưa có ADR/approval.
- Ước lượng story points theo độ phức tạp tương đối 2/3/5/8, không phải ngày/giờ hay cam kết. 9 sprint là dependency waves, đề xuất timebox 1–2 tuần và chia nhỏ nếu vượt capacity; chưa biết team/velocity/chi phí. Calibrate sau Sprint 0; ưu tiên vertical slice và WIP ≤2, mỗi PR scope nhỏ. Một người + Codex không giả định song song hay tốc độ cụ thể.

## 2. Epics and feature packages
Các mã 001–016 giữ tương thích với roadmap trước, task con có ID ổn định (ví dụ FGEN-002.01).
| Epic | Name | Feature / objective |
|---|---|---|
| E0: Governance & decisions | FGEN-001 — Governance & seed | Xác nhận seed giả, bảo vệ repo, khóa phạm vi và quyết định mở |
| E1: Engineering Foundation | FGEN-002 — Build foundation | Reproducible build, lint/typecheck/tests, CI |
| E2: Data Integrity & Graph Safety | FGEN-003 — Import & domain validation | Chặn dữ liệu không hợp lệ trước write |
| E2: Data Integrity & Graph Safety | FGEN-004 — Local persistence & recovery | Không mất dữ liệu khi version/parse/quota lỗi |
| E2: Data Integrity & Graph Safety | FGEN-005 — Safe graph traversal | Cycle safety, fixtures, canonical edge semantics |
| E1: Engineering Foundation | FGEN-006 — De-clan UI | Không hardcode dòng họ, giữ UX |
| E3: Tenant Domain & API Contracts | FGEN-007 — Tenant domain design | Mô hình Clan/Account/Membership, ADR và fixtures |
| E3: Tenant Domain & API Contracts | FGEN-008 — Repository & contracts | Shared domain / HTTP adapter, canonical projection |
| E4: Supabase Database & Isolation | FGEN-009 — Supabase feasibility | POC, chi phí/region/SMTP/backup, không mua dịch vụ khi chưa duyệt |
| E4: Supabase Database & Isolation | FGEN-010 — Database migrations & isolation | Schema, FK, RLS, roles, transaction |
| E5: Identity, Self-service & Membership | FGEN-011 — Identity & self-service | OTP, session, onboarding, invitation/revoke |
| E6: Genealogy Management | FGEN-012 — Genealogy REST + admin | Clan/branch/person/relationship/graph APIs và admin UI |
| E7: Private Media, Migration & Recovery | FGEN-013 — Media & import/export | Private media, migration, backup binary |
| E8: Family Portal, Calendar & Accessibility | FGEN-014 — Family Portal | Viewer, privacy, mobile/accessibility, search |
| E8: Family Portal, Calendar & Accessibility | FGEN-015 — Calendar & print | Lịch âm đúng nghiệp vụ, event, print |
| E9: Beta Quality & Operations | FGEN-016 — Beta release & operations | Security, recovery, performance, UAT, runbook |

## 3. Sprint plan and MVP milestones
| Sprint / milestone | Scope | Points (relative) | Exit gate |
|---|---|---:|---|
| S0 — M0 — local baseline | Foundation · 5 task | 13 | Reproducible local build and policy/seed baseline |
| S1 — M1 — safe local demo | Data safety · 5 task | 21 | No reset, invalid imports rejected, traversal safe, tenant domain review |
| S2 — M2 — contract & POC ready | Canonical model + feasibility · 5 task | 21 | Canonical fixture parity, contracts and Supabase feasibility approval |
| S3 — M3 — secured data foundation | DB isolation · 4 task | 21 | Ephemeral migrations + RLS + cross-tenant tests |
| S4 — M4 — authenticated private SaaS | Auth & onboarding · 4 task | 20 | OTP session, self-service, invite/revoke works |
| S5 — M5 — management alpha | Genealogy core · 5 task | 25 | Admin operations and graph API with existing UI |
| S6 — M6 — family portal alpha | Portal & private media/import · 4 task | 18 | Viewer mobile, private objects, import dry-run/commit |
| S7 — M7 — feature complete candidate | Calendar & recovery · 5 task | 21 | Calendar fixtures and binary backup restore, print |
| S8 — M8 — MVP beta approval | Release validation · 4 task | 15 | Security/restore/perf/UAT plus owner signoff |

Toàn bộ: 41 tasks, 175 points (gồm optional), 16 feature packages, 10 epics. P0/P1 là scope beta. Điểm dùng để phân nhóm, không quy đổi lịch nếu chưa có velocity.

Critical path (conceptual): Foundation → local safety/tenant model → canonical contracts + Supabase feasibility → schema/RLS → OTP/self-service/invite → genealogy → viewer/privacy/media/import/calendar → recovery/QA → owner release. Một số nhánh độc lập có thể làm song song, nhưng không bypass dependencies hoặc quality gates. S6 và S7 là waves nhiều module, có thể split sau capacity review. M5/M6 chỉ alpha synthetic; M8 beta cần signoff, không deploy tự động.

## 4. Detailed backlog
Mỗi task là đơn vị giao Codex, scope hẹp, dependency và AC kiểm thử được; không giao task blocked cho đến khi prereq pass. Các operationId khớp OpenAPI v1.

### Sprint 0 — Foundation

#### FGEN-001.01 — Repo policy & synthetic data
**P0 · 2 SP · decision · planned** | Depends: none

**User story:** Là chủ sản phẩm, tôi muốn dev không làm lộ dữ liệu thật.

**Technical tasks**
- Ghi nhận PD-002 seed giả, rà repo policy, ignored secrets và fixture rules
- Chốt quy trình branch/review/deploy; không đổi visibility repo tự động

**Acceptance criteria**
- [ ] PD-002 đã xác nhận, không cần xác minh lại; phần policy phải có owner approval
- [ ] Không đưa PII/secret vào git/test; không tự force-push hoặc đổi public/private

**Verification:** Review decision log và secret scan phạm vi được phép.

**Decision/blocker:** Owner xác nhận policy repo và quyền PR/merge.

#### FGEN-002.01 — Baseline inventory & reproducible install
**P0 · 3 SP · implementation · planned** | Depends: none

**User story:** Là developer, tôi muốn khởi động đúng codebase hiện hành.

**Technical tasks**
- Read HEAD, AGENTS, package scripts, environment; xác định Node/npm supported
- Thêm README setup, env.example placeholder, lockfile nếu thiếu; không đổi UI

**Acceptance criteria**
- [ ] Commit baseline được ghi; clean install theo lockfile thành công hoặc blocker network được tái hiện rõ
- [ ] README chạy local/build rõ ràng; không secret

**Verification:** npm ci (nếu npm), npm run build; log exact commands.

#### FGEN-002.02 — Typecheck, test harness & CI
**P0 · 3 SP · implementation · planned** | Depends: FGEN-002.01

**User story:** Là developer, tôi muốn regression được phát hiện trước merge.

**Technical tasks**
- Chọn test runner phù hợp, script typecheck/lint/test/build
- CI clean runner, caching lockfile, smoke fixture và secret check

**Acceptance criteria**
- [ ] CI chạy test/typecheck/build; thất bại merge gate được ghi rõ
- [ ] CSS/tree hiện tại không bị rewrite

**Verification:** CI log, unit smoke, typecheck; nếu thiếu dependency báo blocked.

#### FGEN-002.03 — Baseline UI regression references
**P1 · 2 SP · implementation · implemented locally; owner acceptance pending** | Depends: FGEN-002.02

**User story:** Là người dùng, tôi muốn các luồng hiện có vẫn hoạt động sau refactor.

**Technical tasks**
- Chạy app fixture 38 người, ghi screenshots/interaction smoke theo màn hình
- Xác định expected behaviors và lỗi baseline

**Acceptance criteria**
- [ ] Tree ngang/dọc, zoom, drawer, form, event, dark, print ghi baseline
- [ ] Không claim screenshots khi không chạy được

**Verification:** Browser smoke desktop/mobile, ghi lỗi thực tế.

#### FGEN-002.04 — Local Database Development Environment
**P1 · 2 SP · implementation · planned** | Depends: FGEN-002.02

**User story:** Là developer, tôi muốn có PostgreSQL local để phát triển và kiểm tra kết nối mà không đổi backend đã duyệt.

**Technical tasks**
- Thêm Docker Compose cho image `postgres:17` có sẵn, không pull; bind host port 5433, named persistent volume, healthcheck và environment variables.
- Cập nhật `.env.example`, `.gitignore`, README cho cách cấu hình, chạy, kết nối và kiểm tra dữ liệu còn sau restart.

**Acceptance criteria**
- [ ] Chỉ dùng image local `postgres:17`; service healthy và kết nối SQL được qua host port 5433.
- [ ] Dữ liệu smoke test còn sau container restart; named volume chỉ bị xóa theo lệnh destructive rõ ràng.
- [ ] Không thêm schema/migration nghiệp vụ hoặc đưa secret vào repository; Supabase vẫn là backend đã xác nhận.

**Verification:** Docker Compose config; start không pull; readiness + SQL connection; ghi/đọc smoke row qua restart; secret check.

#### FGEN-006.01 — Remove clan hardcodes
**P1 · 3 SP · implementation · planned** | Depends: FGEN-002.02

**User story:** Là admin một họ khác, tôi muốn form/event phản ánh đúng gia tộc.

**Technical tasks**
- Tách default name/branch/generation, location từ config
- Giữ seed demo riêng, không tự nhập tên/họ khác

**Acceptance criteria**
- [ ] Config họ A/B không lẫn defaults; xóa hardcode nghiệp vụ trong form/event
- [ ] UI seed gốc giữ tương thích

**Verification:** Unit, UI smoke 2 config synthetic.

### Sprint 1 — Data safety

#### FGEN-003.01 — Runtime legacy schema & validation
**P0 · 5 SP · implementation · implemented locally; owner acceptance pending** | Depends: FGEN-002.02

**User story:** Là admin, tôi muốn file sai không ghi đè gia phả.

**Technical tasks**
- Parse/validate member/config/events, types, sizes, duplicate ID, dangling refs, self edge
- Return safe structured issues; block mutation

**Acceptance criteria**
- [ ] Malformed/invalid JSON, orphan, duplicate và invalid year bị reject trước state write
- [ ] Không echo dữ liệu riêng tư

**Verification:** DATA-02, DB-10, API-11; fixture invalid/valid.

#### FGEN-005.01 — Cycle-safe lineage & graph validation
**P0 · 3 SP · implementation · implemented locally; owner acceptance pending** | Depends: FGEN-003.01

**User story:** Là người tra cứu, tôi muốn cây không crash khi dữ liệu lỗi.

**Technical tasks**
- Visited riêng theo chiều, iterative traversal; validate ancestor cycles & branch refs
- Test multiple spouses, disconnected roots, step/adoptive

**Acceptance criteria**
- [ ] Cycle/self-parent bị chặn trước write; traversal lỗi không stack overflow
- [ ] Không bỏ node hợp lệ chỉ vì visited chung

**Verification:** GRAPH-01/04, DB-08, API-07.

#### FGEN-004.01 — Versioned local repository & recovery
**P0 · 5 SP · implementation · implemented locally; owner acceptance pending** | Depends: FGEN-003.01, FGEN-005.01

**User story:** Là admin demo, tôi muốn cập nhật phiên bản mà không mất hồ sơ.

**Technical tasks**
- Bọc local persistence, có schemaVersion, migration, snapshot atomic/backup
- Catch parse/quota error và recovery, không auto-reset

**Acceptance criteria**
- [ ] Version bump, bad JSON, quota không ghi đè snapshot cũ
- [ ] Demo adapter giữ seed/IDs/đời, save status đúng

**Verification:** DATA-01/03; round trip, parse failure, quota simulation.

#### FGEN-003.02 — Local import preview & safe reset
**P0 · 3 SP · implementation · implemented locally; owner acceptance pending** | Depends: FGEN-003.01, FGEN-004.01

**User story:** Là admin, tôi muốn xem và xác nhận ảnh hưởng trước import/reset.

**Technical tasks**
- Dry-run counts/ref errors, explicit confirm, recovery snapshot before mutation
- Guard preview revision & reset confirmation

**Acceptance criteria**
- [ ] Invalid import no state change; valid preview+confirm applied once
- [ ] Failed save/restore giữ dữ liệu trước đó

**Verification:** DB-10/API-11 local fixtures, rollback.

#### FGEN-007.01 — Tenant domain & canonical schema ADR review
**P0 · 5 SP · implementation · implemented locally; owner acceptance pending** | Depends: FGEN-002.02

**User story:** Là architect, tôi muốn domain không phụ thuộc họ cụ thể.

**Technical tasks**
- Review approved ADR, types Clan/Branch/Account/Membership/Person/Parentage/Union/date precision
- Document invariants, ID mapping, 2 tenant fixtures & dual-role

**Acceptance criteria**
- [ ] Tenant scope required; Person != Account; no cross-clan links
- [ ] Canonical union 2 partners, edge type distinct; review unresolved calendar/visibility before irreversible migration

**Verification:** Domain unit/test fixtures, ADR checklist.

**Decision/blocker:** Review DB Spec constraints, semantics chưa rõ; default deny/unknown.

### Sprint 2 — Canonical model + feasibility

#### FGEN-008.01 — Canonical mapping & view-model adapter
**P0 · 5 SP · implementation · planned** | Depends: FGEN-003.02, FGEN-005.01, FGEN-007.01

**User story:** Là admin, tôi muốn migration giữ tất cả quan hệ đang có.

**Technical tasks**
- Map legacy IDs stable, branch review, spouse reverse dedup, date raw/unknown
- Adapter canonical nodes/edges to existing UI; conflict report

**Acceptance criteria**
- [ ] Seed count38, distribution2/1/5/5/11/11/3, refs/labels preserved; ambiguous cases surfaced
- [ ] Không sinh ngày giả, phối ngẫu/cha mẹ tự suy đoán

**Verification:** Graph-02/03/04, DB-10; parity fixtures.

#### FGEN-008.02 — Repository contracts + HTTP adapter
**P1 · 5 SP · implementation · planned** | Depends: FGEN-008.01, FGEN-004.01

**User story:** Là developer, tôi muốn thay persistence mà không viết lại UI.

**Technical tasks**
- Shared query/command interfaces, local demo & HTTP adapter
- Scope cache actor/clan/role, typed errors, feature gate

**Acceptance criteria**
- [ ] UI does not direct-write localStorage for new domain ops; mock HTTP works
- [ ] Tenant switch cancels/clears private requests

**Verification:** API-01/08/13 contract, local parity unit.

#### FGEN-008.03 — OpenAPI source of truth & contract harness
**P0 · 3 SP · implementation · planned** | Depends: FGEN-007.01, FGEN-002.02

**User story:** Là developer, tôi muốn frontend/backend thống nhất DTO.

**Technical tasks**
- Full OAS validator, pin toolchain, recheck 48 operations/71 schemas
- Generate reviewed shared DTO/client or mock; add contract-test pipeline

**Acceptance criteria**
- [ ] OAS meta-validation passes; all refs/examples and role headers match
- [ ] No unreviewed breaking changes, server-side validation separate

**Verification:** API-01/14; smoke mocks & invalid payload tests.

#### FGEN-009.01 — Supabase feasibility and cost decision
**P0 · 3 SP · decision · planned** | Depends: FGEN-007.01

**User story:** Là chủ sản phẩm, tôi muốn chọn region/plan/SMTP/host trước chi phí.

**Technical tasks**
- Review plan/quotas/storage/egress/backup and SMTP, network direct/pooler/custom login
- Budget model 2/10/100 synthetic tenants, decide dev/staging resources

**Acceptance criteria**
- [ ] Document dated assumptions/risks and owner approval
- [ ] No paid service/deploy/secret access without authorization

**Verification:** POC plan + cost decision review.

**Decision/blocker:** Owner duyệt plan, region, host, SMTP, budget và quyền tạo sandbox.

#### FGEN-009.02 — Supabase isolated sandbox POC
**P0 · 5 SP · spike · planned** | Depends: FGEN-009.01, FGEN-008.03

**User story:** Là architect, tôi muốn chứng minh restricted role/RLS và restore khả thi.

**Technical tasks**
- Approved isolated dev only: sample schema/role, transaction context pool, OTP/SMTP, private storage, backup DB+objects
- Record proof & blockers; do not use real PII

**Acceptance criteria**
- [ ] Two synthetic tenants negative access passes, pool context cleared; OTP and object access work
- [ ] Restore feasibility evidence; fail blocks FGEN-010 release

**Verification:** DB-02/03/11/13/15, API-02/05.

**Decision/blocker:** Chỉ thực hiện khi sandbox/credentials và chi phí được duyệt.

### Sprint 3 — DB isolation

#### FGEN-010.01 — Bootstrap roles, identity & tenant tables
**P0 · 5 SP · implementation · planned** | Depends: FGEN-009.02, FGEN-007.01

**User story:** Là developer, tôi muốn migration có schema bảo vệ ngay từ đầu.

**Technical tasks**
- Migrations 000–003: fgen/fgen_internal, owner/migrator/runtime, account/session/clan, branch/person/dates/membership/invite
- Explicit revoke default/public/Data API; no exposure before policy

**Acceptance criteria**
- [ ] Clean dev DB migrate reproducibly; composite FK branch/person, unique subject/slug; runtime non-owner non-BYPASSRLS
- [ ] No production run

**Verification:** DB-01/04/05/15 migration CI.

#### FGEN-010.02 — Genealogy/events/media/import schema
**P0 · 5 SP · implementation · planned** | Depends: FGEN-010.01, FGEN-005.01

**User story:** Là developer, tôi muốn DB canonical có constraints và audit.

**Technical tasks**
- Migrations 004–006, pair FK, union count/deferred validation, events/media/import/dedup/audit
- Add checks/indexes per physical spec; no invalid cross references

**Acceptance criteria**
- [ ] FK cross-tenant fail; bad union/invalid refs fail, no cascade person history
- [ ] revision/data/graph fields and indexes exist

**Verification:** DB-01/08/10/12, transaction tests.

#### FGEN-010.03 — RLS and trusted transaction context
**P0 · 8 SP · implementation · planned** | Depends: FGEN-010.02

**User story:** Là thành viên, tôi muốn họ khác không đọc hoặc ghi dữ liệu của tôi.

**Technical tasks**
- Migrations 007–008, RLS USING/WITH CHECK, runtime least privilege, restricted helpers and actor-only commands
- Transaction-local context, pooling reset, disable domain Data API

**Acceptance criteria**
- [ ] Anon/nonmember/viewer mutation/cross-tenant denied, missing context fail closed
- [ ] helper recursion avoided; no owner/service-role domain CRUD; rollback/pool reuse proven

**Verification:** DB-02/03/09/15; DB integration.

#### FGEN-010.04 — Synthetic tenants & migration CI
**P0 · 3 SP · implementation · planned** | Depends: FGEN-010.03

**User story:** Là QA, tôi muốn kiểm thử tenant isolation tái lập.

**Technical tasks**
- Migration 009 dev only; two clans + admin/viewer/dual roles, source fixtures
- CI SQL test, no prod seed autoload

**Acceptance criteria**
- [ ] All migrations and isolation negative tests pass in ephemeral staging; no real names/PII
- [ ] fixture restore parity

**Verification:** DB-01/02/03/08/15; CI.

### Sprint 4 — Auth & onboarding

#### FGEN-011.01 — BFF foundation & API middleware
**P0 · 5 SP · implementation · planned** | Depends: FGEN-010.04, FGEN-008.03

**User story:** Là developer, tôi muốn các route dùng cùng trust boundary.

**Technical tasks**
- Node/TS same-origin REST, validation, error envelope, request IDs, authz middleware, transaction context, rate/CSRF/Origin middleware
- Implement revision/idempotency helpers

**Acceptance criteria**
- [ ] No raw error/log PII, unknown fields reject; missing/stale revisions mapped; default deny
- [ ] Contract test middleware

**Verification:** API-01/03/05/08/14.

#### FGEN-011.02 — Email OTP & session lifecycle
**P0 · 5 SP · implementation · planned** | Depends: FGEN-011.01

**User story:** Là người thân, tôi muốn đăng nhập không cần password.

**Technical tasks**
- OTP request/verify via provider, templates, encrypted server session, cookie flags, refresh lock, logout; GET me
- Rate limits and uniform errors

**Acceptance criteria**
- [ ] Leading-zero code string; OTP expiry/failure throttling; verified subject unique; disabled user denied
- [ ] No provider tokens in browser, CSRF/Origin checks

**Verification:** API-02/03, DB-05.

**Decision/blocker:** SMTP/OTP/session TTL and abuse policy approved.

**OpenAPI operations:** requestOtp, verifyOtp, logout, getMe.

#### FGEN-011.03 — Self-service clan & settings read
**P0 · 5 SP · implementation · planned** | Depends: FGEN-011.02

**User story:** Là admin mới, tôi muốn tự tạo gia tộc riêng tư.

**Technical tasks**
- Actor-only create transaction: quota lock, slug uniqueness, first admin, audit/dedup; list own clans and get clan
- Onboarding/switcher UI, empty state

**Acceptance criteria**
- [ ] Concurrent same slug one clan/admin; retry same key no duplicate; viewer A admin B; no auto join
- [ ] Empty tree private, route scope server-enforced

**Verification:** DB-04/05, API-04/05.

**Decision/blocker:** Owner approves quota/slug/onboarding defaults.

**OpenAPI operations:** listClans, createClan, getClan.

#### FGEN-011.04 — Invitation, accept + revoke
**P0 · 5 SP · implementation · planned** | Depends: FGEN-011.03

**User story:** Là admin, tôi muốn mời và thu hồi người thân an toàn.

**Technical tasks**
- Invite viewer role fixed; digest/expiry/email match, resend revoke, named accept command; list/revoke membership
- Email delivery state truthful, audit; invite UX

**Acceptance criteria**
- [ ] Expired/wrong-email/replay denied; active same actor retry safe; revoked cannot rejoin stale invite; admin not downgraded
- [ ] Revoke effective next request; last admin guarded

**Verification:** DB-06/07, API-06.

**OpenAPI operations:** listInvitations, inviteViewer, acceptInvitation, revokeInvitation, listMemberships, revokeMembership.

### Sprint 5 — Genealogy core

#### FGEN-012.01 — Clan/branch API & configuration UI
**P0 · 5 SP · implementation · planned** | Depends: FGEN-011.03, FGEN-008.02

**User story:** Là admin, tôi muốn cấu hình tên và chi họ.

**Technical tasks**
- Implement get/list/create/patch branch, clan PATCH with policy config
- Revision checks, branch cycle, scoped UI

**Acceptance criteria**
- [ ] Viewer cannot mutate or see hidden branches; branch self/cycle rejected
- [ ] Config update preserves IDs and dataRevision/graph as relevant

**Verification:** DB-01/08, API-05/08.

**OpenAPI operations:** updateClan, listBranches, createBranch, getBranch, updateBranch.

#### FGEN-012.02 — Person CRUD/read projection & archive
**P0 · 5 SP · implementation · planned** | Depends: FGEN-012.01, FGEN-011.01

**User story:** Là admin, tôi muốn quản lý hồ sơ đúng quyền.

**Technical tasks**
- Create/patch/list/detail DTO admin/viewer, dates/private fields, archive preview+confirm
- Revision checks, search normalize, audit

**Acceptance criteria**
- [ ] Invalid refs/dates rejected; no private fields viewer; archive retains edges/history and stale preview rejected
- [ ] ID/generation preserved, no hard delete

**Verification:** API-01/07/08/09/12/13, DB-09.

**OpenAPI operations:** listPeople, createPerson, getPerson, updatePerson, getArchiveImpact, archivePerson.

#### FGEN-012.03 — Parentage and union commands
**P0 · 5 SP · implementation · planned** | Depends: FGEN-012.02, FGEN-010.02

**User story:** Là admin, tôi muốn chỉnh quan hệ chính xác.

**Technical tasks**
- Create/get/patch/delete edge, create/get/patch union; graph locks/revisions, explicit parent confirmation
- Canonical partner semantics & history

**Acceptance criteria**
- [ ] Concurrent inverse edges cannot commit both; self/dangling/cross-tenant invalid; exactly two distinct partners
- [ ] No implicit parent inference, no union hard delete

**Verification:** DB-01/08, API-07/08.

**OpenAPI operations:** getParentage, createParentage, updateParentage, deleteParentage, getUnion, createUnion, updateUnion.

#### FGEN-012.04 — Graph & lineage API projection
**P0 · 5 SP · implementation · planned** | Depends: FGEN-012.03

**User story:** Là người thân, tôi muốn tra tổ tiên/hậu duệ kể cả phả hệ phức tạp.

**Technical tasks**
- GET graph/lineage typed edge/node, root/branch/generation/depth/maxNodes bounds, filter visible nodes first
- Stable projection, truncation flag, no hidden endpoint IDs

**Acceptance criteria**
- [ ] Disconnected/multi-spouse/step cases and visible edges correct; caps return narrow_scope
- [ ] A→B ID denied, no hidden count or edge leak

**Verification:** GRAPH-04, DB-08/09/14, API-07/12/13.

**OpenAPI operations:** getGraph, getLineage.

#### FGEN-012.05 — Existing admin UI on HTTP features
**P1 · 5 SP · implementation · planned** | Depends: FGEN-012.04, FGEN-008.02, FGEN-002.03, FGEN-006.01

**User story:** Là admin, tôi muốn giữ giao diện đang quen khi dùng cloud.

**Technical tasks**
- Adapt App, MemberForm/Drawer/List/FamilyTreeCanvas to HTTP canonical VM
- Pending/save/error/conflict/refetch UI, preserve dark/zoom/print baseline

**Acceptance criteria**
- [ ] Admin can create/edit/relationship/archive with correct feedback; viewer no edit controls
- [ ] Regression smoke and no uncontrolled direct local mutation

**Verification:** E2E admin flow + baseline screenshot comparison.

### Sprint 6 — Portal & private media/import

#### FGEN-014.01 — Visibility policy decision & enforcement
**P0 · 3 SP · implementation · planned** | Depends: FGEN-012.04, FGEN-011.04

**User story:** Là người sống trong gia phả, tôi muốn thông tin riêng tư không tự mở.

**Technical tasks**
- Owner reviews fields (date/year/address/photo/notes/life/status/print), default deny
- Role DTO, all search/filter/graph/event/media/print surfaces, cache invalidation

**Acceptance criteria**
- [ ] Approved visibility matrix enforced server-side, not CSS
- [ ] No raw date/private notes/count/snippet/hidden ids; revoke clears access

**Verification:** DB-09/API-12 negative tests.

**Decision/blocker:** Owner xác nhận chính sách visibility/in/ảnh; unresolved fields remain private.

#### FGEN-014.02 — Family Viewer portal & mobile
**P1 · 5 SP · implementation · planned** | Depends: FGEN-014.01, FGEN-012.05

**User story:** Là người thân lớn tuổi, tôi muốn tra cứu dễ trên điện thoại.

**Technical tasks**
- Read-only home/list/drawer/tree + tenant switch; q accent folding incl đ; empty/denied states
- Keyboard focus/semantic buttons, tap targets, contrast, responsive widths

**Acceptance criteria**
- [ ] Viewer complete invited search→profile→lineage on phone; no mutations; switch cache isolation
- [ ] 320/375/768/1440 screen checks; no hover-only controls

**Verification:** API-12/13, E2E mobile keyboard desktop.

#### FGEN-013.01 — Private media pipeline API
**P0 · 5 SP · implementation · planned** | Depends: FGEN-012.02, FGEN-010.04, FGEN-014.01

**User story:** Là admin, tôi muốn tải ảnh an toàn và chỉ người được phép xem.

**Technical tasks**
- Upload validated raster bytes, size/pixel caps, strip EXIF, private storage pending→ready, scope proxy
- metadata/visibility/attach/detach, orphan cleanup; one avatar

**Acceptance criteria**
- [ ] Wrong bytes/oversized/SVG/remote URL rejected; BFF checks each stream; no public URL
- [ ] Failure cleanup, cross-tenant/revoked denied; attach/detach keeps refs

**Verification:** DB-11, API-10/12.

**OpenAPI operations:** uploadMedia, getMediaContent, getMedia, updateMediaVisibility, attachMedia, detachMedia.

#### FGEN-013.02 — Import dry-run and atomic commit API
**P0 · 5 SP · implementation · planned** | Depends: FGEN-013.01, FGEN-008.01

**User story:** Là admin, tôi muốn chuyển dữ liệu cũ mà không mất quan hệ.

**Technical tasks**
- Preview legacy/canonical manifest, private input TTL, safe issues/ID map; commit lock dataRevision, empty target default, idempotency
- Stage legacy embedded media; do not auto upload browser

**Acceptance criteria**
- [ ] Malformed/invalid no domain writes; stale import after unrelated event rejected; mapping count/edge parity, missing media blocks
- [ ] Atomic DB/audit; object stage separately with cleanup

**Verification:** DB-10, API-11.

**OpenAPI operations:** previewImport, getImportJob, commitImport.

### Sprint 7 — Calendar & recovery

#### FGEN-013.03 — Portable manifest and binary recovery design
**P0 · 5 SP · implementation · planned** | Depends: FGEN-013.02, FGEN-013.01

**User story:** Là admin, tôi muốn backup thật sự khôi phục được cả ảnh.

**Technical tasks**
- Export typed fgen.backup.v1 no auth/secret; explicit access/audit
- Design & review separate authorized binary bundle recovery with checksums/TTL/limits; update OpenAPI before new endpoints

**Acceptance criteria**
- [ ] Manifest reflects domain history; no viewer export; no claim manifest includes bytes
- [ ] Owner reviews full binary recovery contract, failure and rollback

**Verification:** DB-13/API-11/14; schema and privacy tests.

**Decision/blocker:** Approve portable binary workflow/API addition; cannot release media-bearing beta without restore.

**OpenAPI operations:** exportBackup.

#### FGEN-013.04 — Binary restore & recovery drill
**P0 · 5 SP · implementation · planned** | Depends: FGEN-013.03

**User story:** Là admin, tôi muốn dữ liệu và ảnh phục hồi đúng.

**Technical tasks**
- Implement approved recovery path; verify checksum/object access and import mapping; staging backup DB+objects and restore
- Document RPO/RTO actual measured

**Acceptance criteria**
- [ ] Staging restore returns rows, edge IDs, object checksums and correct roles; media missing fails safely
- [ ] No stale local rollback after server writes

**Verification:** DB-13, API-11/14; restore drill.

#### FGEN-015.01 — Calendar policy & verified fixtures
**P0 · 3 SP · decision · planned** | Depends: FGEN-012.02

**User story:** Là gia tộc, tôi muốn ngày giỗ không bị suy đoán sai.

**Technical tasks**
- Owner decide Vietnam calendar leap/day30/Tết/annual rule; choose library & trusted fixtures
- Unknown/partial dates remain unknown; canonical linked memorial rule

**Acceptance criteria**
- [ ] Document approved rules + fixture references; unresolved schedule returns null, no 1/1 fake
- [ ] No unsupported exact conversions

**Verification:** DB-12/API-09, calendar fixture review.

**Decision/blocker:** ADR-009 calendar rules, source fixtures and anniversary uniqueness.

#### FGEN-015.02 — Events/calendar endpoints and UI
**P1 · 5 SP · implementation · planned** | Depends: FGEN-015.01, FGEN-012.02, FGEN-014.01

**User story:** Là người thân, tôi muốn xem ngày giỗ sắp tới đúng.

**Technical tasks**
- Get/list/create/patch archive event, nextOccurrence derived date-only VN timezone; edit and sorted upcoming, unknown status
- Role visibility and query filters

**Acceptance criteria**
- [ ] Verified fixtures pass around leap/Tết/year, upcoming from date now; unknown stays null
- [ ] Admin edit rev, viewer sees permitted events only

**Verification:** CAL-01/02/03, DB-12/API-09.

**OpenAPI operations:** listEvents, createEvent, getEvent, updateEvent.

#### FGEN-015.03 — Print & accessible family experience
**P1 · 3 SP · implementation · planned** | Depends: FGEN-015.02, FGEN-014.02

**User story:** Là người thân, tôi muốn in cây được phép xem và đọc dễ.

**Technical tasks**
- A4 landscape print preview, legend/readable labels, honor visibility & scope; keyboard controls and reduced-motion audit

**Acceptance criteria**
- [ ] Print output no private fields, no clipped labels on representative tree; mobile/desktop keyboard complete tasks
- [ ] If viewer print not approved restrict by role

**Verification:** Print regression screenshots and accessibility smoke.

### Sprint 8 — Release validation

#### FGEN-016.01 — Integrated security and contract release gate
**P0 · 5 SP · implementation · planned** | Depends: FGEN-011.04, FGEN-012.05, FGEN-013.04, FGEN-014.02, FGEN-015.03

**User story:** Là owner, tôi muốn chứng minh quyền bảo mật trước dữ liệu thật.

**Technical tasks**
- Execute DB-01..15 + API-01..14 trace matrix, fuzz malformed payload, race, no raw secret, dependency/secret scan
- Verify actual OAS and every endpoint incl negative rights

**Acceptance criteria**
- [ ] All critical authorization/data loss/security failures fixed; all required endpoints tested with two tenants
- [ ] Report results, no false pass if blocked

**Verification:** CI integration/e2e/security evidence, regression.

#### FGEN-016.02 — Performance & usability benchmark
**P1 · 3 SP · implementation · planned** | Depends: FGEN-012.05, FGEN-014.02, FGEN-015.02

**User story:** Là viewer, tôi muốn cây đủ nhanh trên thiết bị phổ thông.

**Technical tasks**
- Synthetic 38/100/500/1000 nodes, mobile and desktop, cold/warm; record query/render memory, target proposals evaluated
- User task tests create/invite/search/lineage

**Acceptance criteria**
- [ ] Measured metrics with test environment and explicit limitations; no fabrication; owner accepts target or remediation
- [ ] No silent node loss/truncation

**Verification:** DB-14, API-13; benchmark report.

#### FGEN-016.03 — Beta readiness and approved deployment runbook
**P0 · 5 SP · release · planned** | Depends: FGEN-016.01, FGEN-016.02, FGEN-001.01

**User story:** Là owner, tôi muốn phát hành có thể rollback và hỗ trợ người thân.

**Technical tasks**
- Staging/prod separate secrets, backup/restore evidence, monitoring/redacted logs, legal/privacy review as appropriate, UAT, rollback and migration runbook
- Release checklist, incident contacts, cost/plan approval

**Acceptance criteria**
- [ ] No P0 blocker; owner accepts visibility/calendar/media policy, QA/restore/ops gate
- [ ] Explicit owner approve deployment; no auto production or paid resources

**Verification:** UAT admin invite/viewer, revoke, restore rehearsal, cutover and rollback dry-run.

**Decision/blocker:** Owner signoff production environment, spend, rollout, data policy.

#### FGEN-016.04 — Optional audit metadata endpoint
**P2 · 2 SP · implementation · planned** | Depends: FGEN-016.01

**User story:** Là admin, tôi muốn xem lịch sử thao tác không lộ nội dung riêng tư.

**Technical tasks**
- List audit metadata with cursor, admin-only, no old/new raw values; docs

**Acceptance criteria**
- [ ] API admin scope and paging valid; viewer denied, no raw PII
- [ ] Optional not beta blocker unless owner requests

**Verification:** API-05/12/13.

**OpenAPI operations:** listAudit.

## 5. Traceability & testing strategy
- Audit risk: DATA-01/03→004.01; DATA-02→003.01/003.02/013.02; GRAPH-01→005.01/012.03; GRAPH-02/03/04→008.01/012.03/012.04; CAL-01/02/03→015.01/015.02; SEC-01 resolved seed classification, repo policy→001.01; SEC-02→010.03/011; SEC-03→013.01; SEC-04→013.03/014.01; PROD-01→002; UX-01/02→006.01/014.02/015.03; PERF-01→016.02; ARCH-01→008.02/012.05.
- DB test matrix DB-01–15 and API-01–14 in Database/API specs; detailed per-task checks above; integrated 016.01 executes all required cases and reports actual results. Unit pure graph/date/validation; component/UI; SQL integration ephemeral DB with two tenants, dual role, pool reuse and concurrent writes; contract tests for all 48 operations incl role-negative; E2E admin creates clan/invite and viewer searches/switches/revoke; security/privacy/backup/recovery/performance.
- Test data: synthetic 38 original seed, 2nd synthetic tenant, 100/500/1000 load cases, invalid JSON/cycle/orphan, mixed parentage/spouse, partial/unknown dates, expired invites, stored media with known checksum. Do not use real names/PII in fixtures. Record commands, versions and outcomes. Negative authz tests MUST check denial and no data change; no test pass claims if dependencies unavailable.
- Full binary media restore is separate from JSON manifest; FGEN-013.03 approval and 013.04 drill gate before beta. Calendar rules and field visibility unresolved; owner decisions block release, not foundation. Explicit revision headers/idempotency are proposal in API spec; review before implementation, update contract if revised.

## 6. Definition of Ready / Done & Codex handoff
**Ready**: actual Git HEAD/branch checked, AGENTS/context read, task dependencies verified, no conflicting active PR, relevant ADR decision approved, fixture/test/access and scope clear. Missing dependency = BLOCKED, not pretend work complete. POC/cloud decisions need explicit sandbox/credentials/spend authorization.

**Done**: AC checked with evidence; tests relevant to change and regression run; build/typecheck/lint/CI results reported; scoped diff with no secrets or real data; backward compatibility/migration and rollback documented; no regression in approved UI; PR/review approval only if requested. Do not auto commit/push/merge/deploy or alter repository settings. Mark task complete only after evidence and owner review, optional tasks separately. Preserve current code and product intent rather than broad rewrites.

**Codex work packet template** (copy one ID per task):
- Repository QxNam/fgen; inspect current branch/HEAD and repo instructions; read current versions of referenced FGEN documents; verify task dependencies.
- Implement only the named task and acceptance criteria. Start read-only review, note current files, choose smallest safe diff; preserve existing user workflow and synthetic fixtures. Do not edit unrelated modules or implement future scope.
- Run relevant tests; if installation/network unavailable, explicitly list commands/blocked checks and avoid claiming pass. Provide summary, changed files, test output, risks, migration/rollback and next dependencies. Stop before commit/push/merge/deploy/paid resources unless separately authorized.
- Task ID, user story, technical tasks, AC, verification, operationIds, priority and decisions from JSON. For POC/decision tasks return evidence/design approval request before creating infrastructure.
- Suggested first implementation: FGEN-002.01 (no technical dependencies). Parallel planning-only 001.01; then 002.02 after baseline. Do not run whole backlog as one uncontrolled change.

## 7. Beta go/no-go
- Required P0/P1 task gates pass with actual test evidence; optional P2 not blocker. Build/CI green, full contract validation and security tests done; no known critical tenant/privacy/data-loss defects; migration restore parity and DB+object restore drill successful.
- Owner confirms field/print/visibility, calendar/leap, self-service quota/SMTP/region/cost, retention/backup and release environment. FGEN-016.03 requires explicit production approval; no deployment during planning.
- Pilot: admin create clan, add/import genealogy, invite relatives; viewer verified OTP sees allowed tree, searches/profile/lineage on mobile, sees permitted calendar; second tenant isolation and revoke proven. Measure success, errors, task time, invitation acceptance; baseline before KPI/SLAs; no unsupported metric claims.
- Rollback: before cutover local snapshot intact, feature flag rollback demo; after real writes preserve database contract/reconcile changes, roll back application only if compatible; freeze writes and approved restore if necessary. Never switch blindly to stale localStorage.
- Future scope explicitly deferred; customer feedback informs next ADR/roadmap.

## 8. Document and verification status
Companion JSON provides epics/features/sprints/tasks for Codex or issue import, no GitHub issue creation performed. Validated task IDs unique, dependency DAG acyclic, dependencies exist and not assigned later waves, all 48 operationIds present exactly once including optional audit, markdown and JSON generated from same task data. No live code/build/test/DB/CI run or cost estimates verified in planning. No calendar release date commitment; estimates and sprints are proposals.
