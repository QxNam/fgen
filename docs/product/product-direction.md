# FGEN — Product Direction & MVP Roadmap v1.0
Ngày 26/12/2026 | Project fgen | Trạng thái: Định hướng đã xác nhận, phạm vi chi tiết đề xuất

## 1. Decision log
| ID | Quyết định | Trạng thái |
|---|---|---|
| PD-001 | FGEN là sản phẩm SaaS đa dòng họ, không ràng buộc vào một họ cụ thể | Chủ sản phẩm xác nhận |
| PD-002 | Dữ liệu seed hiện tại là dữ liệu giả phục vụ phát triển | Chủ sản phẩm xác nhận |
| PD-003 | Mục tiêu phiên bản đầu là chia sẻ cho người thân tra cứu gia phả | Chủ sản phẩm xác nhận |

Kế thừa Initial Audit v1.0 (baseline commit f069f4385761f33966c7028652b85dd077bec083); các quyết định trên thay thế các giả định về phạm vi và dữ liệu trong bản audit, không thay đổi bằng chứng kỹ thuật tại thời điểm audit. SEC-01 được hạ khỏi nhóm chặn phát hành vì seed được xác nhận là giả; chính sách không đưa dữ liệu thật vào repository/fixtures vẫn áp dụng. Không suy ra rằng repo public là lựa chọn dài hạn đã được duyệt.

## 2. Tầm nhìn sản phẩm
FGEN giúp mỗi dòng họ xây dựng một không gian gia phả số riêng, bảo tồn thông tin tổ tiên, quan hệ, tư liệu, văn hóa và sự kiện gia tộc; người thân dễ dàng tra cứu trên điện thoại hoặc máy tính, trong phạm vi quyền được cấp.

Định vị đề xuất: SaaS chuyên về gia phả Việt Nam; ưu tiên sự chính xác, bảo toàn dữ liệu, quyền riêng tư và khả năng sử dụng của nhiều thế hệ. Khác biệt nghiệp vụ: đời tuyệt đối, chi/nhánh, nhiều phối ngẫu, con ruột/nuôi/riêng, danh xưng truyền thống, ngày giỗ âm lịch.

### Nguyên tắc
- SaaS đa dòng họ từ thiết kế domain: không hardcode họ Quách Hữu, không đồng nhất họ tên với membership.
- Một không gian gia tộc có thể được dùng chung, nhưng dữ liệu của dòng họ A không lẫn dòng họ B.
- Quản trị viên quản lý; người thân tra cứu. Việc cộng tác chỉnh sửa nhiều người và thương mại hóa chưa nằm trong mục tiêu phiên bản đầu.
- Thiết kế lấy người dùng phổ thông và người lớn tuổi làm trọng tâm; tiếng Việt, chữ rõ ràng, mobile, dễ tìm kiếm.
- Không suy đoán dữ liệu gia phả chưa biết. Tính chính xác quan hệ quan trọng hơn số lượng tính năng.

## 3. Phạm vi MVP đề xuất
| Capability | Admin dòng họ | Người thân (Viewer) |
|---|---|---|
| Tạo/sửa cấu hình không gian dòng họ | Có (tạo qua onboarding) | Không |
| Tra cứu cây, chọn đời/nhánh, zoom, trực hệ | Có | Có |
| Danh bạ, tìm kiếm tên không dấu, hồ sơ/quan hệ | Có | Có, theo quyền trường |
| Thêm/sửa/archive hồ sơ, thiết lập chi/quan hệ | Có | Không |
| Xem lịch/tộc sự/ngày giỗ | Có | Có |
| Quản lý tộc sự, hình ảnh, tư liệu | Có | Không |
| Mời/thu hồi quyền người thân | Có | Không |
| Xuất backup/import có kiểm tra và xác nhận | Có | Không mặc định |
| Đăng nhập/đăng xuất; chuyển gia tộc có quyền | Có | Có |

MVP cho phép nhiều dòng họ riêng biệt, mỗi họ có admin và các viewer. Đề xuất quyền xem mặc định riêng tư, mời người thân qua tài khoản/đường dẫn mời giới hạn thời hạn, không mở link công khai toàn bộ cây. Admin có quyền cấu hình visibility trường dữ liệu; các trường của người còn sống như ngày sinh đầy đủ, địa chỉ, ảnh riêng tư và ghi chú nhạy cảm không mặc định công khai. Không lấy role từ client làm căn cứ authorization. Không mặc định rằng mỗi tài khoản chỉ thuộc một họ; membership là một thực thể riêng.

### Hành trình chính
1. Admin tạo gia tộc → nhập cấu hình, tạo/nhập cây → xem preview, xác minh quan hệ → gửi lời mời.
2. Người thân nhận lời mời → xác thực/chấp nhận → vào đúng gia tộc → xem cây/tra cứu thành viên → theo dõi tổ tiên, hậu duệ, lịch ngày giỗ.
3. Admin cập nhật dữ liệu → viewer thấy dữ liệu mới → admin có thể thu hồi quyền mà không phải thay link toàn bộ hệ thống.
4. Một người có thể tham gia nhiều gia tộc (đề xuất) → chuyển không gian, không rò dữ liệu giữa hai tenant.

### Ngoài phạm vi MVP
Thanh toán/gói thuê bao, marketplace, công khai cây gia phả toàn Internet, chỉnh sửa crowdsourcing/phê duyệt phức tạp, ứng dụng mobile native, AI/OCR, tích hợp GEDCOM nâng cao, thông báo tự động đa kênh. SaaS là mô hình vận hành đa tenant trước; không đồng nghĩa phải xây billing ngay.

## 4. Kiến trúc định hướng
Giữ React/Vite/TypeScript và những trải nghiệm hiện có; tách domain service + data repository trước khi thay persistence. Không khẳng định phải thay backend/framework hiện tại. Chọn backend theo ADR riêng (chi phí, vận hành, bảo mật, khả năng query quan hệ, lưu media, backup, migration).

### Multi-tenant data
- Clan (tenant): id, name, slug, settings, visibility policy; Branch gắn clanId; phân biệt đời tuyệt đối với depth trên cây.
- Account tách khỏi Person; membership (accountId, clanId, role) unique theo cặp; optional linkedPersonId sau khi được xác nhận, không tự nối theo tên.
- Person/Parentage/Union/Event/Media/Evidence thuộc clanId; tất cả quan hệ phải tham chiếu record cùng tenant. Person là hồ sơ gia phả, không yêu cầu có tài khoản.
- Parentage có type theo cạnh; Union canonical, giữ trạng thái và thông tin lịch sử. GenealogicalDate hỗ trợ unknown/approx/date precision/lunar leap.
- Invitation: tenant, role đích, trạng thái, hết hạn, revoke; token không lưu bản rõ, không cấp admin mặc định. Audit log cho mutation quan trọng.
- API xác thực và tenant authorization ở server với mọi request; không tin clanId, role hoặc record ID do client tự khai; private media và backup.
- Danh bạ, cây, tìm kiếm, xuất dữ liệu và file ảnh đều phải tuân thủ chính sách quyền. Không lưu payload người thật vào log, fixture, repository hoặc cache công khai.

### Kiến trúc tiến hóa
React UI → domain validation/relationships/calendar → repository interface → local adapter (dev/demo) hoặc authenticated API → database quan hệ + private media + access control.
Thiết kế tenant scope ngay giai đoạn đầu; không đợi làm xong MVP local mới tái cấu trúc toàn bộ thành SaaS. Demo seed 38 người vẫn giữ như fixture, thêm tenant giả thứ hai và membership chéo để kiểm thử isolation. Migration legacy đối chiếu count/ID/edge và có rollback.

## 5. Roadmap theo cổng chất lượng
Không đặt ngày phát hành khi chưa xác nhận nguồn lực, ngân sách hoặc môi trường triển khai. Các phase là thứ tự đề xuất; một số UI/domain work có thể song song nếu không làm rơi acceptance.

| Phase | Backlog cốt lõi | Cổng nghiệm thu |
|---|---|---|
| 0 — Foundation | README, lockfile, kiểm tra build/typecheck/CI, fixtures, tách hardcode; chọn schema và ADR backend/auth | Build tái lập; seed giả; tenant model được review; danh sách regression ưu tiên |
| 1 — Data Integrity | Repository interface, migration, validate JSON/ID/ref/cycle, import preview/rollback, safe lineage, canonical data model từng bước | Import lỗi không thay dữ liệu; version bump không mất hồ sơ; kiểm tra multi-spouse và vòng lặp; backup test |
| 2 — SaaS Core | Clan, membership, auth, database/API, tenant ownership, role admin/viewer, media private, lời mời; migration seed | Hai tenant độc lập; negative tests cross-tenant read/write/search/export/media; viewer không sửa; revoke có hiệu lực |
| 3 — Family Portal | Cây/danh bạ/profile read-only theo role, chuyển gia tộc, tìm không dấu, mobile, field visibility; admin CRUD và backup | Admin tạo/mời; viewer tra cứu đúng họ trên mobile; không lộ field cấm; admin cập nhật được và viewer thấy thay đổi |
| 4 — Calendar & Release Readiness | Đúng nghiệp vụ ngày giỗ âm lịch, unknown, điều chỉnh event, kiểm thử in, accessibility, backup restore, vận hành | Bản beta mời gia đình dùng thử; fixture lịch đối chiếu; restore/drill; quyền và dữ liệu được kiểm thử; không có lỗi chặn |
| 5 — Expansion | Cộng tác, approval, GEDCOM, tư liệu nâng cao, nhắc việc, scale, billing/AI tùy nhu cầu | Quyết định dựa trên phản hồi beta và chi phí, không cam kết trước |

## 6. Backlog ưu tiên đợt triển khai đầu
| Issue đề xuất | Priority | Acceptance criteria |
|---|---|---|
| FGEN-002 Build baseline | P0 | Có README/lockfile, clean install, typecheck/build và smoke test có thể chạy trong môi trường phù hợp |
| FGEN-003 Validate import và graph | P0 | Duplicate/dangling/cycle/malformed input bị từ chối trước khi thay state |
| FGEN-004 Migration & recovery | P0 | Case schema version thay đổi và quota/lỗi parse giữ bản dữ liệu có thể phục hồi |
| FGEN-005 Safe traversal | P0 | Ancestor/descendant không crash với graph lỗi, nhiều phối ngẫu và node rời có fixture |
| FGEN-006 De-clan hardcoded UI | P1 | Đổi tên họ trong config không sinh mặc định Quách Hữu hoặc địa điểm sai ở form, event |
| FGEN-007 Tenant domain ADR | P0 | Định nghĩa Clan, Person, Membership, role, invariant tenant; 2 fixture gia tộc; test cross-tenant ở domain |
| FGEN-008 Repository + API boundary | P1 | UI không phụ thuộc localStorage trực tiếp cho domain mutations mới; mock adapter chạy được; hợp đồng API được review |
| FGEN-009 Backend selection ADR | P1 | So sánh tối thiểu phương án phù hợp, chi phí giả định có ghi rõ, xác thực và quyền row/object, backup/hosting; chủ sản phẩm duyệt trước tích hợp |

FGEN-001 (phân loại seed) đã có quyết định là dữ liệu giả. Phần đánh giá chính sách repo vẫn mở. Mã nguồn chưa sửa; chưa tạo issue trên GitHub.

## 7. Chỉ số thành công đề xuất cho beta
- Cổng bắt buộc: tất cả test truy cập chéo tenant, viewer mutation, import lỗi và phục hồi dữ liệu đều pass. Không chấp nhận lỗi mất dữ liệu.
- Người admin thử nghiệm có thể tạo gia tộc và mời người thân mà không cần hỗ trợ kỹ thuật trực tiếp.
- Người thân thử nghiệm có thể tìm một người, xem quan hệ và lần về tổ tiên trên điện thoại.
- Đo thời gian hoàn thành các tác vụ trên, tỷ lệ lời mời được chấp nhận và tỷ lệ tìm thấy thành viên; thu baseline trước khi đặt SLA/KPI định lượng.
- Test cây synthetic 38/100/500/1000 hồ sơ; thống nhất thiết bị và ngân sách hiệu năng trước thiết lập ngưỡng. Không thu dữ liệu nhạy cảm ngoài mục đích vận hành.

## 8. Quyết định còn mở (không cần chặn foundation)
1. Mô hình chia sẻ: tài khoản được mời (đề xuất) hay link có bảo vệ cho người lớn tuổi không có email; cân nhắc scope, hết hạn và revoke.
2. Admin onboarding: chỉ mình chủ sản phẩm cấp gia tộc trong beta hay self-service; chính sách recovery và chuyển quyền admin.
3. Mức thông tin viewer thấy, xuất/in và ảnh người còn sống; chính sách công khai theo trường.
4. Backend, hosting, ngân sách vận hành, đối tượng beta; thời điểm phát hành.
5. Quy tắc ngày giỗ âm lịch/tháng nhuận/ngày thiếu, định nghĩa chi và dòng chính, GEDCOM.
6. Mô hình thương mại và giá: hoãn đến khi có phản hồi, không áp đặt trong MVP.

## 9. Working agreement
GitHub là nguồn sự thật mã nguồn; Project fgen giữ tài liệu chiến lược và quyết định. Initial Audit là ảnh chụp lịch sử; Product Direction này là căn cứ hoạch định tiếp theo khi có xung đột về mục tiêu sản phẩm. Không tự sửa code, commit, deploy hoặc thêm dịch vụ khi chưa có yêu cầu. Các quyết định kỹ thuật chưa duyệt phải được trình bày dưới dạng ADR đề xuất và có acceptance criteria. Mọi lần triển khai sau đọc commit hiện hành trước khi lập diff.
