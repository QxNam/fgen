# FGEN-006.01 — Remove clan hardcodes

**Ngày:** 26/12/2026 (GMT+7)  
**Backlog:** P1 · 3 SP · depends FGEN-002.02  
**Repository:** https://github.com/QxNam/fgen  
**Baseline:** f069f4385761f33966c7028652b85dd077bec083 + local patches FGEN-002.01 and FGEN-002.02.  
**Status:** Implemented locally / pending owner review and integration.

## 1. Scope

Tách các default nghiệp vụ dòng họ khỏi form thành viên, event và nội dung
hiển thị liên quan; giữ nguyên dữ liệu giả demo và tương thích với config cũ.
Không chuyển kiến trúc backend, không thực hiện tenant isolation hay data
migration, không triển khai task data validation, không thay CSS/tree engine.
Không commit/push/merge/deploy hoặc chỉnh GitHub settings.

## 2. Thiết kế

Thêm optional fields vào ClanConfig (không bắt buộc migration đối với bản sao lưu cũ):

```ts
interface ClanMemberDefaults {
  lastName?: string;
  middleName?: string;
  branch?: string;
  initialGeneration?: number;
}
// ClanConfig additions
memberDefaults?: ClanMemberDefaults;
defaultEventLocation?: string;
```

| Default | Rule |
| --- | --- |
| Họ/tên đệm | Chỉ dùng giá trị cấu hình tường minh của gia tộc hiện tại; nếu chưa cấu hình, để trống. Không suy luận từ clanName. |
| Tên chính | Luôn nhập tay; không tự đặt tên. Ghép tên đầy đủ bỏ khoảng trắng dư nếu họ/tên đệm trống. |
| Chi/ngành | Cấu hình hiện tại, có thể rỗng. Shortcut quan hệ giữ branch của thành viên được liên kết theo behavior cũ. |
| Generation | Giữ behavior hiện tại: max generation hợp lệ của members đang có; nếu rỗng, dùng initialGeneration 1–99, fallback 1. Shortcut con/phối ngẫu tiếp tục kế thừa parent generation+1/cùng generation. |
| Phối ngẫu | Họ và tên đệm trống kể cả khi gia tộc có default; không đoán họ của phối ngẫu. |
| Event location | Địa điểm người dùng nhập ưu tiên; nếu trống, defaultEventLocation. Nếu field chưa tồn tại (legacy), lấy ancestorOrigin của chính config đó. Giá trị cấu hình chuỗi rỗng tắt fallback. |
| Đổi tên gia tộc qua Settings | Xóa các draft default tên/chi/đời/địa điểm cũ, người dùng có thể nhập lại. Không sửa các hồ sơ đã tồn tại hoặc nội dung mô tả gia tộc. |
| Demo | 38 người, 7 thế hệ, seed riêng; mới mở form trên seed vẫn Quách / Hữu / Dòng chính / 24, venue giữ nguyên. Đời khởi đầu config demo 18 nếu danh sách trống. |

Tách hàm thuần trong src/utils/clanDefaults.ts và cấp active ClanConfig từ App
vào MemberFormModal / EventsList / MemberDrawer. Settings bổ sung nhóm cấu hình
tùy chọn (5 input). Home quote dùng nhãn trung tính không gán lời huấn giả cho
dòng họ bất kỳ; drawer watermark đọc cấu hình; loại bỏ placeholder riêng địa danh
và tên họ cũ. Print/tree logic không đổi. Reset demo có cảnh báo rõ ràng rằng
sẽ thay toàn bộ dữ liệu bằng seed demo, không phải mặc định của tenant hiện tại.

Giữ nguyên storage version quach_huu_18_24_v2 trong sampleData để không làm mất
dữ liệu lưu trước đó. Legacy config khớp chính xác 5 field gốc của demo và
chưa có memberDefaults được bổ sung mặc định demo; config khác tuyệt đối không
tự nhận các giá trị demo. Explicit empty config không bị ghi đè. Không tự sửa
các member/event đã lưu; không đổi global localStorage key trong task này.

## 3. Thay đổi

| Path | Nội dung |
| --- | --- |
| src/types.ts | ClanMemberDefaults và optional defaults config |
| src/utils/clanDefaults.ts | Pure helpers member defaults, location, watermark, full name |
| src/data/sampleData.ts | Seed defaults, storage version, legacy demo compatibility |
| src/App.tsx | Wire config, restore legacy demo đúng điều kiện, neutral tree title |
| src/components/MemberFormModal.tsx | Config-aware add defaults, optional names, shortcut bảo toàn |
| src/components/EventsList.tsx | Config-aware event location và placeholder |
| src/components/MemberDrawer.tsx | Watermark theo config |
| src/components/HomeTab.tsx | Attribution trung tính |
| src/components/SettingsTab.tsx | Cấu hình editable, reset draft defaults khi đổi tên, thông báo demo rõ |
| tests/clanDefaults.test.ts | 8 unit tests mới |

10 files changed, 235 insertions, 33 deletions. Source search không còn literal
Quách / quach / Nam Định / Xuân Trường / Hành Thiện / Cát Tường ngoài demo.
Mảng INITIAL_MEMBERS và INITIAL_EVENTS byte-identical. Package manifest,
package-lock.json, CSS source, FamilyTreeCanvas.tsx và các file ngoài scope
byte-identical với baseline local. Không thêm dependency.

## 4. Verification

Node v24.24.0 / npm 11.21.3 / Chromium 158.0.8127.0 / Playwright 1.62.1.

| Command | Result |
| --- | --- |
| npm test | PASS 16/16, 8 new and 8 prior |
| npm run typecheck | PASS exit 0 |
| npm run lint | PASS exit 0 (typecheck alias, trước edge-case bổ sung; final typecheck cũng PASS) |
| npm run build | PASS exit 0, Vite 6.4.6, 2087 modules, 3.97s |
| npm run check:secrets | PASS 30 files, temporary Git checkout |
| git apply --check + git apply | PASS, verified original + .01 + .02 + .006.01 full tree |
| Browser smoke | Independent synthetic A/B and original demo seed, disposable browser contexts |

Production bundle warning >500 kB (existing debt), npm http-proxy warning.
No full npm audit, remote CI, physical mobile or full regression suite run.
Browser automation tested desktop, specific scope form/event/settings; mobile
baseline findings in FGEN-002.03 unchanged and not intentionally fixed.

## 5. UI smoke assertions

- A: no initial members, defaults MauA / DemA / Chi A / generation 3; save/reload
  member, default Venue A and explicit venue override persisted.
- B: 1 member at generation 9, defaults MauB / DemB / Chi B / generation 9
  (initial generation 7 only applies to empty clan); save/reload member,
  default Venue B and override; spouse shortcut blank surname/middle, branch
  and generation inherited from the existing member.
- Demo: fresh storage 38 members, original defaults, event location.
- A rename: clear default names/branch/location; optional name save without
  invented surname and without leading spaces; empty event location persists.
- No JavaScript page errors on targeted flows. Synthetic data confined to disposable
  browser localStorage; not written to repo.

### Acceptance criteria

| AC | Status |
| --- | --- |
| Config A/B không lẫn defaults; loại hardcode nghiệp vụ form/event | PASS unit + browser |
| UI seed gốc giữ tương thích | PASS fresh seed UI, unit legacy demo, 38 records unchanged |

## 6. Handoff

Incremental patch SHA-256:
5b9d55d0482434c2cc3caa0a48cdf9d63cbcfd2d28863c989449f0501bc20667

Apply after FGEN-002.01 and FGEN-002.02; FGEN-002.03 is reference-only.
On a clean clone of baseline:

```sh
git apply /path/to/FGEN-002.01.patch
git apply /path/to/FGEN-002.02.patch
git apply --check /path/to/FGEN-006.01.patch
git apply /path/to/FGEN-006.01.patch
npm ci
npm run typecheck
npm test
npm run check:secrets
npm run build
```

Skip preceding patches if already applied. Optional browser verification:
start npm run preview -- --host 127.0.0.1 --port 4173 --strictPort and run
FGEN-006.01_UI_Smoke.cjs with an external Playwright runtime; use
PLAYWRIGHT_MODULE or CHROMIUM_EXECUTABLE_PATH as needed. No FGEN dependency added.
The delivered browser script is standalone, not part of CI; do not run against
production data.

Next suggested task from Sprint 1: FGEN-003.01 (Runtime legacy schema & validation).
Backlog unchanged; mark Done only after owner review/integration.

## 7. Final browser log

```text
Chromium 158.0.8127.0
PASS member defaults Fixture A {"last":"MauA","middle":"DemA","branch":"Chi A","generation":3}
PASS saved and reloaded member Fixture A
PASS event Synthetic default event location Venue A
PASS event Synthetic override event location Explicit venue Fixture A
PASS event persistence Fixture A
PASS rename clears defaults; blank names and event location persist without old-clan fallback
PASS no JavaScript page errors Fixture A
PASS member defaults Fixture B {"last":"MauB","middle":"DemB","branch":"Chi B","generation":9}
PASS saved and reloaded member Fixture B
PASS spouse blank surname/middle; inherited generation and branch
PASS event Synthetic default event location Venue B
PASS event Synthetic override event location Explicit venue Fixture B
PASS event persistence Fixture B
PASS no JavaScript page errors Fixture B
PASS member defaults demo seed {"last":"Quách","middle":"Hữu","branch":"Dòng chính","generation":24}
PASS event Synthetic default event location Từ Đường Dòng Họ Quách Hữu
PASS event persistence demo seed
PASS no JavaScript page errors demo seed
PASS all 3 independent UI scenarios

```
