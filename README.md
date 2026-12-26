# FGEN

Ứng dụng gia phả Việt Nam. Codebase hiện tại là frontend React + TypeScript + Vite,
dùng dữ liệu mẫu và lưu trạng thái trong trình duyệt (localStorage). Đây là
baseline phát triển; chưa có Supabase, xác thực OTP hay backend multi-tenant.

## Baseline phát triển

- Repository: https://github.com/QxNam/fgen
- Commit nguồn: `f069f4385761f33966c7028652b85dd077bec083` (main).
- Task: FGEN-002.01 — Baseline inventory & reproducible install.
- Package manager: npm; sử dụng `package-lock.json` (lockfileVersion 3).
- Môi trường chuẩn cho baseline: Node.js 24.24.0 và npm 11.21.3.
  Repository hiện chưa khai báo `engines` hay `packageManager` trong
  `package.json`. Các phiên bản khóa của Vite 6.4.6, plugin React 5.2.0
  và Google GenAI 2.32.0 yêu cầu Node tương thích; dùng phiên bản chuẩn
  trên để tránh khác biệt. Không coi các phiên bản Node/npm khác là đã kiểm thử.

## Chạy local

Từ thư mục gốc repository, kiểm tra phiên bản và cài đúng dependency đã khóa:

```sh
node --version
npm --version
npm ci
npm run dev
```

Mở http://localhost:3000. Script mặc định lắng nghe trên `0.0.0.0:3000`;
nếu chỉ muốn truy cập từ máy local, dùng `npm run dev -- --host 127.0.0.1`.

Không cần API key, tài khoản Supabase hay thiết lập database để chạy frontend
baseline. Dữ liệu đang dùng là dữ liệu giả phục vụ phát triển; không đưa dữ liệu
cá nhân thật vào bản demo.

### Biến môi trường

`.env.example` chỉ chứa tên biến và giá trị trống. Không cần tạo `.env`
để chạy local. Nếu có nhu cầu cấu hình môi trường riêng, có thể sao chép mẫu:

```sh
cp .env.example .env
```

| Biến | Trạng thái ở baseline |
| --- | --- |
| `GEMINI_API_KEY` | Tùy chọn; di sản AI Studio, chưa được mã nguồn sử dụng. Không đặt secret vào frontend hay commit vào Git. |
| `APP_URL` | Tùy chọn; di sản AI Studio, chưa được mã nguồn sử dụng. |
| `POSTGRES_DB` | Tùy chọn cho PostgreSQL local trong Docker Compose; mặc định `fgen_dev`. Ứng dụng hiện tại chưa kết nối biến này. |
| `POSTGRES_USER` | Tùy chọn cho PostgreSQL local; mặc định `fgen_dev`. |
| `POSTGRES_PASSWORD` | Bắt buộc khi khởi động container local; đặt mật khẩu chỉ dùng trên máy phát triển trong `.env`, không commit. |
| `DISABLE_HMR` | Tùy chọn; Vite config đọc trực tiếp từ process environment. Khi bằng `true`, tắt HMR và file watching; mặc định không cần dùng. |

Nếu cần tắt HMR trong shell POSIX: `DISABLE_HMR=true npm run dev`.
Biến này phải được cung cấp cho process; chỉ ghi vào `.env` không bảo đảm
Vite config hiện tại đọc được. Không đưa API key thật vào `.env.example`,
không dùng tiền tố `VITE_` cho secret. Các file `.env*` (trừ mẫu)
đã được loại khỏi Git bởi `.gitignore`.

### PostgreSQL local (tùy chọn)

Môi trường PostgreSQL này chỉ phục vụ phát triển và thử kết nối. Nó không được
nối vào frontend hiện tại, không thay Supabase đã xác nhận và không tạo schema
hoặc migration nghiệp vụ. Compose chỉ dùng image `postgres:17` có sẵn tại máy;
`pull_policy: never` ngăn Docker tải image.

1. Sao chép `.env.example` thành `.env` rồi đặt `POSTGRES_PASSWORD` thành một
   mật khẩu local riêng. Không dùng mật khẩu production.
2. Khởi động service và chờ trạng thái healthy:

   ```sh
   docker compose up -d --pull never db
   docker compose ps
   ```

3. Kiểm tra readiness và kết nối SQL:

   ```sh
   docker compose exec -T db sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
   docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT current_database(), current_user;"'
   ```

Compose map PostgreSQL ra `127.0.0.1:5433` (container port `5432`), có
healthcheck và named volume `fgen_postgres_data`. `docker compose down` giữ
volume; `docker compose down -v` xóa dữ liệu database local.

Để xác minh volume giữ dữ liệu, có thể tạo bảng smoke test tạm, restart container,
đọc lại rồi xóa bảng:

```sh
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE TABLE IF NOT EXISTS compose_persistence_smoke (id integer PRIMARY KEY); INSERT INTO compose_persistence_smoke VALUES (1) ON CONFLICT DO NOTHING;"'
docker compose restart db
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT count(*) FROM compose_persistence_smoke; DROP TABLE compose_persistence_smoke;"'
```

Lệnh smoke chỉ tạo/xóa bảng kiểm tra trong database local, không thêm schema
gia phả hay migration vào repository.

## Build và kiểm tra

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

- `npm run typecheck`: kiểm tra TypeScript (`tsc --noEmit`).
- `npm run lint`: alias của typecheck, không phải ESLint.
- `npm test`: Node test runner + tsx, unit và fixture smoke tests.
- `npm run check:secrets`: quét heuristic file Git tracked và file chưa track không bị ignore; cần Git checkout.
- `npm run build`: tạo production bundle trong `dist/`.
- `npm run preview`: xem bản build local (URL do Vite in ra, mặc định cổng 4173).
- `npm run clean`: xóa `dist/` và `server.js`; lệnh dùng shell POSIX.


## Quy tắc dependency

Luôn dùng `npm ci` để cài đặt từ lockfile trong môi trường sạch.
Chỉ khi chủ động thay đổi dependency mới dùng `npm install` hoặc
`npm install --package-lock-only`; review và lưu cả manifest lẫn lockfile
khi có thay đổi liên quan. Không xóa lockfile để khắc phục lỗi cài đặt.
Nếu gặp lỗi registry, kiểm tra cấu hình mạng/proxy được phép trước khi thử lại.

Các task baseline không thay đổi UI, logic gia phả, dữ liệu mẫu hoặc kiến trúc hiện có.


## Quality gate (FGEN-002.02)

Workflow `.github/workflows/ci.yml` chạy trên pull request vào `main`/ `develop` và push
vào `main`/ `develop`, dùng Ubuntu runner, Node/npm theo baseline, npm cache dựa trên
`package-lock.json`, và `npm ci` mỗi run. Check `FGEN CI / verify` chạy
secret check, typecheck, unit/fixture tests và production build; bất kỳ bước
nào trả exit code khác 0 đều làm job thất bại.

Chạy cùng các kiểm tra trên clone local trước khi mở PR:

```sh
npm ci
npm run check:secrets
npm run typecheck
npm test
npm run build
```

Owner cần bật branch protection hoặc ruleset cho `main`, yêu cầu PR và status
check `verify` từ workflow `FGEN CI` (chọn tên check thực tế xuất hiện trên PR),
không cho bypass trái policy. Nếu check fail/pending/missing, không merge;
chỉ merge sau khi các checks bắt buộc thành công. Workflow một mình không
chặn merge; không có thay đổi settings GitHub trong task này.

Secret check chỉ là lớp bảo vệ cơ bản (mẫu credential phổ biến, file .env
tracked và giá trị không trống trong .env.example). Không quét toàn bộ lịch sử
Git, binary hoặc mọi loại secret; không thay thế secret scanning chuyên dụng.
Không log giá trị phát hiện. Không commit credential thật; nếu đã lộ, phải thu hồi.

## Tiếp tục phát triển với VS Code + Codex

Checkout branch develop, chạy npm ci, npm run dev. Đọc
[AGENTS.md](AGENTS.md), [docs/README.md](docs/README.md),
[backlog](docs/development/backlog.md) và [progress](docs/development/progress.md)
trước khi giao task cho Codex. Tài liệu kiến trúc là bản thiết kế mục tiêu,
không đồng nghĩa tính năng backend đã triển khai. Repo public chỉ dùng dữ liệu giả.
