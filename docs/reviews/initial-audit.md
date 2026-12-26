# FGEN — Initial Audit
**Tài liệu nền tảng phát triển sản phẩm · v1.0**  
**Ngày:** 26/12/2026 · **Trạng thái:** Baseline kỹ thuật, chưa triển khai thay đổi.

## 1. Phạm vi, phương pháp và kết luận
- Repository: [QxNam/fgen](https://github.com/QxNam/fgen), public, nhánh mặc định `main`.
- Baseline: [f069f4385761f33966c7028652b85dd077bec083](https://github.com/QxNam/fgen/commit/f069f4385761f33966c7028652b85dd077bec083) — feat: Initialize Gia Phả Việt application; lịch sử tìm được gồm 2 commits.
- Đọc qua GitHub API 21 file còn tồn tại trong danh sách 22 đường dẫn của commit; README.md đã bị xóa theo diff. Kiểm tra cấu trúc, state, form, quan hệ, cây, lịch, giao diện, cấu hình và dữ liệu gốc. Kiểm tra tham chiếu seed bằng script độc lập và chạy một số hàm lịch bằng Node 24 trên bản sao tạm.
- Không sửa, commit, push, mở issue, deploy hoặc thay đổi cấu hình repository. Không sử dụng dữ liệu cá nhân cho mục đích ngoài audit, không chép thông tin định danh của từng hồ sơ vào báo cáo.
- Hạn chế: không có dependency cache và registry npm nằm ngoài phạm vi mạng được cấp; npm install offline thất bại ENOTCACHED. Do đó chưa xác minh build, tsc, browser rendering, hiệu năng thực đo, kiểm thử end-to-end, CVE dependency, deployment, hay tính đúng của nội dung gia phả ngoài đời thực. Phát hiện là bằng chứng mã nguồn/kiểm tra logic, không phải kết quả pentest hoặc chứng nhận an toàn.

### Kết luận điều hành
FGEN là một prototype/MVP quản lý gia phả Việt có UI khá phong phú, mô hình nghiệp vụ đã vượt khỏi cây cha–con đơn giản. Kiến trúc hiện tại là ứng dụng React chạy phía client với dữ liệu cục bộ. Có thể tiếp tục trên codebase này; không khuyến nghị viết lại toàn bộ. Tuy nhiên chưa đủ điều kiện vận hành dữ liệu gia đình thật ở quy mô nhiều người dùng: chưa có bảo vệ truy cập, cơ sở dữ liệu tập trung, tính toàn vẹn quan hệ, quy trình sao lưu/migration đáng tin cậy hoặc lịch âm chuẩn xác.

**Ưu tiên ngay:** bảo vệ dữ liệu cá nhân đang nằm trong repository public (nếu là dữ liệu thật), bảo toàn dữ liệu trước cập nhật, ngăn vòng lặp phả hệ và nhập file lỗi, tạo baseline kiểm thử. Sau đó mới mở rộng tính năng và backend.

## 2. Sản phẩm và nghiệp vụ hiện tại
### Định vị đề xuất (cần chủ sản phẩm xác nhận)
- Tên dự án: FGEN; tên giao diện: Gia Phả Việt.
- Giá trị cốt lõi: lưu giữ phả hệ, tư liệu và lịch tộc sự, tra cứu dòng họ Việt Nam qua các thế hệ.
- Persona giả định: người quản trị gia phả, thành viên trong họ, người lớn tuổi cần tra cứu đơn giản. Chưa xác định vai trò hoặc chính sách chia sẻ chính thức.
- Nghiệp vụ phân biệt với family tree phổ thông: đời tuyệt đối (18–24 trong seed chứ không phải đời 1–7); chi/nhánh; tên húy, tự/hiệu/thụy; mộ phần; nơi ở; tộc trưởng; ngày giỗ theo âm lịch; nhiều phối ngẫu và lịch sử hôn nhân; con ruột, con riêng, con nuôi.

### Dữ liệu gốc (không phải thống kê người thật đã xác minh)
| Chỉ tiêu | Kết quả |
|---|---:|
| Hồ sơ / ID duy nhất | 38 / 38 |
| Đời có dữ liệu | 7 (18–24) |
| Phân bố đời 18/19/20/21/22/23/24 | 2 / 1 / 5 / 5 / 11 / 11 / 3 |
| Còn sống / đã khuất (theo cờ isDeceased) | 23 / 15 |
| Nam / Nữ (theo dữ liệu) | 18 / 20 |
| Giá trị branch khác nhau | 9 |
| Hồ sơ có ngày sinh / ngày mất | 0 / 0 |
| Sự kiện mặc định | 0 |

Kiểm tra 38 hồ sơ: không phát hiện ID trùng, liên kết cha/mẹ/phối ngẫu trỏ ID không tồn tại, sai đời cha/mẹ +1, sai giới tính theo mô hình hiện hành, hay liên kết spouseId một chiều. Đây chỉ là seed, không chứng minh dữ liệu người dùng nhập sẽ hợp lệ hoặc mọi quan hệ đúng về lịch sử. Số branch là số chuỗi duy nhất, không bảo đảm có đúng 9 chi họ độc lập.

### Inventory tính năng
| Module | Đã có trong code | Chưa hoàn thiện hoặc chưa xác minh |
|---|---|---|
| Trang chủ | Thống kê, khoảng đời, giới tính, sống/mất, danh sách sự kiện, gia huấn, điều hướng | Sự kiện sắp tới chưa tính từ ngày hôm nay, tuổi cao nhất thiếu độ tin cậy với ngày thiếu/chưa rõ |
| Cây gia phả | Thẻ cá nhân, nối quan hệ SVG, chọn đời & gốc, ngang/dọc, thu gọn, pan/zoom/touch, focus, tô trực hệ, legend, in | Hiệu năng cây lớn, đầy đủ cạnh trong đồ thị phức tạp, truy cập bàn phím, in nhiều trang cần test |
| Danh bạ | Tìm kiếm tên/danh xưng/ID, lọc đời/chi/giới tính/trạng thái, xem/sửa/thêm | Không dấu, danh sách lớn, trùng hồ sơ, xóa/archiving thành viên chưa có luồng an toàn |
| Hồ sơ cá nhân | Ngày sinh/mất, danh xưng, nơi ở, mộ phần, tiểu sử, avatar, gallery, xem ảnh, nối cha/mẹ/phối ngẫu/con | Thiếu nguồn chứng minh, độ tin cậy, lịch sử sửa, quyền xem theo trường, tình trạng chưa xác định |
| Thêm/sửa quan hệ | Nhập thành viên, tự gợi ý đời/chi, shortcut thêm con/phối ngẫu, nhiều phối ngẫu, loại con | Thiếu quy tắc hợp lệ cấp domain; shortcut có nguy cơ gán cha/mẹ theo phối ngẫu đang ưu tiên thay vì hỏi xác nhận |
| Tộc sự | Thêm/lọc/xóa sự kiện tự tạo, giỗ/gặp họ/tu sửa/khác, ngày âm/dương, địa điểm, liên kết thành viên | Chưa có sửa sự kiện, tính kỳ lặp, đồng bộ ngày giỗ từ hồ sơ, nhắc việc, quy tắc ngày nhuận |
| Cài đặt | Tên họ, tộc trưởng, tổ quán, lịch sử, dark mode, JSON export/import/reset | Import thiếu schema/preview/transaction; không có phân quyền, backup tự động hoặc phục hồi theo phiên bản |

## 3. Kiến trúc AS-IS
```mermaid
flowchart TD
  A[React App.tsx: state, navigation, mutations] --> H[HomeTab]
  A --> T[FamilyTreeCanvas: HTML/CSS nodes + SVG edges]
  A --> L[MemberList]
  A --> D[MemberDrawer]
  A --> F[MemberFormModal]
  A --> E[EventsList]
  A --> S[SettingsTab]
  A <--> LS[(Browser localStorage)]
  SEED[sampleData.ts] --> A
  S <--> J[JSON backup file]
  T --> U[family.ts]
  D --> U
  F --> U
  F --> I[image.ts: canvas JPEG compression]
  D --> C[lunar.ts: Can Chi and formatting]
  E --> C
```
- React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Lucide React và Motion. Các version là khai báo range trong package.json, không phải version đã cài thực tế. Không thấy lockfile trong baseline đã đối chiếu.
- Entrypoint `src/main.tsx` → `App.tsx`; tab điều hướng bằng React state, không có router URL. App là nơi lưu config/members/events, state UI, xử lý mutation, localStorage, tìm kiếm và trực hệ; component nhận props/callbacks.
- Dữ liệu sống ở 3 key `giapha_config`, `giapha_members`, `giapha_events`; thêm key version và UI preference. Không thấy HTTP API, database, đăng nhập, phân quyền hay đồng bộ giữa các thiết bị. Không nên hiểu thư viện express/@google/genai hay metadata capability là backend/AI thực sự đã hoạt động.
- API secret placeholder có trong .env.example; .gitignore bỏ qua .env*. Không thấy key thật trong các file đọc. Không kiểm tra secret scanning toàn bộ lịch sử.
- FamilyTreeCanvas dùng flex layout cho node, đo tọa độ browser rồi SVG connection; orientation, pan/zoom, selection, print scale nằm trong cùng component.
- Khoảng 7.557 dòng TS/TSX (không tính CSS, JSON). App 1.076, FamilyTreeCanvas 1.771, MemberFormModal 1.406 dòng: ba module lớn chiếm khoảng 56% dòng code TS/TSX.

### Bản đồ thư mục
| Path | Trách nhiệm |
|---|---|
| src/App.tsx | Root state, navigation, persistence, save/import/reset, lineage |
| src/types.ts | FamilyMember, SpouseRelation, FamilyEvent, ClanConfig, MemberPhoto |
| src/components/FamilyTreeCanvas.tsx | Render và tương tác đồ thị, kết nối, in |
| src/components/MemberFormModal.tsx | Form, tự động gợi ý quan hệ, ảnh |
| src/components/MemberDrawer.tsx | Hồ sơ/ảnh/điều hướng liên hệ |
| src/components/HomeTab.tsx | Dashboard |
| src/components/MemberList.tsx | Directory |
| src/components/EventsList.tsx | Timeline và sự kiện |
| src/components/SettingsTab.tsx | Config, JSON import/export, reset |
| src/data/sampleData.ts | Seed họ Quách Hữu |
| src/utils/family.ts | Chuẩn hóa và resolve phối ngẫu, nhãn |
| src/utils/lunar.ts | Can Chi theo năm số, con giáp, so sánh/thể thức ngày âm |
| src/utils/image.ts | Kiểm tra URL, nén ảnh JPEG |
| src/index.css | Token font/màu, dark, animation, print |

## 4. Data model và quy tắc nghiệp vụ
### AS-IS
- FamilyMember: ID; tên tách họ/đệm/tên và fullName; gender; generation; branch; ngày sinh/mất âm dương dạng text; cờ deceased; deathAnniversaryLunar {day, month, isLeap?}; danh xưng/tiểu sử/nơi ở/mộ phần; ảnh; fatherId, motherId, spouseId (legacy), spouses[], childType, relationNote.
- SpouseRelation có spouseId, order, status (current/divorced/widowed), label. Lưu bản sao hai chiều; thứ tự và nhãn có thể mang ý nghĩa riêng từng phía. `getNormalizedSpouseRelations` hợp nhất legacy, array và reverse links.
- ChildRelationType đặt trên cả FamilyMember, không đặt trên từng cạnh cha/mẹ. Do đó không diễn đạt được cha ruột/mẹ kế, quan hệ nhận nuôi độc lập từng phụ huynh.
- ClanConfig là một object singleton. branch là chuỗi, không phải ID của chi họ. Không có clanId, ownerId, nguồn tư liệu, createdAt/updatedAt/revision cho member.
- FamilyEvent có ID, type, title, dateSolar text, dateLunarText, lunarMonth/day, description, memberId?, location?. Không có trạng thái lặp, timezone, canonical date hay nguồn.
- MemberPhoto: id, url, caption, addedAt. URL ngoài hoặc data URL JPEG.

### TO-BE (đề xuất, không phải quyết định đã duyệt)
```mermaid
erDiagram
    CLAN ||--o{ BRANCH : contains
    CLAN ||--o{ PERSON : records
    BRANCH o|--o{ PERSON : groups
    PERSON ||--o{ PARENTAGE : parent
    PERSON ||--o{ PARENTAGE : child
    PERSON ||--o{ UNION : participant_a
    PERSON ||--o{ UNION : participant_b
    PERSON o|--o{ EVENT : commemorates
    PERSON ||--o{ MEDIA : has
    CLAN ||--o{ MEMBERSHIP : grants
    CLAN ||--o{ CHANGELOG : tracks
```
| Entity | Đề xuất trường và quy tắc |
|---|---|
| Clan / Branch | ID ổn định, tên, nguồn gốc, parentBranchId tùy chọn, chính sách chia sẻ |
| Person | ID UUID, clanId, tên hiển thị + thành phần, đời tuyệt đối (nullable nếu chưa rõ), branchId, trạng thái sống/mất/chưa rõ, revision |
| Parentage | parentId, childId, loại biological/adoptive/step/unknown trên từng cạnh, nguồn, confidence, trạng thái xác nhận |
| Union | ID, 2 personId, trạng thái, thời gian bắt đầu/kết thúc (precision), nhãn/thứ tự theo bên nếu cần; 1 quan hệ canonical thay vì 2 bản sao |
| GenealogicalDate | calendar (solar/lunar), year/month/day nullable, leap, timezone/policy, precision (exact/month/year/approx/unknown), originalText |
| Event | clanId, personId tùy chọn, lịch gốc, recurrence, rule ngày nhuận/ngày 30 thiếu, lần diễn ra tiếp theo |
| Media / Evidence | object key riêng tư, MIME, dung lượng, checksum, caption, source, access scope |
| Membership | userId, clanId, role; kiểm tra phía server cho từng thao tác |
| ChangeLog | actor, entity, operation, timestamp, revision; audit truy cập/tác động theo chính sách |

### Invariants cần được thống nhất trước khi coding
1. ID duy nhất, khóa tham chiếu phải resolve; unknown không tự suy đoán; không có cạnh tự trỏ.
2. Parentage không được tạo chu trình. Đời tuyệt đối là thông tin nghiệp vụ, không tự renumber khi lọc; đời cha/mẹ +1 là quy tắc mặc định, ngoại lệ lịch sử phải có giải thích; không áp dụng cho phối ngẫu một cách máy móc.
3. Không gán người đang kết hôn làm cha/mẹ mặc định mà không xác nhận; con nuôi/con riêng có cạnh quan hệ riêng; trực hệ sinh học và trực hệ theo gia phả phải phân biệt nếu cần.
4. Một quan hệ phối ngẫu canonical có thể được đọc hai chiều; không tự sửa tình trạng của quá khứ; cho phép lịch sử nhiều phối ngẫu.
5. Ngày sinh/mất chưa biết là giá trị rõ ràng, không tạo ngày giỗ giả. Chính sách ngày âm/tháng nhuận phải do người dùng xác nhận.
6. Chi/nhánh không suy ra chỉ bằng giới tính hay họ; phân biệt người thuộc huyết hệ, phối ngẫu, quan hệ nuôi dưỡng và thành viên được đưa vào sơ đồ.
7. Xóa hồ sơ là thao tác có quy tắc: xem ảnh hưởng, archive/undo, xử lý edge và event liên kết, không âm thầm cascade phá dữ liệu.

## 5. Register phát hiện (ưu tiên theo rủi ro)
P0 = cần xử lý trước khi tiếp tục đưa dữ liệu thật lên hệ thống; P1 = trước khi mở rộng sử dụng; P2 = chất lượng và khả năng bảo trì; P3 = tương lai. Đây là mức ưu tiên đề xuất, không phải CVSS.

| ID | Mức | Bằng chứng / vấn đề | Hậu quả & hành động |
|---|---|---|---|
| SEC-01 | P0 | Repo public; sampleData.ts có họ tên, quan hệ, trạng thái sống/mất của cả hồ sơ đang sống | Nếu là dữ liệu thật, ai có quyền xem repo đều có thể đọc. Xác nhận nguồn/đồng ý, hạn chế công khai, dùng seed giả, đánh giá lịch sử commit/cache/clone; đổi private không thu hồi bản sao đã tải |
| DATA-01 | P0 | App.tsx:39–67, 164–181: lệch DATA_VERSION trả seed, effects ghi đè; JSON.parse không guard | Chỉnh sửa cục bộ có thể mất khi version bump, JSON lỗi có thể crash. Backup trước migrate, schema version riêng, atomic migration, recovery |
| DATA-02 | P0 | SettingsTab.tsx:92–112: chỉ kiểm tra members là array và config truthy; App.tsx:382–389 thay toàn bộ state | File sai ID/field/event/cycle có thể phá app hoặc ghi đè dữ liệu. Schema runtime, validate graph, diff preview, explicit confirmation, backup + rollback |
| GRAPH-01 | P0 | App.tsx:204–224 đệ quy tổ tiên không visited guard; MemberFormModal.tsx:104–110, 383–448 không chặn gán hậu duệ thành cha/mẹ | Chu trình A→B→A có thể stack overflow khi chọn node; self-filter không đủ. Domain validator phát hiện cycle trước mutation/import, traversal iterative/visited độc lập |
| DATA-03 | P1 | App.tsx:164–190 chỉ catch lỗi lưu members; localStorage lưu riêng từng key | Quota, exception hoặc crash giữa các lần ghi làm dữ liệu không đồng nhất; cảnh báo chưa phải rollback. Repository storage adapter, kiểm soát trạng thái saved/failed và version snapshot |
| GRAPH-02 | P1 | MemberFormModal.tsx:198–223 ưu tiên phối ngẫu current để điền phụ huynh; loại con cấp member | Có thể gán sai huyết thống. Hỏi xác nhận phụ huynh, hỗ trợ unknown, loại quan hệ trên cạnh |
| GRAPH-03 | P1 | src/utils/family.ts + App.tsx:249–345: spouseId + spouses[] + liên kết ngược; thiếu constrain đối tượng tồn tại ở save | Có nguy cơ sai thứ tự/trạng thái hoặc orphan khi nhập/merge; chuyển canonical union có migration tương thích legacy |
| GRAPH-04 | P1 | FamilyTreeCanvas.tsx:228–270, 1315–1389: root generation filter, spouse heuristic (có cha/mẹ, ưu tiên nam, ID), visited chung | Cây đa nhánh, kết hôn chéo nhánh, người không nối được với gốc có thể thiếu cạnh/node; thiết kế đồ thị độc lập với projection UI, kiểm thử DAG/disconnected roots |
| CAL-01 | P1 | HomeTab.tsx:80–88 chỉ sort tháng/ngày rồi lấy 3; EventsList.tsx:46–89 chỉ sort/filter | Gọi là “sắp tới” nhưng không theo hôm nay, không chuyển âm-dương hoặc tính năm tiếp theo. Chọn chuẩn lịch âm Việt Nam/múi giờ, test các năm nhuận và vòng năm |
| CAL-02 | P1 | MemberFormModal.tsx:72–73, 425–428 tự ghi 1/1 cho người mất dù chưa biết; bỏ isLeap; events không được tạo từ deathAnniversaryLunar | Giỗ sai ngày, hai nguồn dữ liệu lệch. Ngày nullable/precision, liên kết sự kiện canonical hoặc derived, quy tắc ngày nhuận |
| CAL-03 | P2 | lunar.ts getCanChiYear dùng năm tuyệt đối, compare bỏ leap, formatLunarDayText(11) cho “Mười Mốt”, nhận 31; ngày raw text dùng nhiều kiểu parse | Không tính Tết ranh giới năm âm, ngày 31 không hợp lệ, định dạng sai; chuẩn hóa và fixture kiểm thử. Can Chi theo năm âm hợp lệ, không gán trực tiếp năm dương nếu ngày chưa chuyển |
| SEC-02 | P0/P1 | App chỉ có state client; không thấy backend/auth | Không có trust boundary cho dữ liệu chia sẻ. Demo local-only với dữ liệu giả có thể tiếp tục; không triển khai bản nhiều người dùng thật trước auth/RBAC server-side và tenant isolation |
| SEC-03 | P1 | image.ts:5–16 cho phép data:image/*, đường dẫn bắt đầu / (kể cả //), HTTP(S); SettingsTab import không lọc toàn bộ | Ảnh ngoài có thể tiết lộ IP/thời điểm truy cập, HTTP/mixed-content, ảnh quá lớn. Allowlist MIME raster, cấm protocol-relative/HTTP, hạn kích thước/pixel/count, no-referrer và private object storage khi có cloud |
| SEC-04 | P1 | SettingsTab.tsx:73–87 xuất JSON toàn bộ, ảnh và thông tin người còn sống ở bản rõ | File dễ bị chia sẻ nhầm. Cảnh báo nội dung, export giới hạn field/theo role; backup cá nhân có mã hóa nếu cần, chính sách giữ/xóa |
| PROD-01 | P1 | Không thấy test script, lockfile, CI trong baseline; README bị xóa; tsconfig không bật strict | Môi trường khó tái lập, regression khó phát hiện. README, lockfile, CI typecheck/build/tests, strict dần |
| UX-01 | P2 | FamilyTreeCanvas.tsx:1054, 1115 thẻ div click, không thấy keyboard role/tabIndex/handler; MemberFormModal:452–454 không thấy dialog/focus handling; 8–10px ở một số node | Khó dùng bàn phím, mobile, người lớn tuổi; ngữ nghĩa accessible, focus trap/return, target lớn và contrast audit |
| UX-02 | P2 | MemberList.tsx:84–105 / App.tsx:196–202 tìm lower-case nhưng không bỏ dấu; MemberFormModal:56–63, 168–173; EventsList:87 hardcode họ | Tìm kiếm không dấu kém; sản phẩm khó dùng cho họ khác. Chuẩn hóa tiếng Việt (đ/Đ), config hóa mặc định |
| PERF-01 | P2 | family.ts: getResolvedSpouses nhiều lần re-scan members/map; tree: đệ quy filter members và đo DOM/SVG | Có khả năng chi phí tăng nhanh theo số node; chưa đo. Index byId/parents/spouses một lần, memo, tách layout, benchmark 100/500/1.000 người |
| ARCH-01 | P2 | App, FamilyTreeCanvas, MemberFormModal rất dài; UI/domain/storage gắn chặt | Dễ regression và khó test. Tách domain service/validator, repository adapter, hooks, view components, giữ giao diện và behavior đã duyệt |

Mục SEC-03 là rủi ro privacy/validation; chưa có bằng chứng XSS, RCE hay lỗ hổng đang bị khai thác. Không báo CVE/điểm bảo mật không kiểm chứng. Không xem mã frontend là biện pháp authorization.

## 6. Đánh giá UI/UX (qua mã nguồn)
**Điểm mạnh:** màu emerald/amber/stone, serif Playfair Display và Inter, phong cách gắn với phả hệ Việt; responsive sidebar, dark mode; thao tác chọn thành viên → drawer → xem liên hệ → thêm/sửa tương đối nhất quán; nhiều chế độ cây và chế độ in là điểm khác biệt nên bảo tồn.

**Cần ưu tiên:** tăng khả năng đọc trên màn hình nhỏ/cho người lớn tuổi, kiểm thử 320/375/768/1440 px, tránh hover-only ở mobile (nút xóa event opacity 0), phân nhóm form thông tin cơ bản/quan hệ/tư liệu, ô nhập dễ hiểu thay vì quá nhiều thuật ngữ cổ; có confirmation khi destructive import/reset; thông báo lưu thực sự (không chỉ state đã thay đổi); semantic focus, keyboard, contrast, reduced motion cho toàn app.
- Cây: mặc định tìm người đang xem hoặc tổ tiên đầu tiên, có breadcrumb chi/đời; rõ chú giải quan hệ ruột/nuôi/riêng/ly hôn; xử lý người không thuộc gốc đang lọc; cho phép xem danh sách thay thế cây.
- Tra cứu: không dấu, tìm tên húy/tên tục, filter chi/đời, deep-link ID sau khi có router; không hiển thị thông tin nhạy cảm khi search nếu role không được xem.
- Ngày giỗ: hiển thị âm/dương, rõ ngày chưa xác định, không dùng ngày mặc định để tạo cảm giác chính xác giả.
- In: có preview A4 ngang; cần kiểm thử cây dài, phân trang, chữ nhỏ, legend, quyền xuất dữ liệu.
Đây không phải kết quả screenshot/visual regression; chưa chạy UI, chưa đo contrast hoặc khả năng thao tác thực tế.

## 7. Hướng kiến trúc triển khai (không áp đặt framework mới)
### Lộ trình tiến hóa
```mermaid
flowchart LR
  UI[React UI giữ nguyên] --> D[Domain services + validation]
  D --> R[Repository interface]
  R --> L[Local adapter + migrations]
  R -. sau khi duyệt .-> API[Authenticated API]
  API --> DB[(Relational database)]
  API --> O[(Private media objects)]
  API --> AU[Authorization + audit log]
```
- Tách domain khỏi React từng bước: `domain/person`, `domain/relationships`, `domain/calendar`, `data/repository`, adapter local storage/IndexedDB; không cần thêm global state library ngay.
- Giữ prototype chạy local để refactor ít rủi ro. Tách ảnh binary khỏi JSON state khi phù hợp; không dựa vào localStorage làm nguồn dữ liệu lâu dài.
- Nếu quyết định triển khai nhiều họ/nhiều người dùng: API xác thực, database quan hệ (PostgreSQL là ứng viên, không phải lựa chọn đã chốt), object storage private, phân quyền theo clan và record/field, audit/migration/backup. Firebase/Supabase/backend tự xây đều cần đánh giá chi phí, hosting, privacy và kỹ năng vận hành.
- Kiểm tra mỗi mutation phía server, kiểm tra tenant trên request đọc/ghi, access token/session an toàn, URL ảnh ngắn hạn, backup có thử phục hồi.
- Chưa cần AI; nếu sau này bổ sung OCR gia phả hoặc trích xuất tư liệu thì chỉ là bản đề xuất có người xác minh, không gửi dữ liệu người thật sang AI dịch vụ thứ ba khi chưa có cơ sở/cho phép phù hợp.

## 8. Roadmap theo cổng chất lượng
Thời gian chưa ước lượng vì thiếu đội ngũ, deadline, ngân sách và mục tiêu triển khai. Thứ tự bên dưới ưu tiên bảo toàn dữ liệu trước phát triển thêm.

| Phase | Mục tiêu | Backlog chính | Điều kiện hoàn thành |
|---|---|---|---|
| 0. Baseline & containment | An toàn và tái lập | Xác nhận dữ liệu mẫu thật hay giả; backup; rà lịch sử & quyền repo; README; lockfile; CI; test fixtures | Không công khai thêm dữ liệu thật; clean install/build/typecheck chạy được ở CI; test smoke |
| 1. Data integrity | MVP ổn định | Schema + migration; storage adapter; atomic import/preview/rollback; validate graph; ID UUID; lỗi storage; regression | Import sai không đổi dữ liệu; cycle/dangling ID bị chặn; update version không mất hồ sơ; restore round-trip |
| 2. Genealogy correctness | Đúng nghiệp vụ | Quan hệ canonical, cạnh cha/mẹ theo loại, unknown/sources, date precision, migration legacy, cây disconnected/multi spouse | Fixture quan hệ phức tạp hiển thị đầy đủ; seed cũ giữ ID/đời/quan hệ; thay đổi có kiểm tra |
| 3. Calendar & UX | Dùng thực tế | Lịch âm, next occurrence, giỗ liên kết, edit event, tìm không dấu, accessible tree/form, mobile, in | Fixture lịch có đối chứng; reminder không sai lịch; mobile/bàn phím hoàn thành luồng; in kiểm tra |
| 4. Multi-user product | Dùng chung có bảo mật | Auth, roles, tenant isolation, DB, API, private media, audit, backup/restore, consent/privacy settings | Kiểm thử quyền đọc/ghi chéo gia tộc thất bại; phục hồi dữ liệu thành công; migration có dry run |
| 5. Expansion | Mở rộng có kiểm chứng | Mời người thân, review thay đổi, GEDCOM import/export, tư liệu nguồn, lịch nhắc, scale benchmark, AI tùy chọn | Chỉ phát hành theo nhu cầu đã xác nhận, mỗi feature có acceptance/test |

### Sprint đầu tiên khuyến nghị
- FGEN-001: Quyết định public/private và seed; nếu thực, thiết lập quy trình xóa/thay seed có xác nhận chủ repo; không force-push tự động.
- FGEN-002: README + lockfile + CI/test runner. Acceptance: clean install theo lockfile, lint/build/unit test xanh trên môi trường hỗ trợ.
- FGEN-003: Schema import, validator unique ID/ref/generation/domain cycle; test JSON malformed/wrong types, event orphan, dupe/cycle; không thay state nếu lỗi.
- FGEN-004: Migration + storage recovery. Acceptance: bản backup cũ được migrate có đối chiếu ID/count; JSON hợp lệ nhưng quota lỗi báo rõ; reset/import có preview/xác nhận; backup/rollback.
- FGEN-005: Safe lineage traversal + fixtures nhiều phối ngẫu, con nuôi/riêng, gia phả rời, cycle; không crash/không mất cạnh bất ngờ.
- FGEN-006: Tách hardcode clan/branch khỏi form và event, không thay đổi look-and-feel chưa được duyệt.

## 9. Test matrix & criteria
| Nhóm test | Trường hợp tối thiểu |
|---|---|
| Data import | Backup round-trip, sai version, duplicate ID, malformed fields, events không phải array, orphan references, payload quá lớn, rollback |
| Quan hệ | Self-parent, ancestor cycle, hai cha/mẹ theo nghiệp vụ, cha ruột/mẹ kế, nhiều phối ngẫu, ly hôn/góa, xóa & undo, node rời, kết hôn giữa nhánh, generation mismatch |
| Calendar | Ngày chưa rõ, năm/tháng thiếu, lịch qua Tết, tháng nhuận, tháng thiếu ngày 30, next occurrence qua năm, giỗ tạo/sửa/xóa đồng nhất |
| UI | Thêm/sửa, tìm không dấu, chọn gốc/đời, focus node ngoài filter, zoom/touch, mobile, dark, screen reader/focus, in A4 |
| Persistence | Refresh, phiên bản mới, storage unavailable/quota, nhiều tab, import fail giữa chừng, export & restore |
| Security (khi có server) | Login/logout, role matrix, đọc/ghi cross-tenant, object access, input validation, rate limits, log/backup permissions |
| Performance | 38 seed, 100, 500, 1.000 hồ sơ synthetic; đo rendering, interaction latency, memory và in trên thiết bị mục tiêu |

Kết quả kiểm tra thực tế ở audit: seed pass các check tham chiếu cơ bản; Node pure-function check trả Can Chi 2026 = Bính Ngọ, ngày 11 = Mười Mốt, ngày 31 được format, hai ngày 1/4 với leap flag khác nhau trả comparison 0. Không chạy test React/UI/build; npm install offline không đủ dependency. Không ghi nhận thời gian benchmark giả định.

## 10. Working agreement cho Project fgen
- GitHub là source of truth mã nguồn; Project fgen là nơi lưu định hướng, quyết định, roadmap và yêu cầu.
- Mỗi task phải nêu baseline commit/branch nếu có, đọc trạng thái mới trước sửa; không coi audit này là trạng thái bất biến.
- Không viết lại toàn bộ app nếu không có quyết định của chủ sản phẩm. Không tự thay nghiệp vụ/seed thực, cấu trúc đời tuyệt đối, quyền riêng tư hay UI đã chốt.
- Mỗi thay đổi nhỏ có acceptance criteria, test, mô tả impact/migration, diff review. Khi dùng AI Studio và Codex song song, kiểm tra branch/commit trước thay và merge có chủ đích.
- Không tự commit/push/merge/deploy hoặc xóa dữ liệu thật nếu chưa được yêu cầu phù hợp. Không đưa secrets hoặc dữ liệu cá nhân vào log/fixtures/công cụ ngoài phạm vi được phép.
- Tách trạng thái từ “đề xuất” → “đã duyệt” → “đang triển khai” → “đã kiểm thử” → “phát hành”. Không đánh dấu done chỉ vì sinh code.

### Các quyết định cần chủ sản phẩm xác nhận
1. FGEN chỉ dành cho dòng họ Quách Hữu hay sản phẩm SaaS nhiều dòng họ?
2. Seed là dữ liệu thật, thử nghiệm, hay hỗn hợp? Repo public có chủ đích không?
3. Mục tiêu phiên bản đầu là local cá nhân, chia sẻ read-only, hay cộng tác nhiều người?
4. Định nghĩa chi/nhánh, dòng chính, người phối ngẫu, loại con và quyền truy cập hồ sơ thế nào?
5. Chính sách ngày giỗ tháng nhuận/thiếu ngày 30, nguồn lịch chuẩn và cách xử lý ngày chưa rõ?
6. Có cần import/export GEDCOM, Excel, in khổ lớn, mobile-first/PWA ngay hay để sau?
7. Có yêu cầu deployment, ngân sách, chọn backend, deadline cụ thể không?

## 11. Nguồn chứng cứ từ baseline
Các link gắn commit cố định để các phiên làm việc sau có thể đối chiếu chính xác.
- [App.tsx — state, persistence, graph traversal, save/import/reset](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/App.tsx#L35-L397)
- [Types — data model](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/types.ts#L6-L92)
- [Seed — dữ liệu mẫu (cần bảo vệ nếu là thật)](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/data/sampleData.ts)
- [Settings — export/import](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/SettingsTab.tsx#L72-L112)
- [Form — candidates và shortcuts](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/MemberFormModal.tsx#L103-L249)
- [Form — save](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/MemberFormModal.tsx#L383-L449)
- [Tree — traversal và chọn root](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/FamilyTreeCanvas.tsx#L131-L271)
- [Tree — render recursively](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/FamilyTreeCanvas.tsx#L1315-L1389)
- [Home — thống kê và sự kiện](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/HomeTab.tsx#L39-L88)
- [Events — lọc và tạo](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/components/EventsList.tsx#L25-L100)
- [Family helpers](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/utils/family.ts)
- [Lunar helpers](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/utils/lunar.ts)
- [Image helpers](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/src/utils/image.ts)
- [Package manifest](https://github.com/QxNam/fgen/blob/f069f4385761f33966c7028652b85dd077bec083/package.json)
- [Commit diff — xóa README, khởi tạo app](https://github.com/QxNam/fgen/commit/f069f4385761f33966c7028652b85dd077bec083)
