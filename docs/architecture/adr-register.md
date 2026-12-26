# FGEN — Architecture Decision Records v1.1
Ngày 26/12/2026 | Decision owner: QxNam | Project fgen

Nguồn: Product Direction v1.0, System Architecture v1.0 (ADR-001–009), xác nhận trực tiếp của chủ sản phẩm: “Backend: supabase. Authentication: otp. Onboarding: selfservice.” Tài liệu này là bản cập nhật trạng thái ADR có hiệu lực ưu tiên hơn register Proposed trong bản kiến trúc v1.0; giữ audit và architecture cũ làm lịch sử, không sửa repository.

## Decision log
| ADR | Quyết định | Trạng thái | Điều kiện / hệ quả |
|---|---|---|---|
| ADR-001 | Modular monolith, giữ React/Vite/TypeScript | Accepted — architecture baseline | Không rewrite, thêm BFF Node/TS theo từng bước |
| ADR-002 | PostgreSQL shared schema, clan_id, composite FK, RLS | Accepted — architecture baseline | Tenant isolation gate bắt buộc trước beta |
| ADR-003 | Supabase PostgreSQL + Auth + Storage; Node/TS BFF | Accepted — xác nhận rõ | Plan, region, host, connection pool, SMTP và POC còn mở; không dùng service_role cho domain CRUD |
| ADR-004 | REST BFF, same-origin session, không truy cập DB trực tiếp từ browser | Accepted — architecture baseline | Data API domain disabled/restricted; server-owned context |
| ADR-005 | Parentage theo cạnh, Union canonical, ngày có precision | Accepted — architecture baseline | Semantics chi/nhánh, nguồn, lịch âm còn cần review |
| ADR-006 | Admin/Viewer, mời người thân riêng tư, membership-based revoke | Accepted — architecture baseline | Không tự công khai clan; chính sách field-level/guest access chưa chốt |
| ADR-007 | Expand/contract, snapshot dry-run, preserve legacy | Accepted — architecture baseline | Backup, rollback, kiểm tra ID/edge; không reset data |
| ADR-008 | Private media, proxy có authorization; signed URL chỉ sau review | Accepted — architecture baseline | Tối ưu sau benchmark; không cấp public bucket |
| ADR-009 | Calendar explicit policy, fixture trước release | Accepted về nguyên tắc | **Open**: thư viện, ngày nhuận, ngày 30 thiếu, cách xử lý unknown |
| ADR-010 | Supabase Auth Email OTP (passwordless) | Accepted — xác nhận rõ | OTP signup & sign-in, verified email, SMTP và chống abuse; không mật khẩu tự quản |
| ADR-011 | Self-service onboarding | Accepted — xác nhận rõ | Người đã xác thực tự tạo Clan + first Admin atomically; không đồng nghĩa public directory, public tree, auto join hoặc billing |

## ADR-003 — Managed data platform
**Bối cảnh:** FGEN hiện là React/localStorage; gia phả cần nhiều cạnh, transaction, FK và quyền riêng.  
**Decision:** Supabase managed PostgreSQL + Auth + private Storage. Node/TS BFF là trust boundary chính. So với Firebase, SQL phù hợp hơn với composite foreign key, canonical edges và tính nhất quán giao dịch. Không thêm graph DB/microservices cho MVP.  
**Hệ quả:** Cần môi trường dev/staging/prod tách biệt, SQL migrations, runtime role non-owner/non-BYPASSRLS, verify RLS, secret management, DB + media restore. Không phát hành nếu POC isolation/connection/restore thất bại.  
**Không bao gồm:** tạo Supabase project, chọn gói trả tiền, deploy hoặc cấp secret.

## ADR-010 — Email OTP
**Decision:** đăng ký/đăng nhập bằng mã OTP email do Supabase Auth quản lý; BFF xác minh session rồi map subject -> Account. Hai template của Auth (new/confirmed account) cấu hình gửi code. Signup chỉ tạo account ứng dụng khi email đã được xác thực; không tự tạo Clan hoặc Membership vì OTP thành công.  
**Hệ quả:** cấu hình SMTP, OTP expiry/retry/throttle, anti-enumeration, CSRF, cookie HttpOnly/Secure, server-side session, logout/refresh/revoke. Email normalized chỉ match lời mời, không phải primary key.  
**Open:** rate limit/TTL chính thức, MFA admin, recovery email; không bổ sung password/Google login mặc định.

## ADR-011 — Self-service onboarding
**Decision:** account active, email verified có thể tự tạo không gian Clan. Một thành công của CreateClan = Clan + Membership admin của actor + defaults/audit/idempotency trong một transaction. Một account được có nhiều membership; slug là định tuyến, không chứng minh quyền.
**Hệ quả:** chống tạo tenant rác bằng quota/rate limit, idempotency, input validation, unique slug, audit. Không để orphan tenant; không cấp admin từ request body. Viewer của A có thể tự tạo B với admin ở B nhưng không đổi role ở A. Không auto-join theo họ, domain email hoặc slug; lời mời vẫn role viewer và riêng tư.  
**Open:** giới hạn Clan/account, provisioning quota, slug rename, số lượng admin, chuyển quyền/đóng clan. Các hạn mức tạm thời trong Database Specification là proposal, không áp đặt chính sách sản phẩm hoặc gói thu phí.

## Release gates sau quyết định
- FGEN-009 chuyển từ “chọn platform” sang “Supabase implementation feasibility & cost POC”.
- FGEN-010: physical schema, composite FK/RLS/privileges, test tenant A/B.
- FGEN-011: OTP + session + self-service + invitation/revoke và test concurrent slug/first owner.
- Kiểm chứng API, backup/restore, migration, field-level visibility trước dữ liệu thật.
- Chưa triển khai code/DDL, chưa tạo cloud resources, chưa chạy POC. Chi tiết database là design specification cần review và test trên staging.

Nguồn kỹ thuật: https://supabase.com/docs/guides/auth/auth-email-passwordless ; https://supabase.com/docs/guides/api/securing-your-api ; https://supabase.com/docs/guides/database/connecting-to-postgres
