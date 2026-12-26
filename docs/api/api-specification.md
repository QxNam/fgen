# FGEN — API Specification v1.0
26/12/2026 | Project fgen | Proposed contract, chưa triển khai

Nguồn: System Architecture v1.0, ADR Register v1.1 và Database Specification v1.0. Supabase PostgreSQL/Auth/Storage, Node.js/TypeScript BFF, email OTP, self-service, Admin/Viewer, multi-tenant đã được chấp nhận. File FGEN_OpenAPI_v1.json là hợp đồng máy đọc được, không chứa host production/credentials. Không sửa source, deploy, chạy SQL hoặc tạo cloud resource.

## 1. Conventions & trust boundary
- Base URL /api/v1, same origin; canonical tenant path /clans/{clanId}; UUID. Slug dùng UI routing, không cấp quyền. BFF là cửa duy nhất tới domain; Supabase Data API domain disabled/restricted.
- JSON UTF-8, camelCase; mapper DB snake_case; timestamp UTC ISO8601, ngày dân sự YYYY-MM-DD; date âm/historical structured. Multipart media/import, binary media response; JSON backup manifest.
- 200 read/update/accept, 201 create, 202 OTP accepted, 204 logout. Object DTO hoặc {"items":[],"page":{"nextCursor":null}}. Shared error envelope. X-Request-Id và Cache-Control: private, no-store; không cache CDN.
- PATCH: absent unchanged, null clear nếu nullable; arrays dates/partners replace whole collection atomic; private object merge whitelist. Reject unknown fields/mass assignment; không tin role/owner/clan/account ID từ payload; server assigns IDs/revisions.
- Breaking changes dùng /v2; additive fields review contract, decoder tolerance có chủ đích. Không generate client/source code trong lần này.
- Cookie fgen_session opaque, HttpOnly Secure SameSite=Lax Path=/, host-only; BFF server-managed session (digest session secret + encrypted provider tokens), không đưa access/refresh token vào browser/localStorage.
- Tất cả authenticated unsafe methods kể cả logout/DELETE yêu cầu X-CSRF-Token bound session + allowlisted Origin. Public OTP POST JSON same-origin, anti-CSRF login, anti-abuse; GET /me lấy token CSRF. Provider token refresh server-side.
- Verify session → verified Account active → tenant resolution → membership live + role → resource ownership/visibility → transaction-local actor/clan, RLS → domain validation → mutation/DTO + audit. Default deny; inaccessible tenant/resource 404, role không đủ trong tenant đã được phép 403. Recheck kể cả replay.

## 2. Endpoint registry
Prefix /api/v1. public=OTP; authenticated=active account; member=active Admin/Viewer đúng tenant; admin=active admin đúng tenant. Mọi authenticated mutation yêu cầu CSRF. Các endpoint bổ sung như archive impact, detail edge/union, media visibility/detach, job status là proposal hoàn thiện thiết kế trước.

| Method / Path | Access | Operation | Success | Required command headers* |
|---|---|---|---|---|
| POST /auth/otp | public | Yêu cầu OTP email | 202 | — |
| POST /auth/verify | public | Xác minh OTP và tạo session | 200 | — |
| POST /auth/logout | authenticated | Thu hồi session | 204 | — |
| GET /me | authenticated | Tài khoản và CSRF token | 200 | — |
| GET /clans | authenticated | Danh sách gia tộc được phép | 200 | — |
| POST /clans | authenticated | Tạo Clan và Admin đầu tiên | 201 | Idempotency-Key |
| GET /clans/{clanId} | member | Cấu hình gia tộc | 200 | — |
| PATCH /clans/{clanId} | admin | Sửa cấu hình và visibility | 200 | X-Expected-Revision |
| GET /clans/{clanId}/branches | member | Danh sách chi | 200 | — |
| POST /clans/{clanId}/branches | admin | Tạo chi | 201 | Idempotency-Key, X-Expected-Graph-Revision |
| GET /clans/{clanId}/branches/{branchId} | member | Chi tiết chi | 200 | — |
| PATCH /clans/{clanId}/branches/{branchId} | admin | Sửa chi | 200 | X-Expected-Revision, X-Expected-Graph-Revision |
| GET /clans/{clanId}/people | member | Tra cứu theo tên và bộ lọc | 200 | — |
| POST /clans/{clanId}/people | admin | Tạo hồ sơ | 201 | Idempotency-Key, X-Expected-Graph-Revision |
| GET /clans/{clanId}/people/{personId} | member | Hồ sơ theo role | 200 | — |
| PATCH /clans/{clanId}/people/{personId} | admin | Sửa hồ sơ, ngày và thông tin riêng tư | 200 | X-Expected-Revision, X-Expected-Graph-Revision |
| GET /clans/{clanId}/people/{personId}/archive-impact | admin | Đánh giá ảnh hưởng archive | 200 | — |
| POST /clans/{clanId}/people/{personId}/archive | admin | Archive có xác nhận | 200 | Idempotency-Key, X-Expected-Revision, X-Expected-Graph-Revision |
| GET /clans/{clanId}/graph | member | Đồ thị đã giới hạn và projected | 200 | — |
| GET /clans/{clanId}/people/{personId}/lineage | member | Tổ tiên hoặc hậu duệ | 200 | — |
| GET /clans/{clanId}/parentages/{edgeId} | admin | Chi tiết cạnh để chỉnh sửa | 200 | — |
| PATCH /clans/{clanId}/parentages/{edgeId} | admin | Sửa cạnh và kiểm tra cycle | 200 | X-Expected-Revision, X-Expected-Graph-Revision |
| DELETE /clans/{clanId}/parentages/{edgeId} | admin | Gỡ cạnh có audit | 200 | Idempotency-Key, X-Expected-Revision, X-Expected-Graph-Revision |
| POST /clans/{clanId}/parentages | admin | Tạo cạnh cha mẹ - con | 201 | Idempotency-Key, X-Expected-Graph-Revision |
| GET /clans/{clanId}/unions/{unionId} | admin | Chi tiết episode hôn nhân | 200 | — |
| PATCH /clans/{clanId}/unions/{unionId} | admin | Sửa episode hôn nhân | 200 | X-Expected-Revision, X-Expected-Graph-Revision |
| POST /clans/{clanId}/unions | admin | Tạo hôn nhân và hai partner atomic | 201 | Idempotency-Key, X-Expected-Graph-Revision |
| GET /clans/{clanId}/events | member | Danh sách tộc sự | 200 | — |
| POST /clans/{clanId}/events | admin | Tạo tộc sự | 201 | Idempotency-Key |
| GET /clans/{clanId}/events/{eventId} | member | Chi tiết tộc sự | 200 | — |
| PATCH /clans/{clanId}/events/{eventId} | admin | Sửa hoặc archive tộc sự | 200 | X-Expected-Revision |
| POST /clans/{clanId}/media | admin | Upload raster private qua BFF | 201 | Idempotency-Key |
| GET /clans/{clanId}/media/{mediaId}/content | member | Stream ảnh được phép | 200 | — |
| GET /clans/{clanId}/media/{mediaId} | admin | Metadata ảnh để quản lý | 200 | — |
| PATCH /clans/{clanId}/media/{mediaId} | admin | Đổi visibility ảnh | 200 | X-Expected-Revision |
| POST /clans/{clanId}/people/{personId}/media | admin | Gắn ảnh đã ready vào hồ sơ | 201 | Idempotency-Key, X-Expected-Revision, X-Expected-Graph-Revision |
| DELETE /clans/{clanId}/people/{personId}/media/{mediaId} | admin | Gỡ liên kết ảnh, không xóa object | 200 | Idempotency-Key, X-Expected-Revision, X-Expected-Graph-Revision |
| GET /clans/{clanId}/invitations | admin | Danh sách lời mời | 200 | — |
| POST /clans/{clanId}/invitations | admin | Mời người thân với role Viewer | 201 | Idempotency-Key |
| POST /invitations/accept | authenticated | Chấp nhận lời mời bằng email verified | 200 | Idempotency-Key |
| POST /clans/{clanId}/invitations/{inviteId}/revoke | admin | Thu hồi lời mời | 200 | Idempotency-Key, X-Expected-Revision |
| GET /clans/{clanId}/memberships | admin | Danh sách membership của tenant | 200 | — |
| POST /clans/{clanId}/memberships/{accountId}/revoke | admin | Thu hồi membership | 200 | Idempotency-Key, X-Expected-Revision |
| POST /clans/{clanId}/imports/preview | admin | Dry-run import JSON | 201 | Idempotency-Key |
| GET /clans/{clanId}/imports/{jobId} | admin | Trạng thái và kết quả preview | 200 | — |
| POST /clans/{clanId}/imports/{jobId}/commit | admin | Commit preview đã xác nhận | 200 | Idempotency-Key |
| GET /clans/{clanId}/exports | admin | Tải backup manifest JSON | 200 | — |
| GET /clans/{clanId}/audit | admin | Audit metadata (optional MVP) | 200 | — |

*X-CSRF-Token bổ sung cho mọi authenticated mutation; audit GET optional MVP. Chi tiết parameter, request và response schema trong OpenAPI.

## 3. Authentication OTP & session
```mermaid
sequenceDiagram
 actor U as Người dùng
 participant B as FGEN BFF
 participant A as Supabase Auth
 participant D as PostgreSQL
 U->>B: POST /auth/otp
 B->>A: signInWithOtp email
 A-->>U: Mã OTP
 B-->>U: 202 uniform accepted
 U->>B: POST /auth/verify
 B->>A: verifyOtp
 A-->>B: Verified subject, session
 B->>D: Resolve account + server session
 B-->>U: 200 opaque cookie + CSRF
 U->>B: GET /clans
 B->>D: Own active memberships
 B-->>U: 200 list
```
POST /api/v1/auth/otp
```json
{"email":"viewer@example.com"}
```
202 (uniform, không khẳng định email delivered):
```json
{"accepted":true,"message":"Nếu yêu cầu hợp lệ, mã xác thực sẽ được gửi."}
```
POST /api/v1/auth/verify (mã minh họa không dùng được):
```json
{"email":"viewer@example.com","code":"012345"}
```
200, Set-Cookie: fgen_session=<opaque>; HttpOnly; Secure; SameSite=Lax; Path=/
```json
{"account":{"id":"11111111-1111-4111-8111-111111111111","displayName":null},"csrfToken":"synthetic-example-csrf-token-only"}
```
- Supabase provider manages OTP; configure both sign-up and existing account code templates, verified email, custom SMTP, provider limits. String six digits preserves leading zero. Uniform response prevents account enumeration; no OTP/email in logs. Propose cooldown 60s, max 5 failures per challenge/email+IP then temporary throttle pending provider/abuse review, not actual provider limits.
- Resolve Account by verified auth_subject, not email. Concurrent signup unique subject, disabled not reactivated. BFF verifies identity and email, encrypted tokens, session rotate on login; expiry/refresh server side, lock refresh concurrency. GET /me returns own profile + CSRF; POST logout revokes current session and expires cookie; other device sessions not necessarily revoked. No private token in DTO.
- 401 OTP_INVALID_OR_EXPIRED generic; 429 Retry-After; 503 provider unavailable. OTP endpoints use same-origin JSON; no custom OTP table, no password/Google login.

## 4. Self-service onboarding & invitations
```http
POST /api/v1/clans
X-CSRF-Token: <session-token>
Idempotency-Key: demo-create-clan-0001
Content-Type: application/json

{"name":"Gia tộc Demo","slug":"gia-toc-demo"}
```
201
```json
{"id":"22222222-2222-4222-8222-222222222222","slug":"gia-toc-demo","name":"Gia tộc Demo","role":"admin","revision":1,"graphRevision":1,"dataRevision":1}
```
CreateClan actor-only named atomic command: lock account, eligibility/quota checks, unique slug, Clan + first Admin membership + audit + dedup. No client role/owner field. Slug collision 409 SLUG_UNAVAILABLE generic; no public slug lookup. Empty tree legitimate, no auto seed/upload. Viewer A can create B as Admin without modifying A. List own memberships, slug routing matches list. Self-service does not mean public directory or auto-join. Ownership transfer/role escalation/archive clan not MVP routes.

POST /clans/{clanId}/invitations, admin + key:
```json
{"email":"viewer@example.com"}
```
201
```json
{"id":"66666666-6666-4666-8666-666666666666","targetEmail":"viewer@example.com","role":"viewer","state":"pending","expiresAt":"2026-12-28T01:00:00Z","revision":1,"deliveryState":"queued"}
```
Role always Viewer. 201 creation not mail delivery; deliveryState optional, unknown if no tracking; DB delivery persistence/outbox separate proposal. Token secure random, digest stored, raw emailed only, no list/log. Suggest 48h TTL and rate limits, explicit resend with new key revokes old pending token. Login recipient via OTP then POST /invitations/accept:
```json
{"token":"<one-time-invitation-token>"}
```
Accept lock invite/clan, current verified email matches, unexpired/pending, upsert membership without downgrade Admin. Generic 404 INVITATION_INVALID for missing/expired/mismatch/revoked; replay same actor only if membership still active, never reinstate revoked with old token. Token in fragment/POST, scrub URL, no analytics/referrer. Revoke requires membership revision + key, guard last active admin. Subsequent requests denied; other clan sessions unaffected. Previously copied data can't be recalled.

## 5. DTOs and genealogy
| DTO | Fields and semantics |
|---|---|
| Account/Me | own id/displayName plus session-bound CSRF |
| ClanSummary/Clan | tenant id/slug/name/role, config and revisions |
| PersonSummary | id/displayName; generationNo/lifeStatus/branchId/avatarMediaId only authorized |
| PersonViewer | view=viewer; permitted fields/date/media only; no private/source/raw date |
| PersonAdmin | view=admin; profile, private object, revisions, date visibility, media metadata |
| PersonCreate/Patch | allowed names/branch/generation/gender/life/dates/private; server owns ID/revision |
| ParentageCreate/Patch/Admin | parentId, childId, kind, parentRole, verificationStatus, private note; admin detail id/revision |
| UnionCreate/Patch/Admin | status, 2 distinct partners, positions, order/label, dates |
| Graph/GraphEdge | nodes, typed canonical parentage/union edge, graphRevision, truncation |
| Event | title/kind/schedule/location/person link, nextOccurrenceDate; optional visibility/revision fields |
| MediaPublic/Admin | permitted metadata, no objectKey, storage credentials; admin visibility/state/revision |
| ImportJob | safe counts/issues, expiry and targetDataRevision, no input bytes |
| BackupEnvelope | canonical versioned portable manifest, no identity/secret data |

OpenAPI contains concrete property schemas and required fields. Unknown nullable field differs from field omitted for privacy. Viewer default only allowed displayName/graph, generation/branch/lifeStatus policy-dependent; no private address/notes/raw dates/exact birth/photo unless explicitly allowed. Field filter/search must not leak private field through counts/sort/snippet; 403 FIELD_FILTER_NOT_ALLOWED. Branch hidden returns empty list/direct detail 404. Events/media member visibility plus clan policy; exclude edge if hidden endpoint. Never serialize DB row. Viewer visibility final field policy still open. Admin access limited own clan. Branch/Event common DTO omitted optional restricted properties; whole record ID/title only when resource visible.

### Create person
```http
POST /api/v1/clans/22222222-2222-4222-8222-222222222222/people
X-CSRF-Token: <token>
X-Expected-Graph-Revision: 1
Idempotency-Key: demo-person-create-01

{"displayName":"Nguyễn Văn A","generationNo":18,"lifeStatus":"deceased"}
```
201 receipt:
```json
{"id":"33333333-3333-4333-8333-333333333333","revision":1,"graphRevision":2,"dataRevision":2}
```
Viewer GET detail:
```json
{"id":"33333333-3333-4333-8333-333333333333","displayName":"Nguyễn Văn A","view":"viewer","generationNo":18,"lifeStatus":"deceased"}
```
Admin PATCH example:
```json
{"private":{"notes":"Tư liệu cần xác minh"},"dates":[{"kind":"birth","calendar":"solar","precision":"year","year":1940,"visibility":"admin"}]}
```
dates replaces entire date set when supplied, unique birth/death × solar/lunar max4. Unknown/approx/year preserve originalText, no default Jan1, date validation checks calendar/day/leap consistency. No inferred age or false giỗ. Person branch refs same tenant, duplicate name allowed, absolute generation not auto-renumbered. Graph revision required for person/branch edit to simplify concurrency, private-only mutation need not increment graph but data revision always increments. Admin detail GET returns current revision; graph or clan GET returns graphRevision. Archive impact GET returns counts/person/graph/data revisions; POST confirmed + expectedDataRevision, headers, key. Recalculate impact in lock, soft archive preserve relationships/audit; filter nodes/edges, linked events review; no hard deletion or silent cascade. No restore endpoint until workflow reviewed.

### Parentage & unions
POST parentages:
```json
{"parentId":"33333333-3333-4333-8333-333333333333","childId":"44444444-4444-4444-8444-444444444444","kind":"biological","parentRole":"father"}
```
Ensure same-tenant composite FK, no self/duplicate/cycle. Lock graph before reachability check, concurrent inverse edges cannot both commit. Step not automatically ancestry; biological/adoptive/unknown semantics as domain; generation mismatch warning/review policy. No automatic parent from spouse. PATCH uses edge revision + graph revision; DELETE edge only preserves people and audits; returns deleted ID/last revision and new graph/data revisions.

POST unions (independent synthetic example, no inference from parentage example):
```json
{"status":"current","partners":[{"personId":"33333333-3333-4333-8333-333333333333","position":1},{"personId":"44444444-4444-4444-8444-444444444444","position":2}]}
```
Exactly two different same-tenant persons, unique position1/2, per-side metadata optional; canonical marriage episode, repeat pair for legitimate remarriage; transaction insert both partners, deferred count check. PATCH partners replace only on explicit confirmed correction, reject ambiguous historical reassignment; no hard-delete union. Source notes admin-only. Date precision/unknown validated.

### Graph & search
GET /clans/{clanId}/graph?rootId={uuid}&depth=4&maxNodes=500.
```json
{"clanId":"22222222-2222-4222-8222-222222222222","graphRevision":4,"nodes":[{"id":"33333333-3333-4333-8333-333333333333","displayName":"Nguyễn Văn A","generationNo":18},{"id":"44444444-4444-4444-8444-444444444444","displayName":"Nguyễn Thị B","generationNo":19}],"edges":[{"id":"55555555-5555-4555-8555-555555555555","type":"parentage","source":"33333333-3333-4333-8333-333333333333","target":"44444444-4444-4444-8444-444444444444","kind":"biological"}],"truncated":false,"nextAction":null}
```
Default maxNodes 500, max1000, explicit depth 0–20; deterministic multiple roots/disconnected components; if scope exceeds cap set truncated:true, nextAction:narrow_scope, UI prompt branch/root/depth. No cursor continuation for graph v1. Only edges between returned nodes; no coordinate rendering in API. Lineage ancestors/descendants required direction, step excluded default, visited independent by direction. GET people uses cursor, q normalized Vietnamese incl đ, branch/generation/life filters only permitted; preserve original text. Unknown root/hidden tenant 404.

## 6. Events/calendar, media, import/export
Event create example:
```json
{"kind":"death_anniversary","personId":"33333333-3333-4333-8333-333333333333","title":"Ngày giỗ tổ","schedule":{"calendar":"lunar","recurrence":"annual","month":7,"day":12,"leapMonth":false,"leapPolicy":"unresolved","missingDayPolicy":"unresolved","timezone":"Asia/Ho_Chi_Minh"},"visibility":"admin"}
```
Once requires exact complete date, annual known day/month or unresolved historical fields; lunar day≤30, year/day validity. Unresolved leap/missing day policy → nextOccurrenceDate:null; no invented occurrence. ADR-009 still open; rule labels proposal. Upcoming ordered by computed date, unknown excluded from upcoming but retained all list; range inclusive local civil date. Canonical active anniversary by person when policy approved. PATCH archive:true soft; no reminder API.

Media upload multipart file and optional visibility (default admin); approved JPEG/PNG/WebP bytes only, verify decoder; proposed max10MB/20MP, remove EXIF, no remote URL fetch, SVG/HTML denied. Private storage pending→ready; only stream authorized ready bytes with correct MIME and nosniff/no-store, no public/signed URL. Attach/detach with person/graph revision; one avatar, conflict if replacing without explicit detach; GraphMutation.id is personId, revision updated person, not fabricated junction UUID. Visibility change invalidates graph if needed; no object delete until recovery/retention policy. DB/object not atomic, cleanup orphan.

Import preview multipart file, proposed 25MB/1000 persons and bounded edges; legacy format or fgen.backup.v1. Parse/validate schema, duplicate/ref/cycle, mapping, dates/union conflicts, default empty destination only. Parseable domain failure returns 201 preview_invalid; malformed JSON HTTP400; safe summary not raw PII. GET job status. Commit with confirmation, expectedDataRevision and idempotency:
```json
{"confirmed":true,"expectedDataRevision":1}
```
Lock clan, revalidate target data revision (incl unrelated event/media changes), mapping/empty destination, commit atomic DB, stage media separately. Preview no domain writes, raw file private TTL. Reject MERGE_NOT_SUPPORTED; no name merge. Export admin-only typed fgen.backup.v1 manifest, confirmation in UI and audit, Content-Disposition attachment, historical records, no account/session/invite/membership/secret. Media manifest stores metadata, checksum + attachments but **not binary bytes**. If media not available in authorized recovery, block full commit MEDIA_RECOVERY_REQUIRED; full binary backup workflow remains open and mandatory before media-bearing beta restore, operational DB+object backups separate. Legacy embedded valid raster can stage, external URLs manual; no SSRF. No automatic LocalStorage upload.

## 7. Revision, idempotency, pagination
- Explicit X-Expected-Revision (entity) and X-Expected-Graph-Revision (aggregate), positive safe JS integer; no ETag/If-Match in v1, selected alternative permitted by architecture. Missing header 428 PRECONDITION_REQUIRED; mismatch 409 *_REVISION_CONFLICT. Import/archive expectedDataRevision body required; mismatch 409. Recheck under lock, increment atomically, no blind retry overwrite. Refetch and human merge. dataRevision for every genealogy mutation, graphRevision for graph/label/visibility affecting projection. Resource receipts compact; refetch data.
- Idempotency-Key required as registry; digest canonical request incl precondition headers / upload bytes, scope actor/clan/operation (pre-tenant create actor), accept invite narrow resolved scope. Same key/digest recheck live auth first, safe current receipt/replay before stale revision; different payload 409. Proposed TTL24–48h pending review, no exactly-once claim after expiration. UI new key only for new confirmed intent.
- Pagination default 50/max100; cursor opaque signed/validated actor/tenant/role/filter/sort, stable seek (normalized allowed name,id or date,id), no totalCount, no snapshot guarantee across mutations; reject malformed/cross-scope 400. Client memory caches scoped account/clan/role/visibility, clear on switch/logout/revoke; no private localStorage or shared CDN.

## 8. Error codes
```json
{"error":{"code":"RELATION_CYCLE","message":"Quan hệ này tạo vòng lặp phả hệ.","requestId":"req_demo_001","fieldErrors":[{"path":"parentId","code":"cycle"}]}}
```
| HTTP | Codes | UI |
|---|---|---|
| 400 | INVALID_REQUEST, UNKNOWN_FIELD, CURSOR_INVALID | fix form |
| 401 | AUTH_REQUIRED, SESSION_EXPIRED, OTP_INVALID_OR_EXPIRED | login; clear private cache |
| 403 | FORBIDDEN, CSRF_INVALID, FIELD_FILTER_NOT_ALLOWED | deny; no unsafe retry |
| 404 | RESOURCE_NOT_FOUND, INVITATION_INVALID | generic inaccessible |
| 409 | SLUG_UNAVAILABLE, IDEMPOTENCY_CONFLICT, REVISION_CONFLICT, GRAPH_REVISION_CONFLICT, DATA_REVISION_CONFLICT, DUPLICATE_RELATION, LAST_ADMIN, AVATAR_EXISTS, MERGE_NOT_SUPPORTED, IMPORT_STATE_CONFLICT, CLAN_QUOTA_REACHED | refetch/review conflict |
| 413 | PAYLOAD_TOO_LARGE | reduce upload |
| 415 | UNSUPPORTED_MEDIA_TYPE | format |
| 422 | VALIDATION_FAILED, SELF_RELATION, RELATION_CYCLE, INVALID_UNION, INVALID_DATE, INVALID_REFERENCE, IMPORT_VALIDATION_FAILED, MEDIA_RECOVERY_REQUIRED | validation feedback |
| 428 | PRECONDITION_REQUIRED | refetch revision |
| 429 | RATE_LIMITED | Retry-After |
| 500 | INTERNAL_ERROR | request ID; no stack |
| 503 | SERVICE_UNAVAILABLE | retry transient read/idempotent key |

Machine codes stable; fieldError safe path/code only, no raw input/private data. Unknown resource ID generic no tenant ownership leak. Reusable error responses in OpenAPI; uncommon statuses included conservatively. Schema validates shape; cross-row constraints authorization calendar require server and DB tests.

## 9. Authorization matrix
| Operation | Public | Auth no membership | Viewer | Admin |
|---|---|---|---|---|
| OTP request/verify | Yes | Yes | Yes | Yes |
| Own Account/clans/create/accept invite | No | Eligible | Eligible | Eligible |
| Clan/people/graph/events read | No | No | Projected | Own tenant |
| Write people/branch/relationship/event/media | No | No | No | Own tenant |
| Invite/revoke/import/export/audit | No | No | No | Own tenant |
| Private media content | No | No | Authorized ready only | Own tenant |

BFF verified account and membership before every operation; transaction-local context, limited role and RLS per Database Specification. Actor-only named commands for create/list/accept, no global bypass. CSRF not identity. API projection and DB row filter distinct; all relationship/reference/visibility checks, search/count/media/export obey tenant scope. Audit metadata only. No cross-clan graph linking or public viewers. Default deny sensitive fields; final visibility and calendar policy TBD.

## 10. Tests, rollout and outstanding decisions
| ID | Acceptance |
|---|---|
| API-01 | route/method/DTO/errors schema and unknown field/UUID validation |
| API-02 | OTP leading zero, generic errors/rate limit/identity mapping, no leaked tokens |
| API-03 | cookie CSRF Origin, refresh/logout/disabled account |
| API-04 | self-service atomic admin, slug/quota concurrency, duplicate idempotent create |
| API-05 | cross-tenant URL/body/search/graph/export/media/db; no information leak, pool reuse |
| API-06 | viewer every mutation denied, invitation expired/wrong email/revoke/replay, last admin |
| API-07 | parentage cycle/concurrent inverse edges, union count, disconnected/mixed graph, truncation |
| API-08 | missing/stale revision, same key replay, stale import after unrelated mutation |
| API-09 | partial/unknown dates, leap/day policy unresolved, no false giỗ |
| API-10 | media MIME/size/visibility, attach/detach, orphan and missing objects |
| API-11 | invalid/valid import preview no writes, rollback/seed mapping, missing media blocks |
| API-12 | privacy projection including search/count/edges/exports/errors/log |
| API-13 | cursor scope and bounds, deterministic graph |
| API-14 | contract mock tests, backup DB+object restore, staging and CI |

Delivery: FGEN-002 build/CI → 003/004/005 safety → 007/008 tenant/repository → 009 Supabase feasibility POC → 010 DB/RLS → 011 OTP/self-service/invite → 012 people/graph APIs → 013 media/import → 014 visibility/mobile → 015 calendar → 016 beta gate. OpenAPI contract input for generated TS client/mock after approval, not generated now.

Validation performed: OpenAPI JSON 3.1.0, 48 operations / 35 paths / 71 schemas, 14 embedded synthetic examples. JSON parsed, local refs resolved, each schema checked by Draft202012Validator, example data schema/format validation, route path parameter parity, unique operationId, CSRF header on authenticated unsafe operations, success status. No complete OpenAPI meta-validator installed, no live API/DB/mock server/RLS integration or security test. x-fgen-access documentation extension not actual enforcement. Contract is proposal.

Open decisions: exact visibility/calendar policy; operational limits/cursor/session TTL, self-service quota, OTP delivery/SMTP, manifest binary media recovery, avatar replacement UX; explicit revision header strategy chosen for v1, not implementation yet. Full binary restore design gate before beta. No source/resource changes/costs.

Official references checked: https://spec.openapis.org/oas/v3.1.1.html ; https://supabase.com/docs/reference/javascript/auth-signinwithotp ; https://supabase.com/docs/reference/javascript/auth-verifyotp . OpenAPI 3.1.0 syntax targeted for compatibility. Next deliverable Development Backlog with epics, dependencies, acceptance, release gates; no code before explicit authorization.
