# FGEN — System Architecture v1.0
**Architecture proposal / Technical design baseline**  
Ngày 26/12/2026 · Project fgen · Chủ sở hữu sản phẩm: QxNam  
Trạng thái: **Đề xuất để review, chưa triển khai**. Không sửa mã nguồn, tạo migration thật, tài nguyên cloud, issue, commit hoặc deploy.

## 1. Executive summary và cơ sở thiết kế
Nguồn nghiệp vụ: FGEN_Initial_Audit.md (commit [f069f43](https://github.com/QxNam/fgen/commit/f069f4385761f33966c7028652b85dd077bec083)) và FGEN_Product_Direction_v1.md, phiên bản 1.0 của hai tài liệu. Đây không phải audit lại HEAD mới. Chưa có build/E2E được xác minh ở baseline; cần kiểm tra trước triển khai.

**Đã xác nhận:** PD-001: SaaS đa dòng họ; PD-002: seed giả; PD-003: MVP cho người thân tra cứu. Admin/Viewer, lời mời riêng tư, không billing, backend cụ thể là đề xuất kế thừa Product Direction. Các thông số/threshold trong tài liệu này là mục tiêu kỹ thuật dự kiến, không phải SLA đã cam kết.

**Khuyến nghị:** modular monolith, React/Vite/TypeScript hiện tại → backend-for-frontend (BFF) REST trên Node.js/TypeScript → PostgreSQL + managed Auth + private object storage (ưu tiên đánh giá Supabase). Một database, shared schema, tenant discriminator `clan_id`, composite FK và RLS; không tách database mỗi họ trong MVP. Một tenant là một **không gian gia phả** (Clan), không suy ra từ họ người. Account độc lập với Person. API kiểm tra quyền ở server; DB giới hạn truy cập theo tenant và quyền. Không mở Data API trực tiếp cho domain tables trong phương án BFF. Không dùng microservices, graph database, message broker, Kubernetes, AI hoặc billing cho MVP.

### 1.1 Các yêu cầu định hướng kiến trúc
| Driver | Ý nghĩa | Tiêu chí thiết kế |
|---|---|---|
| Tenant isolation | Họ A không đọc/ghi dữ liệu họ B | DB + API + media, search, export, cache, background jobs có tenant scope; negative test |
| Genealogy correctness | Không phá quan hệ, tránh vòng lặp, bảo tồn dữ liệu lịch sử | Canonical edges, FK, transaction, validator, audit, migration |
| Privacy | Dữ liệu người sống và tư liệu gia đình cần quyền phù hợp | Private-by-default, projection theo role/field, revoke |
| Maintainability | Kế thừa 7.557 dòng TS/TSX | Tách domain, repository, DTO; không rewrite |
| Usability | Người thân và người lớn tuổi dùng mobile | Responsive tree/list, read-only portal, tìm không dấu |
| Operability | Nhóm phát triển nhỏ | Managed services, CI, backup/restore, logs không PII, staging riêng |
| Cost | Chưa biết ngân sách và traffic | Đo workload trước chọn region/plan; tránh dịch vụ dư thừa |

## 2. C4 level 1 — System context
```mermaid
flowchart LR
  AD[Clan Admin] -->|Tạo, quản lý, mời| F[FGEN SaaS]
  V[Family Viewer] -->|Tra cứu, xem lịch| F
  OP[Operator FGEN] -->|Triển khai, hỗ trợ giới hạn| F
  F -->|Xác thực| ID[Managed Identity provider]
  F -->|Gửi OTP và lời mời| MAIL[Email delivery]
  F -->|Lưu ảnh, backup| STORE[Private object storage]
```
Người ngoài tenant không có quyền đọc ngay cả khi biết tên/slug/UUID. Operator không mặc định là admin tất cả gia tộc. Quyền hỗ trợ đặc biệt phải là quy trình được duyệt, giới hạn thời gian, ghi log; không đưa vào portal người thân.

## 3. C4 level 2 — Container / deployment
```mermaid
flowchart TB
  C[Browser / React SPA] -->|HTTPS, same-origin /api/v1| API[BFF: Node TypeScript REST]
  API -->|Identity verify and refresh| AU[Managed Auth]
  API -->|Transactional SQL, role restricted| DB[(PostgreSQL)]
  API -->|Authorized media proxy| OS[(Private object storage)]
  API -->|Invite/OTP delivery| EM[Email provider]
  API -->|Structured telemetry, request id| OBS[Logs & metrics]
  W[Scheduled worker: optional] -->|Tenant-scoped jobs| DB
  DB --> BK[(Encrypted backup)]
  OS --> BK
```
- Frontend giữ React, mobile responsive, router theo /clans/:slug; slug chỉ dùng định tuyến, resolve sang UUID rồi kiểm tra membership. Static assets public nhưng không embed data thật.
- BFF là cửa duy nhất cho dữ liệu domain. Có thể serve SPA build và API trên một origin; nếu deploy tách thì reverse proxy /api và khóa CORS. Tách dev/staging/prod toàn bộ DB, Auth, bucket, secrets; staging chỉ dùng synthetic.
- PostgreSQL quản lý schema và transaction; không cung cấp connection/role/password cho browser. Chọn mô hình RLS có context transaction-owned (mục 7), không dựa vào JWT custom tenant role lâu hạn.
- Media private, đường dẫn object do server cấp; GET qua BFF có auth để giảm cửa sổ revoke; có thể tối ưu signed URL ngắn hạn sau khi duyệt tradeoff.
- Worker trong cùng codebase chỉ cần khi có tác vụ như import lớn, tạo thumbnail hoặc email retry. MVP import nhỏ synchronous trong giới hạn; không thêm queue trước khi có bằng chứng cần.
- Deployment khuyến nghị ban đầu: một service Node container + managed Postgres/Auth/Storage. Nếu lựa chọn Supabase, app server có thể đặt trên Google Cloud Run hoặc hosting Node phù hợp; region/egress/chi phí/SMTP cần ADR. Không phụ thuộc Google AI Studio làm host duy nhất.

## 4. C4 level 3 — Application components và module boundaries
```mermaid
flowchart LR
 UI[React screens] --> Q[Query and command hooks]
 Q --> R[Repository interface]
 R --> L[Local adapter: demo only]
 R --> H[HTTP adapter]
 H --> B[Routes + auth + validation]
 B --> C[Clan and membership]
 B --> G[Genealogy service]
 B --> E[Calendar service]
 B --> M[Media service]
 B --> I[Import export service]
 G --> P[Domain graph and rules]
 C --> T[Transaction and tenant context]
 G --> T
 E --> T
 M --> T
 I --> T
 T --> D[(Postgres)]
```

| Module | Ownership | Không được làm |
|---|---|---|
| Identity & Session | Auth provider adapter, session/refresh/logout, account mapping | Không tự lưu mật khẩu hoặc tin email chưa xác minh |
| Tenant & Membership | Clan, branch, membership, invitation, role/visibility | Không để client tự nâng role hoặc đổi clan trên record |
| Genealogy | Person, Parentage, Union, lineage, projection, provenance | Không suy đoán từ họ, giới tính hoặc phối ngẫu |
| Calendar & Event | Ngày theo hệ lịch, recurrence, giỗ, query upcoming | Không lấy ngày mặc định khi unknown |
| Media | Upload, validation, storage, authorize stream, metadata | Không public bucket, không tải URL tùy ý server-side |
| Import/Export | Parse, validation, dry run, map legacy, transaction, backup | Không replace tenant data âm thầm |
| Audit & Ops | Audit mutation, idempotency, logging, alerts, backup | Không log token, ảnh, email/PII không cần thiết |

### 4.1 Cấu trúc repo đích (từng bước, không yêu cầu đổi toàn bộ layout ngay)
```text
src/                              # frontend hiện tại (giữ entrypoint)
  components/                     # giữ HomeTab, FamilyTreeCanvas...
  features/{clans,genealogy,events,settings,auth}/
  application/                    # UI hooks + view model
  data/{repository,local,http}/
  domain/                         # shared pure types/rules (chuyển dần nếu cần)
server/
  src/{routes,auth,tenancy,modules,db,infra}/
shared/
  contracts/                     # DTO/schema, validation; không import secrets
  domain/                        # pure graph/date primitives, dùng được cả server/UI
db/migrations/                   # versioned SQL, review, separate deployment role
tests/{unit,integration,e2e,fixtures}/
docs/{architecture,adr,api}/
```
Tách `App.tsx` thành app shell, routing, clan context và feature state; tách `FamilyTreeCanvas` thành domain projection (nodes/edges), layout, render/interactions; tách `MemberFormModal` thành section + domain command. Dùng adapter chuyển canonical domain sang view model gần với FamilyMember để giữ UI. Shared domain là logic thuần; quyền luôn được thực thi lại server. Chỉ sau ADR mới quyết định npm workspaces/ORM.

## 5. Database ERD — logical model
Tất cả tenant-owned tables dùng UUID id (hoặc composite PK cho junction), `clan_id NOT NULL`; FK gắn cả clan_id và ID nhằm chống cross-tenant relation. Account và Clan là global; account identity từ auth provider, không lưu password. Tên table dưới đây là logical snake_case; family_union thay tên UNION reserved.

```mermaid
erDiagram
    ACCOUNT ||--o{ MEMBERSHIP : joins
    CLAN ||--o{ MEMBERSHIP : contains
    CLAN ||--o{ INVITATION : issues
    CLAN ||--o{ BRANCH : organizes
    BRANCH o|--o{ BRANCH : parent_of
    CLAN ||--o{ PERSON : records
    BRANCH o|--o{ PERSON : groups
    PERSON o|--o{ MEMBERSHIP : optionally_links
    PERSON ||--o| PERSON_PRIVATE : has
    PERSON ||--o{ PERSON_DATE : has
    PERSON ||--o{ PARENTAGE : parent
    PERSON ||--o{ PARENTAGE : child
    PERSON ||--o{ UNION_PARTNER : participates
    FAMILY_UNION ||--|{ UNION_PARTNER : exactly_two
    CLAN ||--o{ FAMILY_UNION : contains
    CLAN ||--o{ EVENT : schedules
    PERSON o|--o{ EVENT : commemorates
    PERSON ||--o{ PERSON_MEDIA : attaches
    MEDIA ||--o{ PERSON_MEDIA : references
    CLAN ||--o{ MEDIA : owns
    CLAN ||--o{ IMPORT_JOB : imports
    CLAN ||--o{ CHANGE_LOG : records
```

### 5.1 Data dictionary (đủ để viết migration schema draft)
PK là id trừ trường hợp được ghi rõ; mọi tenant-owned table có FK clan_id → clan.id, created_at/updated_at UTC nếu là mutable entity; revision integer tăng theo thay đổi đối với person/branch/event/union/clan. Các timestamps không thay thế ngày lịch sử.

| Table | Trường chính | Constraints / lifecycle |
|---|---|---|
| account | id UUID, auth_subject UUID unique, display_name, status | Global; subject verified, provider adapter; không để lộ account/email trong tenant directory |
| clan | id, slug, name, patriarch_name, ancestor_origin, hall_title, history_summary, settings JSONB validated, graph_revision, status | Slug unique normalized; trạng thái active/archived; graph_revision tăng khi đổi node/edge ảnh hưởng graph |
| membership | clan_id, account_id, role admin/viewer, state active/revoked, linked_person_id nullable, invited_by, joined_at, revoked_at | PK(clan_id,account_id); composite FK linked person; account không tự gán; không revoke admin cuối cùng; nếu account disabled thì deny |
| invitation | id, clan_id, target_email_normalized (restricted), token_digest, role viewer, issued_by, expires_at, state pending/accepted/revoked, accepted_by/at | Token digest unique; một lần dùng, email đã xác minh, expiry; role không lấy từ request accept |
| branch | id, clan_id, name, parent_branch_id?, description, status, revision | Unique(clan_id,id); composite self FK; không tự trỏ/vòng lặp; tên trùng có thể ở parent khác; không đổi ID khi rename |
| person | id, clan_id, branch_id?, last_name, middle_name, first_name, display_name, search_name_norm, gender nullable, life_status living/deceased/unknown, generation_no?, temple_name, real_name, biography_public?, revision, archived_at? | unique(clan_id,id); composite branch FK; generation dương nếu có, không auto renumber; không unique fullName; kiểm soát text length |
| person_private | clan_id, person_id, current_residence?, burial_place?, biography_private?, notes? | PK(clan_id,person_id), composite FK; admin-only default; không gửi trong tree DTO |
| person_date | id, clan_id, person_id, kind birth/death, calendar solar/lunar, year?, month?, day?, leap_month? tri-state, precision, original_text, normalized_solar_date?, visibility | Unique(clan_id,person_id,kind,calendar) trong MVP; precision và component có consistency; unknown có thể là không có row; raw text mặc định admin, projection chọn lọc |
| parentage | id, clan_id, parent_id, child_id, kind biological/adoptive/step/unknown, parent_role father/mother/other/unknown, verification_status, source_note_private?, revision | composite FK cả hai phía; check parent ≠ child; unique(clan_id,parent_id,child_id,kind); không cycle trong ancestry graph; step không tự thành biological |
| family_union | id, clan_id, status current/divorced/widowed/unknown, start_date JSONB?, end_date JSONB?, source_note_private?, revision | canonical một episode hôn nhân; date JSONB theo GenealogicalDate schema; cùng cặp có thể tái hôn theo episode khác; không tự tạo episode khi status xung đột |
| union_partner | clan_id, union_id, person_id, order_for_person?, label?, position 1 hoặc 2 | PK(clan_id,union_id,person_id); unique(clan_id,union_id,position); đúng 2 partner khác nhau khi commit; composite FK union/person |
| event | id, clan_id, person_id?, kind death_anniversary/clan_meeting/renovation/other, title, description, location, schedule JSONB, next_occurrence_date?, visibility, revision, archived_at? | Composite FK person; schedule validated, recurrence rule, local civil date; partial unique giỗ active canonical theo person nếu áp dụng; sự kiện khác độc lập |
| media | id, clan_id, object_key, media_type, byte_size, checksum, width?, height?, state pending/ready/quarantined/deleted, visibility, uploaded_by | Unique object_key, server-generated tenant prefix; không dùng client URL làm key; không trả byte nếu state chưa ready |
| person_media | clan_id, person_id, media_id, role avatar/gallery, caption, sort_order | PK(clan_id,person_id,media_id); composite FK; một avatar active mỗi person; visibility media vẫn kiểm tra |
| import_job | id, clan_id, actor_id, input_digest, schema_version, target_revision, status, summary_json, created_at, committed_at?, idempotency_key | Unique(clan_id,actor_id,idempotency_key); preview không thay genealogy; file tạm private/có TTL; không lưu raw PII trong summary |
| change_log | id, clan_id, actor_account_id nullable cho system, object_type, object_id, action, request_id, revision_before/after, changed_fields, occurred_at | Append-only với runtime role; audit chính sách retention riêng; không log value nhạy cảm; log truy cập an ninh riêng |
| request_dedup | clan_id, account_id, operation, key, body_digest, response_ref, expires_at | Unique theo scope; replay cùng digest không chạy lại mutation; digest khác trả conflict |

**Lưu ý model:** ERD hiển thị logical association, không thể hiện toàn bộ cặp composite FK trên đường nối. Person_private, person_date và visibility là ranh giới dữ liệu, không tự động bảo vệ chỉ nhờ phân bảng. `person_media` cho album người; tư liệu cấp Clan/evidence (nguồn scan/tài liệu) sẽ bổ sung khi scope rõ; hiện giữ provenance note admin-only và original_text. `change_log` có field names, không thay thế versioned backup hoặc event sourcing. Aggregate clan có thể có nhiều người trùng tên, nhiều root và người ngoài huyết hệ.

### 5.2 Index và integrity
- unique(clan_id,id) trên tất cả bảng được tham chiếu; `FOREIGN KEY (clan_id,parent_id) REFERENCES person(clan_id,id)`, tương tự child/branch/media/union. Không chỉ FK person_id.
- Index membership(account_id,state,clan_id); memberships(clan_id,role,state); person(clan_id,generation_no), (clan_id,branch_id), (clan_id,search_name_norm); parentage(clan_id,parent_id), (clan_id,child_id); union_partner(clan_id,person_id); event(clan_id,next_occurrence_date); change_log(clan_id,occurred_at); media(clan_id,state). Index search prefix trước, trigram sau khi benchmark.
- UNIQUE/NOT NULL/CHECK bảo vệ row integrity. Quy tắc tổng thể (union có 2 partner, không cycle, admin cuối cùng) cần transaction/service hoặc deferred constraint trigger có test đồng thời; không thể chỉ dùng CHECK truy vấn row khác.
- Parentage mutations lock graph revision row theo clan bằng transaction, kiểm tra đường đi từ child đến candidate parent trước insert rồi tăng graph_revision. Branch cycle và membership cuối admin cũng lock aggregate thích hợp. Import validate graph tổng trước commit trong cùng transaction; không dựa vào kiểm tra trên client hoặc preflight rời transaction.
- Archive thay hard-delete mặc định; graph projection xử lý archive có xác nhận; FK RESTRICT cho dữ liệu lịch sử, cascade chỉ association rõ ràng theo policy. Xóa dữ liệu vĩnh viễn cần workflow/retention và backup riêng đã duyệt.
- Không dùng UNIQUE(full_name), không auto merge theo tên. UUID ngẫu nhiên không phải kiểm soát quyền.

## 6. Domain model & nghiệp vụ genealogy
### 6.1 Types và aggregate
```text
ClanId, PersonId, AccountId, BranchId = branded UUID
TenantContext = { actorId, clanId, membershipRole }   // server verified
Person = { id, clanId, name, lifeStatus, gender?, generationNo?, branchId?, revision }
Parentage = { clanId, parentId, childId, kind, parentRole, verificationStatus }
FamilyUnion = { id, clanId, status, partners: [Partner, Partner], start?, end?, revision }
Partner = { personId, orderForPerson?, label? }
GenealogicalDate = { calendar, year?, month?, day?, leapMonth?, precision, originalText? }
EventSchedule = { calendar, recurrence: once | annual, year?, month, day,
                  leapMonth?, leapPolicy?, missingDayPolicy?, timezone }
GraphProjection = { visibleNodes[], visibleEdges[], graphRevision, truncation? }
```
Domain commands: CreateClan, CreatePerson, UpdatePerson, SetParentage, RemoveParentage, RecordUnion, UpdateUnionStatus, ArchivePerson, CreateEvent, UpdateEvent, SetVisibility, InviteViewer, RevokeMembership, PreviewImport, CommitImport. Các mutation gồm authz → normalize/validate → transaction → audit → invalidate tenant cache. DTO đọc tách command model (không mass assignment). Date precision gồm exact, month, year, approximate, unknown; lược bỏ component nếu chưa rõ. Calendar Việt Nam dùng date-only + timezone Asia/Ho_Chi_Minh cho recurrence; không UTC hóa ngày giỗ thành instant sai ngày. Cần chọn bộ chuyển đổi và fixtures đối chiếu lịch trước production.

### 6.2 Quy tắc bất biến và projection
1. Person, relationship, branch, linked membership phải cùng clan. Không nối cross-clan trong MVP; cùng người ở hai họ có hai hồ sơ độc lập, merge/cross-tree linking để sau.
2. Person có thể không có tài khoản, không gán membership chỉ vì tên/tuổi giống nhau. Account có thể là viewer ở họ A và admin ở họ B.
3. Ancestry traversal dùng visited set riêng theo chiều; lọc loại quan hệ (biological/adoptive/unknown) theo ngữ nghĩa; step-parent không mặc định là tổ tiên sinh học. Chặn cycle trên ancestry edges, và edge tự trỏ trên mọi loại; nhãn step hiển thị riêng, không suy ra chồng/vợ.
4. Cha/mẹ +1 đời là kiểm tra cảnh báo/default input, ngoại lệ cần note xác nhận; đời tuyệt đối không phải depth. Không ép phối ngẫu cùng đời. Không giới hạn hai đời phối ngẫu. Một người có thể có nhiều edge cha/mẹ khác loại; không âm thầm gán con chung cho current spouse.
5. Đồ thị là DAG ancestry + spouse/step edges, không đơn thuần tree. UI roots có thể nhiều node hoặc rời nhau; tránh bỏ cạnh vì visited render toàn cục. Projection chọn root/chi/đời và bounds; output edge có ID riêng, node có thể dùng alias view nếu cần, không đổi canonical ID.
6. Chính sách ngày giỗ canonical ở event (one active death_anniversary per person nếu rule được duyệt). Từ death date chỉ gợi ý; không tạo giỗ ngày 1/1 khi unknown. Trường hợp legacy giỗ và event xung đột cần admin review. Ngày nhuận và ngày thiếu phải có policy đã duyệt; chưa có policy thì hiển thị chưa xác định, không tự suy đoán next_occurrence.
7. Search chỉ từ trường viewer được phép; không để lộ qua counts, snippets, graph edges, filters, error, export, thumbnail, timeline. Nếu ẩn toàn bộ person (future), loại cả edge tiết lộ hoặc áp dụng placeholder đã duyệt.
8. Giao diện giữ tên/danh xưng Việt Nam; normalize NFD + bỏ dấu + đ/Đ → d cho index tìm kiếm, không đổi tên gốc.

## 7. Authentication, authorization và tenant isolation
### 7.1 Auth flow (đề xuất)
```mermaid
sequenceDiagram
    actor U as User
    participant W as SPA
    participant A as BFF
    participant I as Managed Auth
    participant D as PostgreSQL
    U->>W: Nhập email / chấp nhận lời mời
    W->>A: Yêu cầu OTP
    A->>I: Khởi tạo auth flow
    I-->>U: OTP
    U->>W: Nhập OTP
    W->>A: Verify OTP
    A->>I: Xác minh và nhận session
    I-->>A: Verified subject / tokens
    A->>D: Resolve account, load active memberships
    A-->>W: Session cookie + allowed clans
    W->>A: GET /api/v1/clans/:id/graph
    A->>A: Verify session + permission
    A->>D: Transaction-scoped actor/clan, RLS
    D-->>A: Scoped records
    A-->>W: Role-aware graph DTO
```
- Managed Auth (Supabase Auth đề xuất) quản lý thông tin đăng nhập/email verification. BFF ưu tiên email OTP cho người thân; thiết lập SMTP, rate limit, retry, anti-enumeration; cân nhắc OAuth hoặc MFA admin sau review. Không tự triển khai password hashing/token issuance.
- Server-side session opaque, cookie HttpOnly Secure SameSite=Lax, host-only; server lưu provider tokens bảo mật, rotate session khi login, TTL/refresh, logout/revoke session, xác minh identity/expiry bằng official SDK hoặc verified provider token. Không lưu refresh token hoặc dữ liệu gia phả thật ở localStorage. Session store managed/DB; không dùng in-memory-only nếu nhiều instance. CSRF token hoặc kiểm tra Origin + appropriate CSRF defense cho unsafe methods; HTTPS; CORS deny default.
- Authn chứng minh account; authz dựa membership **hiện tại** trên DB, không dựa claim role/clan do client gửi/hardcode. Membership lookup ngay mỗi request, cache quyền nếu có phải có revoke version và fail closed.
- Người dùng đăng nhập nhưng chưa có membership chỉ thấy onboarding nếu được phép. First admin được bootstrap qua transaction tạo Clan + membership của người tạo; policy beta self-service chưa duyệt, đề xuất invite-only enrollment từ operator.

### 7.2 Invitation sequence
1. Admin POST invite, server xác thực role active trong đúng clan; role mặc định viewer. Tạo random entropy token, lưu digest + expiry + verified-target email (không trả digest/email cho viewer). Gửi link one-time qua email. Đề xuất TTL 48 giờ, rate/limit và resend revoke token cũ.
2. Người nhận đăng nhập OTP và chứng minh email đã xác minh khớp target. Trang nhận lời mời không tải analytics/third-party assets; token không vào access logs/referrer, chỉ submit POST; xóa URL sau nhận.
3. Server transaction lock invite, kiểm tra pending và chưa hết hạn, target đúng, account active; upsert membership viewer có chủ đích (không hạ role admin hiện có), mark accepted; unique/replay safe. Không tự ghi đè membership revoked nếu chưa có lời mời mới hợp lệ.
4. Revoke: admin đổi membership state trong transaction + log, API lần kế tiếp từ chối; client clear tenant cache và điều hướng. File đã được người dùng tải/xem không thể thu hồi. Link public/guest mode không thuộc MVP, cần ADR riêng.

### 7.3 Permission matrix
| Action | Anonymous | Non-member | Viewer active | Admin active | Operator mặc định |
|---|---|---|---|---|---|
| Landing/auth | Yes | Yes | Yes | Yes | Yes |
| List own clans | No | Yes (empty if none) | Yes | Yes | Own memberships only |
| Create Clan | No | Theo onboarding | Theo onboarding | Theo onboarding | Provisioning only |
| Read clan/graph/people/events | No | No | Yes, projected | Yes | No |
| Read exact birth/death/private notes/residence | No | No | Only explicitly allowed fields | Yes within clan | No |
| Read approved media | No | No | Per visibility | Yes within clan | No |
| Write person/branch/relationships/events/media | No | No | No | Yes | No |
| Invite/revoke/export/import/settings | No | No | No | Yes; guard last admin | No |
| Platform telemetry | No | No | No | No (except own audit if enabled) | Non-PII ops |

MVP đề xuất viewer default chỉ tên hiển thị, đời, chi, quan hệ, tình trạng sống/mất với chính sách visibility của clan; năm sinh/ảnh/địa điểm/tiểu sử chỉ trường đã cho phép; raw dates, current residence, private notes và source provenance admin-only. Có thể ẩn trường ở server projection, không phải dùng CSS. Policy admin-only → members chỉ áp dụng cho trường được định nghĩa hỗ trợ chia sẻ; không blanket export tất cả. Chốt danh sách trường và hành vi in với chủ sản phẩm trước beta.

### 7.4 Enforce authorization tại DB và API
**Chọn phương án BFF + direct PostgreSQL restricted runtime role.** Trong lựa chọn Supabase, tắt Data API cho domain/private schema hoặc revoke tất cả quyền domain từ anon/authenticated; không mở bảng domain trực tiếp qua PostgREST. Dùng Auth SDK cho identity; DB runtime role `fgen_runtime` không table owner, không superuser/BYPASSRLS, không grant DDL/TRUNCATE; migration role tách riêng. Service-role key không đi qua browser và không dùng cho CRUD domain; nếu cần storage adapter đặc quyền thì module hẹp, auth check trước object access, quản lý secret riêng.

Transaction template (pseudocode, chưa phải SQL migration đã thử):
```sql
BEGIN;
SELECT set_config('fgen.actor_id', :verified_account_id, true);
SELECT set_config('fgen.clan_id', :resolved_clan_id, true);
-- SELECT membership scoped to actor/clan, active; authorization at service.
-- every query uses bound parameters and clan scope.
-- RLS SELECT: clan_id = context clan AND active membership for context actor
-- RLS INSERT/UPDATE/DELETE: same + admin (USING and WITH CHECK)
COMMIT;
```
- RLS default deny khi context thiếu/invalid; use SET LOCAL/set_config(...,true) trong cùng transaction trên cùng connection, không session-global; rollback/release mọi đường lỗi. Test pooled connection reuse hai tenant. Không nhận actor/clan context từ body/query ngoài clan đã resolve và kiểm tra.
- Membership policy tránh recursion: có helper membership check SQL function kiểm tra actor/clan của trusted transaction; nếu cần SECURITY DEFINER, helper hẹp, owner không login, search_path cố định, qualify schema, revoke EXECUTE public, không nhận arbitrary role/SQL, review quyền và test; không dùng wrapper bypass toàn bộ data. Membership table chỉ expose own membership hoặc admin tenant qua policy/command; bootstrap/create clan và accept invite là named privileged transaction có validation và test riêng, không tắt RLS toàn cục.
- Bật RLS cho tenant tables, FORCE RLS nơi phù hợp, policies tách read/write và WITH CHECK; query builder parameterized. Role runtime không được sở hữu bảng, không có quyền thay role, không có DDL. RLS dựa context do trusted server đặt: không bảo vệ khỏi server bị chiếm hoặc SQL injection có thể sửa context, nên code parameterized + least privilege và review bắt buộc.
- RLS row filter không phải field filter. `person_private`, raw dates, invitation metadata, import file và change_log có policy admin-only; DTO whitelist theo role/clan visibility cho public profile. Không cho login account trực tiếp query DB. Kiểm tra search/count, graph, export, media giống endpoint chi tiết.
- Operator background jobs chọn tenant chủ đích, dùng role hạn chế và log actor system. Không dùng admin blanket cross-tenant cho request bình thường; backup/restore bằng operator account riêng, access audited.

## 8. API Architecture v1
REST JSON, OpenAPI 3.x contract đề xuất, UTC RFC3339 cho timestamps; date-only YYYY-MM-DD khi là ngày dương chính xác; không ISO parse mơ hồ ngày âm/lịch sử. UUID canonical. Prefix `/api/v1`. Tenant id URL là scope yêu cầu chứ không chứng minh quyền. Pagination cursor stable (sort normalized_name,id), allowlist filters; giới hạn page/depth/nodes/payload, đề xuất thử page size 50 max 100 và graph max 1.000 nodes, tune bằng benchmark. Graph trả truncation/continuation nếu không đủ; không giả định full tree.

| Method/path (sau /api/v1) | Function | Role |
|---|---|---|
| POST /auth/otp, POST /auth/verify, POST /auth/logout | Session lifecycle | Public / session |
| GET /me, GET /clans | Account + own memberships | Auth |
| POST /clans | Create tenant (policy) | Onboarding approved |
| GET /clans/:id | Settings projected | Member |
| PATCH /clans/:id | Config/visibility | Admin |
| GET/POST /clans/:id/branches | List/create branches | Member/Admin |
| PATCH /clans/:id/branches/:branchId | Update branch | Admin |
| GET/POST /clans/:id/people | Search/list/create people | Member/Admin |
| GET/PATCH /clans/:id/people/:personId | Profile/update | Member/Admin |
| POST /clans/:id/people/:personId/archive | Soft archive, impact precheck | Admin |
| GET /clans/:id/graph?rootId=&generation=&depth= | Node-edge graph projection, bounds | Member |
| GET /clans/:id/people/:personId/lineage?direction= | Ancestor/descendant, typed edges | Member |
| POST /clans/:id/parentages | Add edge | Admin |
| PATCH/DELETE /clans/:id/parentages/:edgeId | Update/remove edge, log | Admin |
| POST /clans/:id/unions | Create union + 2 partners atomically | Admin |
| PATCH /clans/:id/unions/:unionId | Status, order/labels and history | Admin |
| GET/POST /clans/:id/events | List/upcoming/create | Member/Admin |
| PATCH /clans/:id/events/:eventId | Update/archive | Admin |
| POST /clans/:id/media | Upload small raster via BFF | Admin |
| GET /clans/:id/media/:mediaId/content | Authenticated stream, no-store | Member allowed |
| POST /clans/:id/people/:personId/media | Attach ready media | Admin |
| GET/POST /clans/:id/invitations | List/create invite | Admin |
| POST /invitations/accept | Accept one-time token, email match | Auth |
| POST /clans/:id/invitations/:inviteId/revoke | Revoke pending invite | Admin |
| GET /clans/:id/memberships | List accounts permitted to admin | Admin |
| POST /clans/:id/memberships/:accountId/revoke | Revoke viewer, last-admin guard | Admin |
| POST /clans/:id/imports/preview | Validate/parse dry run | Admin |
| POST /clans/:id/imports/:jobId/commit | Confirm preview, version check | Admin |
| GET /clans/:id/exports | Request or stream scoped backup | Admin |
| GET /clans/:id/audit | Minimal audit metadata | Admin (optional MVP) |

Read endpoints verify member + visibility. Mutations specify IDs/revision server-side; use If-Match revision (412 on stale) or explicit expectedRevision with consistent error. For graph mutations require expectedGraphRevision; if state changed since preview return conflict; no silent last-write-wins. Idempotency-Key for invite, import commit, create operations with persisted digest and expiry. Response error shape:
```json
{"error":{"code":"RELATION_CYCLE","message":"Quan hệ này tạo vòng lặp phả hệ.","requestId":"req_...","fieldErrors":[{"path":"parentId","code":"cycle"}]}}
```
401 not authenticated; 403 insufficient role for known tenant; 404 for inaccessible tenant/resource to avoid ID enumeration; 400 malformed; 422 domain violation; 409 conflict/idempotency misuse; 412 revision mismatch; 429 rate limit. No stack traces, raw SQL errors or sensitive data. Exact status contract reviewed in OpenAPI tests.

Example graph response (illustrative synthetic IDs shortened for readability; real IDs UUID):
```json
{
  "clanId":"clan-a","graphRevision":12,
  "nodes":[{"id":"person-1","displayName":"Nguyễn Văn A","generation":18,"lifeStatus":"deceased"},
           {"id":"person-2","displayName":"Nguyễn Thị B","generation":19}],
  "edges":[{"id":"edge-1","source":"person-1","target":"person-2","type":"parentage","kind":"biological"}],
  "truncated":false
}
```
Viewer không nhận private fields. Union có type/id riêng và partner metadata có scope. Domain graph data không phải toạ độ render; layout client dùng nodes/edges. HTTP adapter có query cancellation và cache key gồm clan + account/role visibility version; đổi tenant/log out/revoke thì clear cached domain data. No shared CDN cache; private API responses Cache-Control: private, no-store.

## 9. Media, privacy, backup, operational security
- BFF upload xác thực admin, kiểm tra MIME bằng bytes và decode raster, giới hạn byte/pixel/count (đề xuất 10 MB/file, 20 megapixel, điều chỉnh test), bỏ EXIF/location, generate safe filename/object key `clans/<uuid>/media/<uuid>`. Không bật SVG/HTML, không fetch arbitrary URL từ server, không load remote ảnh trực tiếp ở viewer.
- Private bucket; metadata state pending→ready khi lưu thành công; if failure/quota dọn orphan bằng job có tenant scope. Media content end-point check membership + visibility mỗi lượt; stream authenticated; no-store + nosniff, safe MIME. Nếu dùng signed URLs sau, giới hạn TTL ngắn và ghi rõ không revoke tức thì. Không cho viewer liệt kê bucket.
- Security baseline: CSP hạn chế script/object/connect, XSS output escaping, CSRF, secure headers, rate limit auth/invite/import, input length and schema, secrets manager, restricted errors, dependency scan/lockfile và security CI. Không tin nội dung import HTML/URL; thay đổi visibility invalidates data views.
- Data export chỉ admin, explicit confirmation và nhắc chứa dữ liệu nhạy cảm, include schema version, checksum; download authorized no-store hoặc temp encrypted/TTL. Backup DB và object media riêng, vì DB dump không chứa object bytes; restore rehearsal trong staging với dữ liệu synthetic. Encryption in transit/at rest theo service config; backup access role riêng, retention đề xuất xác nhận.
- Observability: request ID, status, latency, tenant pseudonymous/internal id, audit mutation metadata; không raw request bodies, invitation token, session, email, tên người, URL riêng. Metrics auth fail, error rate, query latency, graph size, import time/denied cross-tenant, quota/storage. Alert khi backup lỗi, spike auth/5xx. Không trả tenant IDs trong public endpoint.
- Beta dự kiến availability không cam kết; RPO 24h/RTO 4h là mục tiêu đề xuất cần điều chỉnh theo plan/cost và restore drill, không phải đảm bảo nhà cung cấp. Downtime migration thông báo trước, rollback kế hoạch.

## 10. Technology stack evaluation & ADR
Đánh giá định tính theo FGEN: relational integrity, tenant authorization, auth/media tích hợp, chi phí vận hành, độ dễ migration. Không ghi giá cụ thể, SLA hoặc region chưa xác minh. Cần chọn version được hỗ trợ ở thời điểm triển khai, pin lockfile.

| Lựa chọn | Ưu điểm cho FGEN | Tradeoff | Đánh giá |
|---|---|---|---|
| Supabase managed Postgres + Auth + Storage, Node BFF | SQL FK/transaction/recursive CTE, RLS; auth và private media quản lý cùng platform; giảm vận hành; portable core SQL | Cần thiết kế RLS đúng, tránh service-role bypass; BFF session/context độc lập; backup objects riêng; vendor cost/region/quotas | **Ưu tiên POC** |
| Firebase Auth + Cloud Firestore + Storage/Functions | Managed identity, security rules và mobile-centric integration | Document model phải denormalize graph, enforce composite reference/ancestor checks ở application transaction; read/write cost theo workload, query/constraints cần thiết kế riêng | Phù hợp nếu ưu tiên Firebase ecosystem; không ưu tiên genealogy relational |
| Node + managed PostgreSQL riêng + identity provider + S3-compatible storage | Toàn quyền API/data modeling, portability, độc lập nhà cung cấp tích hợp | Nhiều dịch vụ/credentials/config và công sức tích hợp, monitoring/restore riêng | Phương án dự phòng nếu Supabase không phù hợp |
| Neo4j/other graph DB | Natural graph traversal | Thêm dịch vụ và vận hành, auth/media/tenant model chưa tự giải quyết; chưa có benchmark đòi hỏi graph DB | Không chọn MVP; xem lại khi SQL không đạt mục tiêu |

### ADR register (tất cả Proposed trừ các product decisions xác nhận)
| ADR | Đề xuất | Lý do | Điều kiện xem lại |
|---|---|---|---|
| ADR-001 | Modular monolith, giữ React/Vite | Giảm thay đổi code và vận hành | Domain scale/teams đòi tách dịch vụ |
| ADR-002 | Shared schema + clan_id, composite FKs, RLS | Tenant scope và integrity | Compliance/quy mô cần silo; migration plan |
| ADR-003 | Managed PostgreSQL/Auth/Storage, ưu tiên Supabase đánh giá | Quan hệ, identity, media | Region, budget, DB runtime role & connection pool POC, backup restore không đạt |
| ADR-004 | BFF REST, same-origin session, no direct client DB | Field projection + command auth + transaction; giữ backend boundary | Cần API mobile/public versioning hoặc evidence BFF bottleneck |
| ADR-005 | Canonical Parentage, Union + partners, dates precision | Multi-spouse, mixed parentage; bảo toàn lịch sử | Quy tắc nghiệp vụ sau review yêu cầu mở rộng |
| ADR-006 | Private viewer invite, admin/viewer, member-based revoke | Hợp mục tiêu tra cứu | Người thân không email cần guest/passcode mode có ADR |
| ADR-007 | Migration expand/contract, preserve legacy | Tránh reset và mất dữ liệu | Dữ liệu giả cho phép reset local demo nhưng không áp dụng production |
| ADR-008 | Object proxy secure default; signed short URL optional | Revoke tại request boundary | Media volume/latency yêu cầu tối ưu sau đo |
| ADR-009 | Calendar policy explicit, calendar lib selected after fixtures | Không suy đoán ngày giỗ | Chủ sản phẩm chốt chính sách lịch |

### POC acceptance stack selection
- Chọn managed plan/region/hosting; dự báo 2, 10, 100 clan, số account hoạt động, 500–1.000 person/clan, ảnh/egress, backup; tính chi phí theo bảng giá tại thời điểm mua. Đây là workload giả định, không dự báo người dùng. Chưa đặt ngân sách.
- Tạo 2 tenant synthetic, 3 account (admin A, viewer A, admin B; thêm account dual role), test FK cross-tenant, API/RLS denied cross-tenant, restricted fields, same-pool context reset, role revoke, storage path/bytes.
- Auth OTP delivery test, passwordless UX người lớn tuổi, logout/refresh/CSRF, backup DB + media restore, schema migration rollback. POC thất bại thì không chọn stack. Không tạo POC trong audit thiết kế này.

Nguồn kỹ thuật chính thức kiểm tra ngày 26/12/2026:
- Supabase database: https://supabase.com/docs/guides/database/overview
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase secure data/keys: https://supabase.com/docs/guides/database/secure-data
- Supabase private storage: https://supabase.com/docs/guides/storage/buckets/fundamentals
- Storage serving/revocation constraints: https://supabase.com/docs/guides/storage/serving/downloads
- PostgreSQL row security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Firebase security rules: https://firebase.google.com/docs/rules/
Nhận định về chi phí vận hành và sự phù hợp là đánh giá thiết kế, không phải tuyên bố giá/benchmark.

## 11. Migration từ codebase hiện tại (strangler / expand-contract)
Không triển khai big-bang rewrite hay dual-write vô kiểm soát. LocalStorage không còn source of truth ở production; giữ demo adapter có nhãn rõ, không tự sync dữ liệu trình duyệt lên cloud. Mỗi phase có test + rollback và release gate.

### 11.1 Field mapping
| Legacy | Canonical target | Mapping & conflict |
|---|---|---|
| ClanConfig singleton | clan | Tạo tenant do admin chọn, map clanName/patriarch/origin/hall/history; không suy slug/owner từ tên, không overwrite tenant có dữ liệu |
| FamilyMember.id | person.id + import mapping | UUID mới hoặc preserved nếu UUID hợp lệ, stable mapping legacy id → UUID theo job; giữ legacy reference trong import mapping private; idempotent |
| first/middle/last/fullName | person names | Preserve text/trim; display_name giữ original hợp lệ, không đổi họ |
| generation | generation_no | Giữ số 18–24; unknown không tự 1. Validate integer; warn mismatch |
| branch string | branch | Map exact normalized content trong cùng tenant; distinct 9 label seed chưa chắc 9 branch thật; admin review, no auto merge homonyms |
| gender,isDeceased | gender,life_status | Nam/Nữ map; boolean false giữ legacy living với provenance giả định, không suy ra với missing; unknown nếu thiếu flag |
| templeName,realName,biography,burialPlace,currentResidence | person + person_private | Preserve; mặc định private biography/địa chỉ/mộ phần đến khi visibility duyệt; không tự publish |
| birthDate/birthDateLunar, deathDate/deathDateLunar | person_date | Parse khi chắc pattern; keep original_text; dữ liệu text mơ hồ → unknown/approx review; không ép Date.parse, không tự convert âm |
| fatherId,motherId,childType,relationNote | parentage edges | Composite ref; gắn role của nguồn; absent childType legacy default biological kèm provenance; adopted/step nếu không rõ cạnh nào thì review, không tự áp cả hai; không tự infer spouse |
| spouseId,spouses[] (reverse) | family_union + union_partner | Dedup unordered pair per legacy episode; preserve per-side label/order; explicit status conflict → review; không chọn current tùy tiện |
| deathAnniversaryLunar,events[] | event schedule | Dedup matching person/giỗ; conflicts/unknown day, leap flag review; 1/1 legacy không khẳng định placeholder nếu thiếu evidence; no false dates |
| avatar/photos (data URL/URL) | media + person_media | Decode and re-encode valid images with size limits; remote URLs record private legacy reference for manual import, no SSRF; no public object |
| giapha_darkmode/sidebar | client preferences | Non-sensitive UI preference local; không migrate domain state cùng phần này |
| DATA_VERSION | schema_version + migrations | Không reset seed thay dữ liệu user. Legacy import reads keys defensively and keeps recovery copy |

### 11.2 Migration workflow
```mermaid
flowchart LR
  L[Legacy export / local snapshot] --> P[Parse schema and limits]
  P --> N[Normalize and deterministic ID map]
  N --> V[Validate refs and graph]
  V --> X[Dry-run report]
  X -->|Admin resolves and confirms| T[Transaction with graph revision lock]
  T --> A[Verify counts, edges, checksum]
  A --> C[Switch HTTP adapter per tenant]
  V -->|Error| R[Reject; original intact]
  T -->|Failure| R
```
1. Foundation: confirm baseline current HEAD, backup snapshot read-only, clean install, typecheck/build smoke, existing UI tests, lockfile; no real data in fixtures.
2. Local safety: schema parser, local repository with versioned atomic snapshot/IndexedDB strategy and safe traversal; replace legacy reset with recovery; add tests malformed/empty/cyclic/duplicate/spouse. Maintain original backup until migration accepted.
3. Canonical local adapter & compatibility views: introduce new domain types, normalize fixtures, preserve UI via mapper. Snapshot counts, 38 legacy people / IDs / edge pairs / generation / no events; test two synthetic clans. Mapping contract and conflict report reviewed.
4. DB/auth POC: migrations in dev/staging, app runtime roles, RLS/API/invitation flow; schema version, tenant_id FKs, isolation tests, private media. No production secrets in AI Studio frontend. Develop import/export preview schema.
5. Cloud import dry-run: admin chooses explicit destination **new empty tenant by default**, parser rejects unknown version/bad refs/cycle/oversize. Preview counts, mapping, issues and media plan. User resolves ambiguous parentage/dates/union statuses. Original JSON retained privately with TTL and checksum.
6. Commit: POST job with idempotency key + target revision, lock clan, revalidate; transaction insert/update authoritative DB, audit, graph revision increment, all DB rows atomic. Stage media before transaction (private pending); promote ready after object validation, cleanup orphan on rollback; report failures, do not represent cross-DB/object upload as atomic. For media partial failure keep old backup and retry before cutover.
7. Verify: compare normalized mapping count 38 for seed, generation distribution 2/1/5/5/11/11/3, no orphan refs, reciprocal legacy spouse pairs canonical once, exact parent edges and per-side labels where known, source text preservation, distinct clan isolation; visual regression on vertical/horizontal tree, select/zoom, profile navigation, import rollback.
8. Cutover: feature gate per tenant; before first real beta, server authority, disable local writes; keep local snapshot export for recovery only, not synchronized backup. Clear legacy domain data from browser only after validated import and explicit user consent; record cutover version.
9. Rollback: pre-cutover revert feature flag to previous local/demo adapter with intact snapshot. After server writes real data, rollback UI/API deployment while preserving DB contract and migrations (expand/contract, no destructive down); if restore needed freeze writes, export/reconcile changes and restore per approved recovery process. Never switch back blindly to stale localStorage or drop migrated tables. Contract/remove obsolete code after observation and backup verification.

## 12. Quality gates & non-functional targets
Targets đề xuất để benchmark, không phải SLA. Bắt đầu fixture 38/100/500/1.000 person/tenant, thêm 2+ tenant với cross-role; đo desktop và mobile phổ thông, cold/warm network. Suggested graph API p95 < 700ms cho 500 node (không bao gồm render/ảnh), search p95 < 500ms cho cùng workload, first meaningful tree visible < 2s trên thiết bị/mạng test được mô tả; nếu không đạt, profile trước tối ưu query/index/layout; cần baseline thực tế. Không promise 1.000 nodes render cùng lúc.

| Gate | Test bắt buộc |
|---|---|
| Build | Reproducible clean install, tsc, lint, unit, build CI; lockfile, secrets scan |
| Data | Duplicate/invalid/missing refs, cycles, cross-tenant FK, mixed parentage, union partner count, disconnected roots, race concurrent A→B/B→A |
| Migration | Bad JSON, old version, dry-run not writes, ID stable, idempotency retry, stale revision, quota/fail rollback, restore round-trip, media orphan |
| Auth | OTP expiry, verify email, invite mismatch/replay/revoke, session expiry/logout, CSRF, brute-force throttling, last admin guard |
| Isolation | Authenticated viewer A read/write B via URL/body/ID, nested edges, search/count, graph, export/import, signed/proxied media; direct Data API denied; pool reuse A→B; viewer write A denied |
| Privacy | Exact date/address/private notes excluded from tree, search, aggregate and response; visibility update and revoke clear client; no cache/log PII |
| Calendar | Unknown/approx, Tết boundary, leap month, day 30 missing, recurrence crossing year; no false default giỗ |
| UX | Admin create/edit and invite; viewer no mutation action/helpful denied state; mobile 320/375/768, keyboard access, zoom/pan, print scope, switch tenant |
| Ops | Recovery drill DB + object restore, backup access, alert/error tracing, staging/prod separation, safe deploy/rollback |

### Release sequence with backlog dependencies
| Work package | Depends on | Deliverable & completion |
|---|---|---|
| FGEN-002 (P0) | none | README/lockfile/CI smoke, verify baseline |
| FGEN-003/004/005 (P0) | 002 | Validators, safe migration/recovery, graph traversal |
| FGEN-006/007 (P0/P1) | 002 | De-hardcode; review ADR-002/005 and tenant schema with 2 synthetic clans |
| FGEN-008 (P1) | 003/007 | Local + HTTP repository contracts, DTO, canonical projection |
| FGEN-009 (P1) | 007 | Stack POC and approval for hosting/region/cost |
| FGEN-010 (P0 before beta) | 007/009 | DB migrations, runtime roles/tenant RLS/composite FK; isolation tests |
| FGEN-011 (P0 before beta) | 010 | Auth, sessions, membership/Admin/Viewer, invitation and revoke |
| FGEN-012 (P0 before beta) | 008/011 | REST people/graph/branches/union/parentage and admin/viewer UI |
| FGEN-013 (P0 before beta) | 010/012 | Media private, import preview/commit/export/recovery |
| FGEN-014 (P1) | 012 | Family Portal mobile, search normalized, field visibility and access test |
| FGEN-015 (P1) | 012 | Calendar canonical & fixtures, event edit/upcoming, printing |
| FGEN-016 (release gate) | 011–015 | Security tests, restore drill, benchmark, beta onboarding documentation |

## 13. Decisions còn mở & recommendation
1. Duyệt architecture ADR-001/002/004/005 trước viết migration. Chốt lựa chọn cụ thể stack sau FGEN-009 POC; chưa đăng ký dịch vụ hoặc đặt budget.
2. Owner chọn phương thức auth: email OTP đề xuất, có cần người thân không email? Mời riêng tư là mặc định, guest/passcode/public link không MVP nếu chưa duyệt.
3. Duyệt policy viewer fields, ảnh, in, ngày sinh/địa chỉ và archive; consent/retention policy cho dữ liệu người thật cần đánh giá riêng trước beta.
4. Chốt onboarding: closed beta provisioned clan hay self-service; quy trình recovery/chuyển quyền admin.
5. Chốt lịch âm: hệ quy chiếu lịch Việt Nam, tháng nhuận, ngày thiếu 30, source fixtures, recurrence; nhánh/dòng chính và semantics adoption/step.
6. Chốt ngân sách, region, SLA/RPO/RTO, user volume, kế hoạch deploy; con số trong tài liệu đều là đề xuất.
7. Next action đề xuất: review ADR và chọn stack POC, sau đó FGEN-002/003/004/005/007; không sửa source trước khi chủ sản phẩm yêu cầu.

**Kết luận:** FGEN cần chuyển từ client-only prototype sang SaaS qua domain boundaries và tenant scope ngay từ đầu, không rewrite UI. PostgreSQL + Node BFF + managed auth/storage là kiến trúc ưu tiên đánh giá; Supabase là ứng viên khuyến nghị chứ chưa chốt. Database schema, API, session/RLS policies, migration và test matrix ở mức design specification; chưa chạy migration, POC, benchmark hoặc kiểm thử bảo mật live.
