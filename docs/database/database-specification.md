# FGEN — Database Design Specification v1.0
**Physical database design · PostgreSQL / Supabase**  
26/12/2026 · Project fgen · Status: Proposed physical schema, chưa triển khai  
Decision baseline: System Architecture v1.0 + ADR Register v1.1 (Supabase, email OTP, self-service đã duyệt). Repository baseline f069f43; không audit lại HEAD, không tạo SQL migration thực tế, không sửa code.

## 1. Scope và assumptions
MVP là SaaS nhiều không gian gia phả riêng tư: account tạo Clan tự phục vụ, admin sở hữu ban đầu, viewer tra cứu qua lời mời. Dữ liệu mẫu giả 38 người, đời 18–24. Thiết kế database phục vụ quản lý hồ sơ, phả hệ, chi, hôn nhân, tộc sự, ảnh, backup/import và quyền truy cập. Không có billing, public directory, cross-clan graph hoặc cộng tác đa editor trong MVP. Một admin có thể mời viewer; DB cho phép nhiều admin để hỗ trợ ownership transfer sau khi policy duyệt. Admin không được tự xóa clan, chuyển quyền hoặc thăng role qua API chưa được duyệt.

**Design targets:** PostgreSQL relational, shared-schema multi-tenancy, UUID identifiers, transactional graph invariants, strict tenant isolation, managed Auth/Storage, server-side BFF. Mức field visibility, lịch âm, quota, retention và performance targets chưa được chủ sản phẩm chốt; nêu rõ defaults đề xuất. Không phải SQL đã chạy.

## 2. Physical deployment và namespace
| Schema/service | Responsibility | Access |
|---|---|---|
| auth (Supabase-managed) | Identity record, email verification, OTP lifecycle | Auth provider; app không sửa cấu trúc/password |
| fgen | Domain tables, account, memberships | Direct server connection via fgen_runtime restricted role |
| fgen_internal | Server session, invitation secret digest, command/idempotency metadata, helpers | BFF/limited named functions; no browser |
| storage (Supabase-managed) | Private bucket fgen-media, temporary imports/backups tách bucket | Managed storage API through BFF; no public URLs |
| migration tooling | Versioned SQL, role/grant and policy management | Dedicated migrator, CI approvals; not runtime |

Auth subject UUID từ provider là unique stable key cho account; không FK trực tiếp vào auth.users để giữ lifecycle app độc lập và tránh cascade xóa gia phả. Đối chiếu account active + verified subject ở BFF; disable account có quy trình revoke session và membership. Provider email thay đổi được, không dùng email làm PK. Runtime không truy cập auth.users trực tiếp. Domain schema không expose Data API; revoke anon/authenticated/PUBLIC grants, default privileges, disable Data API nếu không dùng. Auth và Storage vẫn dùng SDK/API chuyên biệt. Postgres direct connection nếu host/network hỗ trợ; session pooler hoặc transaction pooler cần POC cùng custom runtime login, transaction context và driver settings. Không dùng postgres owner/service-role cho domain queries.

## 3. Physical ERD
```mermaid
erDiagram
  ACCOUNT ||--o{ SESSION : authenticates
  ACCOUNT ||--o{ MEMBERSHIP : has
  CLAN ||--o{ MEMBERSHIP : grants
  CLAN ||--o{ INVITATION : issues
  CLAN ||--o{ BRANCH : contains
  BRANCH o|--o{ BRANCH : parent_of
  CLAN ||--o{ PERSON : records
  BRANCH o|--o{ PERSON : groups
  PERSON o|--o{ MEMBERSHIP : linked_profile
  PERSON ||--o| PERSON_PRIVATE : protects
  PERSON ||--o{ PERSON_DATE : dates
  PERSON ||--o{ PARENTAGE : parent
  PERSON ||--o{ PARENTAGE : child
  CLAN ||--o{ FAMILY_UNION : contains
  FAMILY_UNION ||--|{ UNION_PARTNER : two_partners
  PERSON ||--o{ UNION_PARTNER : participates
  CLAN ||--o{ EVENT : schedules
  PERSON o|--o{ EVENT : commemorates
  CLAN ||--o{ MEDIA : owns
  PERSON ||--o{ PERSON_MEDIA : attaches
  MEDIA ||--o{ PERSON_MEDIA : links
  CLAN ||--o{ IMPORT_JOB : imports
  IMPORT_JOB ||--o{ IMPORT_ID_MAP : maps
  CLAN ||--o{ CHANGE_LOG : records
  ACCOUNT ||--o{ CLAN_CREATE_DEDUP : creates
  CLAN ||--o{ REQUEST_DEDUP : scopes
```
ERD logical relationships; tenant-owned FK pair (clan_id,id) phải có trong DDL, không chỉ person_id. Account/session và pre-tenant idempotency là global exceptions.

## 4. Conventions và data dictionary
### 4.1 Notation
- U=uuid, T=text, TS=timestamptz, D=date, I=integer, BI=bigint, J=jsonb, B=boolean, S=smallint, BY=bytea. '?' nullable; các trường còn lại NOT NULL, defaults ghi rõ.
- E(x...) là text CHECK whitelist hoặc enum được version hóa. Ưu tiên text CHECK để dễ migration khi chưa chốt terminology; không dùng unchecked free text thay cho domain enum.
- Tenant entity chuẩn: id U PK DEFAULT gen_random_uuid(); clan_id U FK clan(id) RESTRICT; UNIQUE(clan_id,id); created_at TS default now(); updated_at TS default now(); revision BI default 1 CHECK >0 cho mutable entities. Các junction có PK riêng. created/updated timestamps không phải ngày sinh/mất. Không nhận revision, clan_id, created_by trực tiếp từ form.
- All domain FKs RESTRICT ON DELETE/UPDATE mặc định; FK nullable MATCH SIMPLE với clan_id bắt buộc và target id nullable; không dùng MATCH FULL cho trường branch/person optional. Junction delete có thể cascade chỉ qua command đã duyệt. Claim raw input/private notes không ghi vào logs.
- IDs UUID, slug ASCII lowercase (3–63 ký tự, chữ/số/dấu gạch ngang, không đầu/cuối gạch), name 1–200 chars, free text tối đa đề xuất 10.000 chars, email normalized trim + lower theo provider policy (không xóa dấu chấm/plus). Limits điều chỉnh sau POC. Default JSON {} type object và schema validated, unknown key reject. Timezone app Asia/Ho_Chi_Minh.

### 4.2 Global identity và onboarding tables
| Table | Column/type | Keys/checks |
|---|---|---|
| fgen.account | id U PK default uuid; auth_subject U; display_name T?; status E(active,disabled) default active; created_at TS; updated_at TS | UNIQUE(auth_subject); account email lấy từ verified provider khi cần; không list email/subject trong family directory |
| fgen_internal.session | id U PK; session_digest BY; account_id U; provider_token_ciphertext BY; key_version T; expires_at TS; absolute_expires_at TS; revoked_at TS?; created_at TS; last_seen_at TS | UNIQUE(session_digest); FK account; no raw session ID; token encrypted outside DB key store; expiry <= absolute; rotation, cleanup; session access only narrowly scoped BFF auth role |
| fgen.clan | id U PK; slug T; name T; patriarch_name T?; ancestor_origin T?; hall_title T?; history_summary T?; settings J default {}; status E(active,archived) default active; graph_revision BI default 1; data_revision BI default 1; revision BI default 1; created_by U; created_at TS; updated_at TS | UNIQUE(slug); FK created_by account; revisions >0; graph_revision chỉ graph changes; data_revision tăng mọi genealogy mutation ảnh hưởng import preview, kể cả date/media/event; no tenant_id on root |
| fgen_internal.clan_create_dedup | account_id U; idempotency_key T; request_digest BY; clan_id U; created_at TS; expires_at TS | PK(account_id,idempotency_key); FK account/clan; atomic với Clan + admin; digest khác 409; expired keys cleanup policy |

**Data ownership:** created_by chỉ provenance, không phải authorization. Active Membership role là nguồn quyền. Một account tự tạo nhiều clan theo quota đề xuất. Khi archive account không xóa Person; role support/operator không có blanket SELECT.

### 4.3 Membership, invitation và branches
| Table | Fields (ngoài standard fields nếu ghi std) | Constraints |
|---|---|---|
| fgen.membership | clan_id U; account_id U; role E(admin,viewer); state E(active,revoked) default active; linked_person_id U?; invited_by U?; joined_at TS default now(); revoked_at TS?; revision BI default 1 | PK(clan_id,account_id); FK clan/account, composite linked person; state active ↔ revoked_at null; invite actor FK account; no self link by name; role fixed by command; cannot revoke last active admin |
| fgen_internal.invitation | std; target_email_normalized T; token_digest BY; role E(viewer) default viewer; state E(pending,accepted,revoked) default pending; issued_by U; expires_at TS; accepted_by U?; accepted_at TS?; revoked_at TS? | UNIQUE(token_digest); issuer/acceptor FK account; time validity; acceptance state requires both accepted fields; state pending expiry computed on read; partial unique pending target per clan (resend revokes old first); secret digest and email not returned to viewer |
| fgen.branch | std; name T; description T?; parent_branch_id U?; state E(active,archived) default active | Composite FK parent; self check; hierarchy cycle check in locked transaction; branch name duplicates across parents allowed; normalize for sibling uniqueness only if confirmed (default ID-based identity, no auto merge) |

### 4.4 Person and genealogy domain
| Table | Fields | Constraints |
|---|---|---|
| fgen.person | std; branch_id U?; last_name T?; middle_name T?; first_name T?; display_name T; search_name_norm T; gender E(male,female,unknown) default unknown; life_status E(living,deceased,unknown) default unknown; generation_no I?; temple_name T?; real_name T?; biography_public T?; archived_at TS? | Composite FK branch; generation positive; display_name not blank; search_name_norm derived server from allowed search fields, never from private fields; no unique name |
| fgen.person_private | clan_id U; person_id U; current_residence T?; burial_place T?; biography_private T?; notes T?; created_at TS; updated_at TS; revision BI default 1 | PK(clan_id,person_id); composite FK person; default admin-only, no graph DTO |
| fgen.person_date | std; person_id U; kind E(birth,death); calendar E(solar,lunar); year I?; month S?; day S?; leap_month B?; precision E(exact,month,year,approximate,unknown); original_text T?; normalized_solar_date D?; visibility E(admin,members) default admin | Unique(clan_id,person_id,kind,calendar); composite FK; year >0 if known; month 1–12; lunar day 1–30, solar 1–31; solar leap null; exact requires complete components (lunar requires leap known); month precision year/month known and day null; year precision month/day null; unknown may retain original text only; calendar validity app validator |
| fgen.parentage | std; parent_id U; child_id U; kind E(biological,adoptive,step,unknown); parent_role E(father,mother,other,unknown) default unknown; verification_status E(unverified,verified,disputed) default unverified; source_note_private T? | Composite FK parent and child; parent≠child; unique(clan_id,parent_id,child_id,kind); cannot create ancestry cycle; disputed/step semantics distinct; no forced biological assumption beyond legacy provenance |
| fgen.family_union | std; status E(current,divorced,widowed,unknown); start_date J?; end_date J?; source_note_private T? | Validated historical date object; episode may repeat same pair, no duplicate legacy episode auto-created; if precise both dates comparable enforce end>=start |
| fgen.union_partner | clan_id U; union_id U; person_id U; position S; order_for_person I?; label T? | PK(clan_id,union_id,person_id); unique(clan_id,union_id,position); composite FK union and person; position 1 or 2; order positive if set; exactly two partners at transaction commit (deferred trigger + service check) |

Union = một episode, không phải nối trực tiếp spouseId hai chiều. Parentage = cạnh độc lập, không suy ra từ Union. Phân biệt quan hệ sinh học, nuôi dưỡng và relationship step; traversal ancestor bao gồm biological/adoptive/unknown theo policy, step không đi mặc định. Parentage cycle check dùng graph lock; check chỉ FK không đủ. Ngày sinh/mất thiếu không phát sinh ngày giỗ giả. Death date trước birth date nếu exact comparable thì reject/confirm theo policy; không so sánh raw strings. Không ép order_by_birth nếu ngày unknown.

### 4.5 Tộc sự và media
| Table | Fields | Constraints |
|---|---|---|
| fgen.event | std; person_id U?; kind E(death_anniversary,clan_meeting,renovation,other); title T; description T?; location T?; schedule J; next_occurrence_date D?; visibility E(admin,members) default admin; archived_at TS? | Composite FK person; schedule schema; index next_date; partial unique active death_anniversary theo person khi rule duyệt; linked anniversary person required cho canonical record, sự kiện giỗ chưa rõ người cần review |
| fgen.media | std; object_key T; media_type E(image/jpeg,image/png,image/webp); byte_size BI; checksum BY; width I?; height I?; state E(pending,ready,quarantined,deleted) default pending; visibility E(admin,members) default admin; uploaded_by U | UNIQUE(object_key); prefix server-generated tenant UUID; checksum SHA-256 length 32; byte_size>0; width/height>0 nếu có; account FK; ready chỉ sau validate upload; không serve public bucket |
| fgen.person_media | clan_id U; person_id U; media_id U; role E(avatar,gallery); caption T?; sort_order I default 0; created_at TS; updated_at TS | PK(clan_id,person_id,media_id); composite FK both; sort_order>=0; partial unique avatar per person; không mặc định share ảnh vì avatar |

Event schedule JSON shape (draft; validation tại server + minimal db CHECK object):
```json
{"calendar":"lunar","recurrence":"annual","month":7,"day":12,"leapMonth":false,"leapPolicy":"unresolved","missingDayPolicy":"unresolved","timezone":"Asia/Ho_Chi_Minh"}
```
once cần year/full date; annual không phụ thuộc năm; unknown/unresolved → next_occurrence_date null, UI hiển thị “chưa xác định”. Lunar conversion, policy missing day và leap rule là ADR-009 còn mở. Timezone là date-only recurrence; không lưu UTC instant để thay local calendar day. next_occurrence_date derived cache, recompute khi schedule/policy đổi và vòng năm; không dùng làm source of truth.
Media metadata RLS + BFF object authorization; object bytes không nằm trong DB/DB backup. Nếu metadata row ready nhưng object missing, trả error an toàn và alert; không gắn link remote tùy ý.

### 4.6 Import, audit, idempotency
| Table | Fields | Constraints |
|---|---|---|
| fgen_internal.import_job | std; actor_account_id U; schema_version T; input_digest BY; storage_key T?; status E(preview_valid,preview_invalid,committing,committed,failed,expired); target_data_revision BI; summary J default {}; expires_at TS; committed_at TS?; idempotency_key T | FK actor; unique(clan_id,actor_account_id,idempotency_key); summary counts/issues không raw PII; input_digest SHA-256; private upload TTL; commit stale target denied |
| fgen_internal.import_id_map | clan_id U; import_job_id U; entity_type E(person,branch,union,parentage,event,media); legacy_id T; target_id U; created_at TS | PK(clan_id,import_job_id,entity_type,legacy_id); composite job FK; unique job/entity/target (one-to-one within job); polymorphic target resolved by job validator, không giả gọi FK tới nhiều table; preserve audit mapping |
| fgen.change_log | id U PK; clan_id U; actor_account_id U?; object_type T; object_id U; action T; request_id T; revision_before BI?; revision_after BI?; changed_fields J default []; occurred_at TS default now() | FK clan/account; actor null only approved system job; append-only; object_type/action allowlist; no raw old/new private data; index tenant/time; runtime cannot update/delete |
| fgen_internal.request_dedup | clan_id U; account_id U; operation T; key T; request_digest BY; response_ref U?; created_at TS; expires_at TS | PK(clan_id,account_id,operation,key); FK clan/account; replay same digest returns safe reference after auth recheck; not cached private response; digest conflict 409 |

Import_id_map uniqueness within job; rerun across jobs without an explicit update mapping is disallowed for nonempty tenant by default, rather than accidentally duplicate records. Private source data TTL; user retains backup until completion; don't delete source automatically.
Audit record transactional with successful mutation; denied auth attempts recorded in separately controlled security logs; not force log PII. Change_log is not event sourcing or full recovery record.

## 5. SQL design excerpts (illustrative, not deployable migration)
Full DDL will be generated and tested in a later approved implementation step. Examples demonstrate physical conventions, not complete schema, grants or authorization. Schema fgen, clan, other referenced tables must exist first.

```sql
CREATE TABLE fgen.person (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clan_id uuid NOT NULL REFERENCES fgen.clan(id) ON DELETE RESTRICT,
  branch_id uuid,
  display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 200),
  generation_no integer CHECK (generation_no > 0),
  life_status text NOT NULL DEFAULT 'unknown'
    CHECK (life_status IN ('living','deceased','unknown')),
  revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (clan_id,id),
  FOREIGN KEY (clan_id,branch_id) REFERENCES fgen.branch(clan_id,id)
);
CREATE TABLE fgen.parentage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clan_id uuid NOT NULL REFERENCES fgen.clan(id),
  parent_id uuid NOT NULL,
  child_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('biological','adoptive','step','unknown')),
  parent_role text NOT NULL DEFAULT 'unknown'
    CHECK (parent_role IN ('father','mother','other','unknown')),
  revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
  CHECK (parent_id <> child_id),
  UNIQUE (clan_id,id),
  UNIQUE (clan_id,parent_id,child_id,kind),
  FOREIGN KEY (clan_id,parent_id) REFERENCES fgen.person(clan_id,id),
  FOREIGN KEY (clan_id,child_id) REFERENCES fgen.person(clan_id,id)
);
CREATE INDEX parentage_by_child ON fgen.parentage (clan_id,child_id);
CREATE INDEX parentage_by_parent ON fgen.parentage (clan_id,parent_id);
```
Above person/parentage excerpts intentionally omit other dict fields. Civil date validity can go beyond CHECK; don't claim day 31 valid in all solar months. DB checks plus app schema validation. Deferred constraint trigger kiểm tra số partner sau insert/update/delete kể cả union không có partner; trigger trên union và partner, xử lý union hard-delete explicitly. No cross-row CHECK subquery. Last admin rule uses lock and count including active account; account disable workflow must reject orphaned admin, or transfer ownership. Branch/ancestry cycle check under same lock on every write (incl update/delete/import); concurrent A→B and B→A cannot both commit. Lock order global: account for create quota, then clan row for tenant mutation, then entity rows deterministic ID; avoid deadlock. Runtime direct table graph writes do not bypass service; consider restricting DML via narrow command functions and DB trigger validation if other writers later.

## 6. Index specification
| Table/index key | Usage |
|---|---|
| account(auth_subject) unique | provider subject mapping |
| clan(slug) unique | route lookup, concurrent collision |
| membership PK(clan_id,account_id), (account_id,state,clan_id), (clan_id,role,state) | my clans, authorize, last-admin |
| invitation(token_digest) unique; (clan_id,state,expires_at); partial unique(clan_id,target_email_normalized) where state=pending | accept, list/resend |
| branch(clan_id,parent_branch_id) | nested chi |
| person(clan_id,generation_no), (clan_id,branch_id), (clan_id,search_name_norm,id) WHERE archived_at IS NULL | graph + cursor search |
| person_date(clan_id,person_id,kind,calendar) unique | profile |
| parentage(clan_id,parent_id), (clan_id,child_id) | recursive traversals |
| union_partner PK + (clan_id,person_id) | spouse lookup |
| event(clan_id,next_occurrence_date,id) WHERE archived_at IS NULL | upcoming |
| media(clan_id,state), object_key unique; person_media(clan_id,media_id) | authorized serving, cleanup |
| import_job(clan_id,status,expires_at) | jobs and cleanup |
| change_log(clan_id,occurred_at DESC,id) | audit cursor |
| session(account_id,revoked_at), (expires_at); request_dedup/clan_create_dedup(expires_at) | session revoke and cleanup |

Search normalization index uses allowed display names, lower/unaccent via application normalization incl đ→d, deterministic. B-tree prefix semantics depend collation/operator class; choose suitable index after EXPLAIN. Trigram GIN optional after benchmark for substring; private aliases must not contribute to viewer search index unless explicitly visible. Add FK-side indexes on workload evidence. Validate actual query plans with 38/100/500/1.000 synthetic people, multi-tenant distribution; not all indexes assumed necessary. No partitioning MVP.

## 7. Authorization and RLS specification
### 7.1 Roles and trust model
| Role | Privileges |
|---|---|
| fgen_owner | NOLOGIN schema/table owner; migration controlled; not request runtime |
| fgen_migrator | restricted deploy identity to DDL/owner as needed, CI protected |
| fgen_runtime | LOGIN server-only, NO BYPASSRLS, no inherited owner/DDL, no TRUNCATE, parameterized commands only |
| fgen_auth_runtime | narrowly restricted session/identity bootstrap; separated from normal domain queries if feasible |
| fgen_policy_helper / command owner | NOLOGIN; explicit minimal grants for named security-definer operations incl membership bootstrap/check; only audited functions; not granted to runtime as role |
| anon/authenticated/PUBLIC | no usage/table/function grants for fgen/fgen_internal |

Never use Supabase service_role key or postgres login as normal query identity. Service credentials for Storage proxy limited to module; DB RLS doesn't secure storage service-role requests; BFF must authorize metadata and object key, private bucket, seek least privileged storage access. Revocation checked per request, no long-lived URLs. Force RLS on domain tables subject to deliberate exceptions for narrow bootstrap/helper role; role owners and bypass roles reviewed separately.

### 7.2 Context and policy recursion
One verified actor, one resolved tenant per transaction. Context set by BFF only after identity verification; actor is application Account UUID, not client-supplied role. Scope must be transaction-local:

```sql
BEGIN;
SELECT set_config('fgen.actor_id', $1, true);
SELECT set_config('fgen.clan_id', $2, true);
-- Query or command using same connection, parameterized SQL
COMMIT;
```
Safe context helpers return null/deny when no/invalid setting; do not cast arbitrary string unchecked. RLS test missing context, pool reuse, rollback. Actor active membership + clan active + account active must be looked up live. Use restricted membership lookup helper avoiding recursion: helper role has explicit narrowly scoped read access (no generic BYPASSRLS granted), dedicated SELECT policy for helper on membership/account/clan, helper functions with fixed qualified search_path, SECURITY DEFINER and EXECUTE revoked from PUBLIC; function returns boolean/role only for current trusted actor/context. Policy helper code reviewed for recursion and privilege escalation; runtime cannot SET ROLE helper. Account bootstrap, own-clans listing and create Clan use separate named procedures/auth endpoints with actor-only context; no special “all clans” tenant marker. If helper policy design fails staging tests, do not weaken RLS; redesign.

Example policy shape, not runnable until functions and roles specified:
```sql
ALTER TABLE fgen.person ENABLE ROW LEVEL SECURITY;
ALTER TABLE fgen.person FORCE ROW LEVEL SECURITY;
CREATE POLICY person_member_read ON fgen.person
 FOR SELECT TO fgen_runtime
 USING (clan_id = fgen_internal.current_clan_id()
        AND fgen_internal.is_active_member(clan_id));
CREATE POLICY person_admin_insert ON fgen.person
 FOR INSERT TO fgen_runtime
 WITH CHECK (clan_id = fgen_internal.current_clan_id()
             AND fgen_internal.is_active_admin(clan_id));
CREATE POLICY person_admin_update ON fgen.person
 FOR UPDATE TO fgen_runtime
 USING (clan_id = fgen_internal.current_clan_id()
        AND fgen_internal.is_active_admin(clan_id))
 WITH CHECK (clan_id = fgen_internal.current_clan_id()
             AND fgen_internal.is_active_admin(clan_id));
-- No DELETE policy for person; archive through command.
```
RLS is row filter, not field mask; above allows member row read inside server, DTO whitelist removes fields not permitted. Split private data appropriately. Protect sensitive columns in DB using dedicated private tables or role projections where feasible. No browser direct query even if token valid. Context mechanism trusts BFF; it does not defend against compromised BFF/SQL injection able to forge context. Parameterization and least privilege mandatory.

### 7.3 Policy matrix
| Entity | Member read | Admin read/write | Exceptional path |
|---|---|---|---|
| clan | own active tenant only projected | update settings, no direct create/delete | named create procedure; list own memberships |
| membership | own active record only | list tenant, controlled grant/revoke | accept invite / first admin; no direct role escalation |
| invitation/session/internal secrets | none | invite metadata through API, not digest or session | narrow commands for issuance/accept/refresh, audit |
| person/branch/parentage/union/partner | active tenant projected | tenant mutation through services | private source notes excluded; archive/edge delete explicit |
| person_private | none by default | own active clan | future allowlist fields via dedicated DTO not table grant |
| person_date/event/media/person_media | same tenant AND visibility=members (junction no orphan visible) | own clan | join permitted parent/media, no private bytes/ref leak |
| import_job/map/request_dedup | none | only authorized job/ref scoped | internal commands; no direct browser |
| change_log | none | own tenant metadata read if exposed | append-only via mutation command; no UPDATE/DELETE |
| account | own profile only | membership display projection, not global account records | auth provider sync narrow procedure |
| clan_create_dedup | none | own create replay only | actor-only self-service command |

Default deny nonmember, disabled/revoked account, archived clan, unknown/missing context. For graph, queries must exclude/archive nodes consistently and filter edges if endpoint nodes not visible. Viewer media visibility enforced both through API and object read; immediately deny new requests on revoke, previously downloaded data can't be recalled. Search and aggregates calculated from permitted projection. No raw person_* serialization.

## 8. Self-service and OTP transaction flows
```mermaid
sequenceDiagram
  actor U as New user
  participant B as FGEN BFF
  participant A as Supabase Auth
  participant D as PostgreSQL
  U->>B: Request email OTP
  B->>A: Sign up/sign in via email OTP
  A-->>U: OTP code
  U->>B: Verify OTP
  B->>A: Verify and obtain identity
  A-->>B: Verified subject / session
  B->>D: Resolve/create Account by subject
  B-->>U: Authenticated session; empty clans allowed
  U->>B: Create Clan + Idempotency-Key
  B->>D: Named transaction: lock account, quota, slug, clan + admin
  D-->>B: Commit clan and member, audit
  B-->>U: New private clan; onboarding tree
```
- Auth provider sends OTP to email; configure templates for new and existing accounts, verified email, SMTP, rate limits; don't create custom OTP table. Server stores hashed opaque cookie session ID only, encrypted provider session secret, secure HttpOnly SameSite cookie; handle refresh/logout and CSRF.
- ResolveAccount upsert by auth_subject only, never merge by email. If account disabled, deny; no auto-reactivate. Provider verified email determined from verified identity; request email isn't trusted after verification.
- CreateClan actor-only procedure avoids policy chicken-and-egg with no existing membership: lock actor account, verify eligible/active, replay idempotency if exists and digest same (auth check first), rate/quota check, canonical slug validation, insert clan defaults, first membership admin, audit and dedup atomically. Procedure internally sets clan context for helper scoped tasks; no arbitrary role in inputs; no generic grant bypass. First Admin is determined by authenticated actor, not body accountId.
- Slug conflict 409 + suggest suffix/alternate, do not silently attach existing clan. Optional proposed quota for beta 3 new clans/account and 5 attempts/hour (tune after cost/abuse review); quota counts active and creation history as appropriate; no paid plan. Guarantee concurrent creates can't exceed quota.
- InviteViewer: administer tenant, lock clan, create digest token (secure random) + verified target email, expiry 48h proposed, rate limit; resend revokes pending old invite transactionally. Mail send after commit, allow retry/outbox later. Never claim delivered based on commit.
- AcceptInvite: actor already verified, use narrow token lookup by digest with no tenant listing; lock clan then invite in consistent order; revalidate expiry, email, state, account; add/reinstate membership Viewer only on explicit fresh invite, don't downgrade admin; single-use, audit. Token replay returns already-accepted result for same actor only after reauthorization; other actor denied. Token not logs/referrer.
- RevokeMember: lock clan, prevent last active admin, update state + audit (session can remain valid for other clans), invalidate tenant cache, subsequent access deny. Admin disabling/recovery must respect invariant; no self-service hard-delete.

## 9. Transaction/integrity matrix
| Command | Atomic scope and rules |
|---|---|
| CreateClan | account quota lock + slug unique + clan/admin/audit/dedup |
| UpdatePerson | lock clan, expected revision, schema, update, data_revision++, graph_revision if graph/label changes, audit |
| SetParentage | lock clan, expectedGraphRevision, verify endpoints, recursive reachability child→parent across ancestry edges; reject cycle incl update path excluding old edge; insert and increment revisions, audit |
| UpdateBranch | lock clan, no self/cycle, update parent, data_revision and graph_revision as applicable |
| RecordUnion | lock clan, 2 distinct partners; insert union+partners, enforce deferred exact count, audit |
| ArchivePerson | explicit impact preview and version check, archive, preserve relationships/source history; projected graph filters hidden nodes/edges, linked canonical active event review |
| UpdateEvent | validate schedule/death anniversary uniqueness, derived next date, data_revision, audit |
| UploadMedia | private pending metadata, validate object bytes, mark ready short transaction; retry/cleanup orphan via scoped job; no claim atomic across storage/DB |
| CommitImport | lock clan, target data_revision match (not just graph_revision), revalidate snapshot/IDs, all domain rows transaction, mapping/audit, mark committed; media staged outside tx, verify ready before cutover |
| RevokeMembership | lock clan/account as consistent with lifecycle, last active admin guard, audit; subsequent requests denied |

All writes use revision checks, no blind overwrite. DB permission/grants must prevent duplicate non-service writer paths. UPDATE updated_at/revision via explicit commands or triggers (one convention), not auto timestamp relying on client. Never alter tenant ownership via UPDATE; move across clans is explicit copy/import with no cross-tenant link.

## 10. Legacy migration mapping and ordered migrations
### 10.1 Mapping and reconciliation
| Input | Target |
|---|---|
| giapha_config | create Clan in chosen tenant, preserve name/origin/history, defaults privacy restricted |
| giapha_members legacy IDs | UUID stable map per import_job; preserve raw ID privately; all referenced IDs mapped before edge insert |
| generation/branch | preserve 18–24; normalized string → branch ID with review (9 distinct labels not guaranteed branches) |
| name, life/gender, profile | person + private; birth/death raw → person_date; missing unknown, no invented date |
| fatherId/motherId/childType | parentage edge per known parent; adopted/step ambiguous flagged review; default biological only legacy assumption documented |
| spouseId/spouses[] | dedup pair + canonical union, preserve status/orders/labels; conflicts reviewed, not arbitrary current |
| deathAnniversaryLunar + events | event canonical; preserve raw, unknown/unresolved; no auto 1/1 |
| image data URL / external | validated raster re-encode private media; external reference manual import, no server arbitrary URL fetch |
| data_version | versioned schema migration; do not reset old local data |
| darkmode/sidebar | client-only non-sensitive prefs |

Legacy snapshot export before changes, dry-run validate size/schema/ref/cycle and summarize missing fields/conflicts. Import default new empty clan; no merging by full name. Preserve original user backup; stable job retry idempotency; reject stale revision before commit. Compare seed count 38, generation 2/1/5/5/11/11/3, all edge IDs and spouse pair mapping, 0 events as baseline, no fabricated dates. For user-created data compute actual counts/checksums rather than force seed numbers. Verify exact mapping, recovery and two tenant fixtures before cutover. Old LocalStorage read-only backup; never auto-upload. Rollback app while preserving DB; after production writes no blind revert to old browser snapshot.

### 10.2 Proposed migrations (file names planned only)
| Sequence | Name | Content / gate |
|---|---|---|
| 000 | bootstrap_schema_roles | fgen/fgen_internal, owner/migrator/runtime/helper roles, default grants locked |
| 001 | identity_clan | account, clan, sessions, pre-tenant dedup; bootstrap transaction |
| 002 | branches_people | branch, person, person_private, dates; composite FKs |
| 003 | membership_invitations | membership linked_person, invitations, active role constraints |
| 004 | genealogy | parentage, family_union, union_partner; checks/locks/trigger spec |
| 005 | events_media | event, media, person_media; storage bucket policies separately managed |
| 006 | import_audit | import_job/maps/dedup/change_log |
| 007 | policies_commands | RLS grants, narrow functions, enforce immutability and constraints |
| 008 | indexes | indexes and query plan review |
| 009 | synthetic_fixtures | dev/staging only, 2 tenant and dual membership, no prod seed auto-load |

001 bootstrap procedure can be delivered in 007 after dependent membership/audit exists; no app access until 007 validated; RLS/grants default-denied from 000. Use transactional migrations where possible; no production grant before gates. Expand/contract release discipline, backup before destructive changes, manual rollback review. No DDL executed yet.

## 11. Verification and release gate
| Test ID | Acceptance |
|---|---|
| DB-01 | Composite FK blocks person A → branch/parent/union/media B even with valid UUID |
| DB-02 | RLS member A cannot select/update B; no context denies; viewer A no mutation; anon/Data API inaccessible |
| DB-03 | Pool transaction A then B (including error/rollback) never leaks context |
| DB-04 | Two concurrent self-service create attempts same slug: exactly one owner/membership; idempotent same digest; no orphan if insert fails |
| DB-05 | Account quota concurrency, duplicate OTP sign-in maps one Account, account-disabled denial |
| DB-06 | Invite expired/revoked/wrong-email/replay denied; accepted same actor idempotent; admin role not downgraded |
| DB-07 | Last admin revoke/disable prevented; nonmember and revoked user denied, other clan membership still works |
| DB-08 | Self-parent, cycle, concurrent inverse edges (A→B and B→A), branch cycle, invalid union partner count rejected |
| DB-09 | Viewer private fields excluded from tree/profile/search/count/export/media; no access via direct ID or role spoof |
| DB-10 | JSON invalid/cycle/dupes/orphan rejected without writes; preview stale after unrelated person/event mutation; fail restore original |
| DB-11 | Media wrong MIME, oversized, orphan/missing object, cross-clan object read; revoke denies new read |
| DB-12 | Dates partial/unknown, precision check, lunar day30/leap unresolved no invented occurrence; compare reference fixtures after policy |
| DB-13 | Backup restore DB + objects, checksum, reconcile row/edge counts, test read/role after restore |
| DB-14 | 38/100/500/1000 node explain/analyze, cursor pagination and graph latency/size limits; device/network annotated |
| DB-15 | Runtime isn't owner/BYPASSRLS and no public grants/DDL/TRUNCATE; helper EXECUTE limited, search_path safe; RLS and direct Data API denial |

No live Supabase, migrations, pgTAP/SQL execution, real security tests, backup drill or performance benchmark performed in this design phase. POC is blocking before real beta. Use ephemeral dev DB and CI integration tests, then staging; never run against production first.

## 12. Decisions still open and next action
1. Database hosting region/plan, expected traffic, max storage and backup RPO/RTO; SMTP provider and OTP rate limits. No paid subscription authorized.
2. Self-service quota and onboarding UX, slug rename, ownership transfer, multiple admin and archive policy. Proposed limits are configurable only.
3. Viewer field visibility (name/life status/years/dates/photos/address/print); default deny sensitive; confirm with product owner before beta.
4. Calendar rules, age and lineage semantics, exact vs unknown dates, branch uniqueness. Do not enforce disputed assumptions in irreversible migration.
5. Database actual version/driver and connection pool, SQL function security, constraints, migration test harness. Review DDL before running.
6. Next design deliverable: FGEN API Specification v1.0 (OpenAPI contracts, DTO, auth flows, error codes, idempotency, revisions); then FGEN-002/003/004/005/007/009 foundation + POC after implementation authorization.

Official documentation considered on 26/12/2026:
- Supabase email OTP: https://supabase.com/docs/guides/auth/auth-email-passwordless
- Supabase direct/pooler: https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase pool limits: https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits
- Supabase API security: https://supabase.com/docs/guides/api/securing-your-api
- Supabase secure data: https://supabase.com/docs/guides/database/secure-data
- PostgreSQL RLS: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- PostgreSQL constraints: https://www.postgresql.org/docs/current/ddl-constraints.html

All examples are design specifications, not operational SQL. This document supersedes the logical sketch only at physical design level; approved product scope and architecture decisions remain governed by Product Direction and ADR register.
