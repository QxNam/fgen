# FGEN-002.03 — Baseline UI regression references

**Ngày:** 26/12/2026 (GMT+7)  
**Backlog:** P1 · 2 SP · Depends FGEN-002.02  
**Trạng thái:** Baseline captured · known mobile failures · pending owner review  
**Repository:** https://github.com/QxNam/fgen  
**Baseline source:** f069f4385761f33966c7028652b85dd077bec083 + local patches FGEN-002.01, FGEN-002.02.

## 1. Mục tiêu và môi trường

Ghi lại hành vi hiện tại trước refactor SaaS. Đây là regression reference của
codebase hiện hành, không phải xác nhận UI hoàn hảo hoặc test E2E toàn diện.
Không thay mã nguồn, CSS, nghiệp vụ, package.json, lockfile, CI hay dữ liệu mẫu.
Đối chiếu toàn bộ working tree với baseline sau 2 patch trước: khớp từng tệp.

- Linux, Node 24.24.0, npm 11.21.3, Vite 6.4.6.
- Production build: npm run build exit 0, 4.39s.
- Local preview: http://127.0.0.1:4173.
- Playwright 1.62.1, Chromium 158.0.8127.0 (runtime độc lập @sparticuz/chromium@158.0.1).
- Desktop 1440×900; mobile emulation 390×844, touch enabled, DPR 1.
- Locale vi-VN, timezone Asia/Ho_Chi_Minh.
- 38 thành viên mẫu, 7 thế hệ (18–24), 0 sự kiện tự tạo. Mỗi layout dùng browser context riêng.
- Kiểm thử tăng lên 39 thành viên và 1 sự kiện bằng dữ liệu synthetic; reload xác nhận persistence, event được xóa. Không dùng dữ liệu người dùng thật, không ghi ra repository.
- Chromium có sẵn của hệ thống không tồn tại binary; cài Chrome Headless Shell qua Playwright bị HTTP 403. Runtime browser thay thế qua npm được đặt ngoài repository, không thêm dependency FGEN.
- Google Fonts không tải được (net::ERR_EMPTY_RESPONSE, 12 requests thất bại trong lần chạy đầu), screenshot dùng font fallback. Không dùng font này làm pixel-perfect chuẩn cho môi trường mạng khác.

## 2. Kết quả kiểm thử

Lần đầu: **23/34** checks pass; 11 fail (bao gồm timeout screenshot và chain fail).
Recheck: 6 nhóm độc lập, 4 pass, 2 fail; retest loại trừ các timeout tạm thời và
xác nhận 2 lỗi mobile. Sau đối chiếu kết quả ban đầu với recheck: **31/34 smoke
checks đạt**, desktop 17/17, mobile 14/17. Đây là tổng hợp assertion chức năng; visual fit
mobile vẫn bị lỗi dù nút đổi hướng và zoom thực thi. Không có JS pageerror lần đầu
hoặc trong recheck. 24 diagnostics lần đầu gồm 12 request-failed và 12 console errors
tương ứng Google Fonts.

| Luồng | Hành vi mong đợi / baseline | Desktop | Mobile |
| --- | --- | --- | --- |
| Home | 38 người, 0 custom event | PASS | PASS retest |
| Cây dọc | Render cây, điều hướng, fit | PASS | Render PASS; fit cắt biên |
| Cây ngang | Toggle orientation; fit toàn bộ | PASS | Toggle PASS; fit cắt biên nghiêm trọng |
| Zoom +/− | Scale tăng rồi giảm | PASS 18→32→18% | PASS 18→32→18% |
| Chọn thành viên từ cây | Drawer đúng g18_sung | PASS retest cả ngang/dọc | Dọc PASS; ngang FAIL sau fit |
| Print A4 | Preview, In Ngay dispatch | PASS | Preview mở; nút In Ngay FAIL |
| Thoát print | Quay lại cây | PASS | FAIL lần đầu; không retest độc lập do không thể click In Ngay |
| Dark mode | Toggle root dark + lưu localStorage | PASS retest | PASS retest |
| Theme persistence | Reload giữ theme | PASS | PASS retest |
| Danh sách/tìm kiếm | 1 kết quả với tên fixture | PASS retest | PASS |
| Drawer | Mở đúng thành viên, mã g18_sung | PASS retest | PASS |
| Edit modal | Điền sẵn, cancel không ghi dữ liệu | PASS retest | PASS |
| Add member | 38→39 và reload giữ lại | PASS | PASS |
| Event ban đầu | 0 sự kiện tự tạo | PASS | PASS |
| Add event | 0→1, reload giữ lại | PASS | PASS |
| Delete event | 1→0 | PASS | PASS |
| Settings | Hiển thị cấu hình gia tộc | PASS | PASS |

Print chỉ xác minh preview và dispatch window.print qua stub để không mở hộp
thoại máy in; chưa tạo PDF hay kiểm tra khổ giấy thực tế. Mobile là emulation
Chromium, không phải thiết bị vật lý hoặc Safari. Không kiểm tra toàn diện pan,
pinch, ảnh upload, keyboard/a11y, cross-browser, localStorage quota hay hiệu năng.

## 3. Baseline defects — không sửa trong task này

### FGEN-BASE-UI-01 — Mobile tree fit / root outside viewport
**Priority đề xuất:** P1. **Status:** Reproduced.
- Viewport 390×844, fixture 38, cây dọc: click Toàn cảnh, scale tối thiểu 18%;
  một phần thẻ thành viên bị cắt ở hai biên. Cây ngang: chỉ vài thẻ nằm mép trái;
  phần lớn canvas trắng. Root nằm x=-190, y=551, width=17, height=6, không có hit-test;
  click hết 6s với "element is outside of the viewport".
- Expected: Toàn cảnh phải fit đủ cây hoặc có cơ chế focus/pan rõ ràng cho root;
  chọn node visible mở drawer. Actual: toggle và zoom hoạt động, nhưng fit và root
  selection ngang lỗi. Dọc selection thành công (x=128).
- Evidence: mobile-02-tree-vertical.png, mobile-03-tree-horizontal.png,
  mobile-recheck-horizontal.png, mobile-recheck-tree-select-failure.png;
  recheck-results.json group tree-select.
- Hypothesis (cần xác minh): clamp scale >=0.18 cộng phép tính fit/translation
  không phù hợp viewport nhỏ; không khẳng định root cause trước khi sửa.

### FGEN-BASE-UI-02 — Print preview mobile overflow, controls inaccessible
**Priority đề xuất:** P1. **Status:** Reproduced.
- Vào cây → Chế độ in A4 ở 390×844. Heading preview hiện nhưng phần hướng dẫn bị
  cắt, nút In Ngay/Thoát không xuất hiện trong screenshot. DOM khi đo cho thấy
  innerWidth=1160, button In Ngay x=990, Thoát x=1086. Playwright click In Ngay
  hết 6s do phần mô tả intercept pointer events; lần đầu Thoát cũng timeout.
- Expected: preview có controls accessible hoặc chặn print trên mobile với thông
  báo rõ, luôn có đường thoát. Actual: bị overflow; không điều khiển được trong test.
- Evidence: mobile-recheck-print.png, mobile-recheck-print-failure.png,
  recheck-results.json group print; desktop-07-print-preview.png là reference desktop.
- Không khẳng định đã in thực tế hay kiểm thử máy in.

### FGEN-BASE-UI-03 — External font unavailable trong sandbox
**Status:** Environment limitation, không phải regression xác nhận.
Google Fonts request thất bại; UI vẫn chạy với fallback. Cần pin/host font nếu
muốn visual regression pixels ổn định; không chỉnh nguồn trong task này.

### Quan sát về usability (không phải bug đã xác minh)
Desktop fit thu các node nhỏ (root title cao khoảng 3–4px ở fit ngang/dọc);
đọc cần zoom. Mobile cũng có touch targets nhỏ ở fit. Cần cân nhắc ở giai đoạn UI.

## 4. Screenshot reference index

File ZIP chứa 38 PNG chụp trực tiếp từ browser (bao gồm retest và failure evidence),
kèm scripts và kết quả JSON. Mỗi file được mở/verify bằng Pillow, dimensions đúng
1440×900 hoặc 390×844. Một số recheck screenshot chụp ở thời điểm animation
drawer/modal đang chạy; không coi đó là final-state pixel golden. Ưu tiên các
ảnh first-run có animations disabled và ảnh recheck sau khi cây ổn định.
Không mô phỏng hoặc tạo ảnh thay cho app thật.

| Màn hình | Desktop | Mobile |
| --- | --- | --- |
| Home | desktop-01-home.png | mobile-recheck-home.png |
| Cây dọc | desktop-02-tree-vertical.png | mobile-02-tree-vertical.png |
| Cây ngang | desktop-03-tree-horizontal.png | mobile-03-tree-horizontal.png |
| Zoom in/out | desktop-04-tree-zoom-in.png / 05-tree-zoom-out.png | mobile-04-tree-zoom-in.png / 05-tree-zoom-out.png |
| Drawer từ tree | desktop-recheck-tree-drawer.png | mobile-recheck-tree-drawer.png |
| Dark | desktop-recheck-dark.png | mobile-recheck-dark.png |
| Danh sách | desktop-recheck-list.png | mobile-09-list-search.png |
| Drawer từ list | desktop-recheck-drawer.png | mobile-10-list-drawer.png |
| Edit modal | desktop-recheck-edit-form.png | mobile-11-edit-form.png |
| Add modal | desktop-12-add-form.png | mobile-12-add-form.png |
| Event | desktop-13-events.png, 14-event-form.png, 15-event-added.png | mobile-13-events.png, 14-event-form.png, 15-event-added.png |
| Print | desktop-07-print-preview.png | mobile-recheck-print.png (failure) |
| Settings | desktop-16-settings.png | mobile-16-settings.png |

## 5. Reproduce

Áp dụng FGEN-002.01 + FGEN-002.02 trên clone sạch rồi npm ci và npm run build.
Khởi động preview: npm run preview -- --host 127.0.0.1 --port 4173 --strictPort.
Giải nén bundle ra ngoài repository. Cài Playwright riêng tại thư mục bundle và
tải Chromium chuẩn bằng npm install playwright; npx playwright install chromium.
Chạy node smoke.cjs và node recheck.cjs (script không yêu cầu sửa FGEN).
Có thể dùng CHROMIUM_EXECUTABLE_PATH để chỉ định Chrome/Chromium local, hoặc
PLAYWRIGHT_MODULE nếu Playwright được cài ở nơi khác, SPARTICUZ_PACKAGE_JSON
cho runtime đã dùng ở đây. Không chạy với dữ liệu production.

Điều kiện future regression: test pass đang có phải tiếp tục pass; 2 lỗi đã
baseline phải có ticket riêng và được sửa trước khi coi mobile UX release-ready.
Không dùng số pixel tuyệt đối giữa các máy khi font, browser, viewport khác.
Đối chiếu hành vi và screenshot trong cùng điều kiện.

## 6. Acceptance criteria

- [x] Tree ngang/dọc, zoom, drawer, form, event, dark, print ghi baseline desktop/mobile.
- [x] Screenshot thật, không claim khi không chạy được; các ảnh timeout ghi rõ
  và đã bổ sung evidence bằng recheck.
- [x] Browser smoke desktop/mobile, ghi lỗi thực tế.
- [x] Không thay UI/nghiệp vụ; working tree byte-identical với .01+.02.
- [ ] Hai mobile defects chưa fix (đúng scope task này); physical print chưa kiểm thử.

Đề xuất FGEN-002.03 = Implemented / pending owner review; không coi 2 bug là
task chưa thực hiện do task chỉ ghi nhận baseline. Không commit/push/merge/deploy,
không đặt trạng thái backlog tự ý. Remote CI FGEN-002.02 vẫn pending integration.

Logs và raw evidence trong FGEN-002.03_UI_Baseline.zip.
