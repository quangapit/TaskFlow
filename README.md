# TaskFlow – Hệ thống quản lý công việc thông minh

TaskFlow là một ứng dụng quản lý dự án và công việc dạng SaaS, gồm landing page, xác thực, dashboard, Kanban kéo thả, lịch deadline, thông báo realtime và trang quản trị. Toàn bộ dữ liệu được lưu trong PostgreSQL 

![Stack](https://img.shields.io/badge/Next.js-16-black) ![React](https://img.shields.io/badge/React-19-149eca) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791) ![Socket.io](https://img.shields.io/badge/Socket.io-4-010101) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8)
![License](https://img.shields.io/badge/License-mit-lightgrey)

---

## 1. Tính năng

### Tài khoản & bảo mật
- Đăng ký, đăng nhập, đăng xuất; mật khẩu mã hoá bcrypt.
- JWT HS256 lưu trong cookie `httpOnly`, `sameSite=lax`, hết hạn sau 7 ngày.
- Quên mật khẩu bằng token dùng một lần (hết hạn 30 phút).
- Phân quyền **Admin / User**; người dùng đầu tiên của hệ thống tự động là Admin.
- Cập nhật hồ sơ, tải ảnh đại diện (PNG/JPG/WebP/GIF) và đổi mật khẩu.
- Gửi email đặt lại mật khẩu và lời mời dự án khi cấu hình SMTP.

### Dự án
- Tạo, chỉnh sửa, xoá dự án; màu nhận diện và deadline.
- Thêm/xoá thành viên bằng email; chủ dự án hoặc Admin quản lý thành viên.
- Tiến độ dự án tính trực tiếp từ trạng thái công việc.
- Tìm kiếm dự án, lọc theo vai trò (quản lý / tham gia).

### Công việc
- CRUD công việc, giao người phụ trách, mức ưu tiên, deadline.
- 4 trạng thái: **Cần làm → Đang làm → Chờ duyệt → Hoàn thành**.
- Kanban board kéo thả, đồng bộ realtime cho các thành viên khác.
- Checklist/subtask trong từng công việc, kèm tiến độ trên thẻ.
- Nhãn (tags) theo dự án: tạo nhãn mới ngay trong form công việc, gắn nhiều nhãn cho task.
- Tệp đính kèm (ảnh, PDF, tài liệu, CSV, ZIP) tối đa 5MB mỗi tệp.
- Bình luận trên công việc, đếm bình luận trên thẻ; hỗ trợ **@email** để nhắc thành viên.
- Activity feed theo dự án: ai đã tạo/chuyển trạng thái/bình luận/thêm thành viên...
- Tìm kiếm và lọc theo ưu tiên, người phụ trách, thời hạn (quá hạn/hôm nay/7 ngày), "việc của tôi".

### Dashboard & lịch
- Thống kê dự án, công việc, hoàn thành, đang làm, quá hạn.
- Biểu đồ hiệu suất 7 ngày, phân bố trạng thái (Recharts).
- Danh sách deadline sắp tới và việc của tôi.
- Lịch tháng theo deadline, điều hướng tháng, xem việc theo ngày.
- Trang **Báo cáo & năng suất**: thống kê theo thành viên, biểu đồ năng suất, xuất CSV, lọc theo dự án và khoảng thời gian.

### Thông báo realtime
- Thông báo khi được giao việc, có bình luận mới, được nhắc đến bằng @email, được thêm vào dự án.
- Nhắc deadline trong vòng 48 giờ (chống trùng lặp 12 giờ).
- Socket.io đẩy thông báo tới đúng người dùng; toast + badge chưa đọc cập nhật ngay.
- Trang thông báo có lọc, đánh dấu đã đọc, đọc tất cả, xoá.

### Giao diện
- Modern SaaS Dashboard, Light/Dark Mode, responsive desktop/tablet/mobile.
- Sidebar, card bo góc, gradient, animation, hover effect.
- Landing page, trang xác thực, 404 và error boundary.

---

## 2. Công nghệ

| Lớp | Công nghệ |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, lucide-react, Recharts |
| Backend | Next.js Route Handlers chạy trên Node.js (custom HTTP server) |
| Realtime | Socket.io 4 (cùng process với Next) |
| Database | PostgreSQL 17 qua Drizzle ORM; PGlite (PostgreSQL WASM) cho chế độ chạy không cần cài đặt |
| Auth | JWT (`jose`), bcryptjs |
| Email | Nodemailer (SMTP, tuỳ chọn) |
| Validation | Zod 4 |

---

## 3. Kiến trúc hệ thống

```
┌──────────────────────────── Trình duyệt ────────────────────────────┐
│  React 19 (Server + Client Components)   Socket.io client           │
└───────────────┬──────────────────────────────────┬──────────────────┘
                │ HTTPS / JSON                      │ WebSocket
┌───────────────▼──────────────────────────────────▼──────────────────┐
│                     Node.js server (server.mjs)                      │
│  ┌─────────────────────────┐      ┌───────────────────────────────┐  │
│  │ Next.js App Router      │      │ Socket.io Server              │  │
│  │ • Server Components     │      │ • Xác thực JWT từ cookie      │  │
│  │ • /api/* Route Handlers │      │ • Room user:<id>              │  │
│  └───────────┬─────────────┘      └───────────────▲───────────────┘  │
│              │ Drizzle ORM                        │ emit             │
│              │                    globalThis.__io │                  │
└──────────────┼────────────────────────────────────┼──────────────────┘
               ▼                                    │
      ┌──────────────────┐                          │
      │ PostgreSQL 17    │  notifications ──────────┘
      │ (hoặc PGlite)    │
      └──────────────────┘
```

**Luồng xác thực**

1. `POST /api/auth/login` kiểm tra email + bcrypt, ký JWT chứa `sub = userId`.
2. JWT được ghi vào cookie `tf_token` (httpOnly). Mọi request API đọc cookie, xác thực chữ ký rồi truy vấn user hiện tại trong DB.
3. Layout `(app)` chặn người chưa đăng nhập và chuyển về `/login`.
4. Socket.io dùng chung cookie để xác thực handshake và join room riêng của user.

**Realtime**

- Route Handler ghi thông báo vào DB, sau đó emit `notification` tới room `user:<id>`.
- Khi công việc thay đổi, emit `task:changed` tới tất cả thành viên dự án; board tự tải lại.
- Nhắc deadline được kiểm tra lazily khi layout/danh sách thông báo được tải (không cần cron), đảm bảo hoạt động cả khi chỉ có một process.

**Tệp tải lên & email**

- Ảnh đại diện và tệp đính kèm lưu tại `./.data/uploads` với tên ngẫu nhiên; phục vụ qua `/api/files/[name]` có kiểm tra đăng nhập và quyền truy cập dự án.
- Nếu cấu hình SMTP, hệ thống gửi email đặt lại mật khẩu và lời mời dự án. Không cấu hình SMTP, ứng dụng vẫn hoạt động: link reset hiển thị ở chế độ dev, lời mời vẫn có thông báo trong app.

**Chế độ database**

- Nếu `DATABASE_URL` trống: dùng **PGlite** – PostgreSQL biên dịch sang WASM, lưu tại `./.data`. Đây là PostgreSQL thật, cùng schema, cùng câu lệnh SQL; phù hợp chạy thử/zero-setup.
- Nếu có `DATABASE_URL`: kết nối PostgreSQL thật qua `pg`. Migration được áp dụng tự động ở lần truy cập DB đầu tiên.

---

## 4. Cài đặt nhanh (không cần cài PostgreSQL)

Yêu cầu: **Node.js 20+** (đã kiểm thử với Node 22) và npm.

```bash
npm install

# Tạo file môi trường
cp .env.example .env.local
# Windows PowerShell: Copy-Item .env.example .env.local

# Sinh JWT secret và dán vào JWT_SECRET trong .env.local
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# (Tuỳ chọn) Nạp dữ liệu demo
npm run seed

npm run dev
```

Mở <http://localhost:3000>.

> `npm run dev` chạy `server.mjs` – vừa phục vụ Next.js vừa chạy Socket.io trên cùng cổng. Không dùng `next dev` trực tiếp vì sẽ mất realtime.

**Tài khoản seed**

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Admin | `admin@taskflow.app` | `Admin@12345` |
| User | `demo@taskflow.app` | `Demo@12345` |

Nếu chưa chạy seed, hãy đăng ký tài khoản đầu tiên – tài khoản này tự động có quyền Admin.

**Reset dữ liệu local:** dừng server, xoá thư mục `.data`, chạy lại `npm run seed`.

> PGlite chỉ cho phép một process mở file DB tại một thời điểm. Hãy dừng server trước khi chạy `npm run seed` / `npm run db:migrate` ở chế độ không có `DATABASE_URL`.

---

## 5. Dùng PostgreSQL thật

### Cách A – Docker (nhanh nhất)

```bash
docker compose up -d db
```

Thêm vào `.env.local`:

```env
DATABASE_URL=postgres://taskflow:taskflow@localhost:5432/taskflow
```

Sau đó:

```bash
npm run db:migrate   # áp dụng migration (app cũng tự áp dụng khi khởi động)
npm run seed         # tuỳ chọn
npm run dev
```

### Cách B – PostgreSQL có sẵn

```env
DATABASE_URL=postgres://user:password@localhost:5432/taskflow
```

Tạo database `taskflow`, sau đó chạy `npm run db:migrate` và `npm run seed`.

### Migration

Schema nằm tại `src/db/schema.ts`. Sau khi sửa schema:

```bash
npm run db:generate   # sinh SQL mới trong ./drizzle
npm run db:migrate    # áp dụng
```

---

## 6. Scripts

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy Next + Socket.io ở chế độ development (cổng 3000) |
| `npm run build` | Build production |
| `npm start` | Chạy production bằng `server.mjs` |
| `npm run seed` | Nạp dữ liệu demo (idempotent) |
| `npm run db:generate` | Sinh migration từ Drizzle schema |
| `npm run db:migrate` | Áp dụng migration |
| `npm run typecheck` | Kiểm tra TypeScript |

---

## 7. Cấu trúc thư mục

```
├── server.mjs                 # HTTP server: Next.js + Socket.io + xác thực socket
├── drizzle/                   # SQL migrations
├── src/
│   ├── app/
│   │   ├── page.tsx           # Landing page
│   │   ├── login|register|forgot-password|reset-password/
│   │   ├── (app)/             # Khu vực yêu cầu đăng nhập + sidebar
│   │   │   ├── dashboard/
│   │   │   ├── projects/[id]/
│   │   │   ├── reports/
│   │   │   ├── calendar/
│   │   │   ├── notifications/
│   │   │   ├── profile/
│   │   │   └── admin/
│   │   └── api/               # REST API (Route Handlers)
│   ├── components/            # UI, shell, dashboard, kanban, reports, form, realtime...
│   ├── db/                    # schema, kết nối DB, seed, migrate
│   └── lib/                   # auth, data, reports, email, uploads, activity, validation...
├── .data/                     # PGlite database + tệp tải lên (tự sinh, không commit)
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## 8. Thiết kế database (ERD)

```mermaid
erDiagram
  USERS ||--o{ PROJECTS : owns
  USERS ||--o{ PROJECT_MEMBERS : joins
  USERS ||--o{ TASKS : assigned
  USERS ||--o{ COMMENTS : writes
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ PASSWORD_RESETS : requests
  USERS ||--o{ ATTACHMENTS : uploads
  USERS ||--o{ ACTIVITIES : performs

  PROJECTS ||--o{ PROJECT_MEMBERS : has
  PROJECTS ||--o{ TASKS : contains
  PROJECTS ||--o{ TAGS : defines
  PROJECTS ||--o{ ACTIVITIES : logs
  TASKS ||--o{ COMMENTS : has
  TASKS ||--o{ CHECKLIST_ITEMS : has
  TASKS ||--o{ ATTACHMENTS : has
  TASKS ||--o{ TASK_TAGS : tagged
  TAGS ||--o{ TASK_TAGS : used

  USERS {
    uuid id PK
    text name
    text email UK
    text password_hash
    enum role "admin|user"
    text avatar_url
    timestamptz created_at
  }
  PASSWORD_RESETS {
    uuid id PK
    uuid user_id FK
    text token_hash
    timestamptz expires_at
    timestamptz used_at
    timestamptz created_at
  }
  PROJECTS {
    uuid id PK
    text name
    text description
    text color
    uuid owner_id FK
    date deadline
    timestamptz created_at
    timestamptz updated_at
  }
  PROJECT_MEMBERS {
    uuid project_id PK,FK
    uuid user_id PK,FK
    enum role "owner|member"
    timestamptz created_at
  }
  TASKS {
    uuid id PK
    uuid project_id FK
    text title
    text description
    enum status "todo|in_progress|review|done"
    enum priority "low|medium|high|urgent"
    uuid assignee_id FK
    uuid created_by_id FK
    date due_date
    timestamptz completed_at
    timestamptz created_at
    timestamptz updated_at
  }
  COMMENTS {
    uuid id PK
    uuid task_id FK
    uuid user_id FK
    text body
    timestamptz created_at
  }
  NOTIFICATIONS {
    uuid id PK
    uuid user_id FK
    enum type "assigned|comment|deadline|project|system|mention"
    text title
    text body
    text link
    timestamptz read_at
    timestamptz created_at
  }
  TAGS {
    uuid id PK
    uuid project_id FK
    text name
    text color
    timestamptz created_at
  }
  TASK_TAGS {
    uuid task_id PK,FK
    uuid tag_id PK,FK
  }
  CHECKLIST_ITEMS {
    uuid id PK
    uuid task_id FK
    text title
    boolean done
    timestamptz created_at
  }
  ATTACHMENTS {
    uuid id PK
    uuid task_id FK
    uuid user_id FK
    text filename
    text stored_name UK
    text mime_type
    integer size
    timestamptz created_at
  }
  ACTIVITIES {
    uuid id PK
    uuid project_id FK
    uuid user_id FK
    text type
    text message
    timestamptz created_at
  }
```

**Ghi chú thiết kế**

- `project_members` và `task_tags` dùng khoá chính kép; chủ dự án luôn được thêm với role `owner`.
- Xoá dự án cascade sang thành viên, công việc, bình luận, checklist, tệp, nhãn và activity; xoá user cascade dữ liệu liên quan, riêng `tasks.assignee_id` và `activities.user_id` được đặt `NULL`.
- Tệp vật lý được xoá khỏi `.data/uploads` khi xoá tệp đính kèm, công việc hoặc dự án.
- Index: `tasks(project_id, status)`, `tasks(assignee_id)`, `tasks(due_date)`, `notifications(user_id, read_at)`, `project_members(user_id)`, `activities(project_id, created_at)`, `attachments(task_id)`, `checklist_items(task_id)`.
- Tiến độ dự án, checklist và số tệp/bình luận không lưu trữ mà tính từ dữ liệu con để tránh lệch.

---

## 9. API

Tất cả endpoint (trừ auth/health) yêu cầu cookie đăng nhập. Lỗi trả về dạng `{ "error": "..." }`.

### Auth
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| POST | `/api/auth/register` | Đăng ký; user đầu tiên là admin |
| POST | `/api/auth/login` | Đăng nhập, set cookie JWT |
| POST | `/api/auth/logout` | Xoá cookie |
| GET | `/api/auth/me` | User hiện tại |
| POST | `/api/auth/forgot-password` | Tạo token reset; gửi email nếu có SMTP, trả link khi dev |
| POST | `/api/auth/reset-password` | Đặt lại mật khẩu bằng token |

### Projects
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| GET | `/api/projects?search=` | Dự án của tôi (admin: tất cả) |
| POST | `/api/projects` | Tạo dự án |
| GET | `/api/projects/:id` | Chi tiết + tasks + members + tags + activity |
| PATCH | `/api/projects/:id` | Sửa (owner/admin) |
| DELETE | `/api/projects/:id` | Xoá (owner/admin), dọn tệp đính kèm |
| POST | `/api/projects/:id/members` | Thêm thành viên bằng email + gửi email mời |
| DELETE | `/api/projects/:id/members/:userId` | Xoá thành viên, bỏ giao việc của họ |
| GET | `/api/projects/:id/activity` | Activity feed của dự án |
| POST | `/api/projects/:id/tags` | Tạo nhãn cho dự án |
| DELETE | `/api/projects/:id/tags/:tagId` | Xoá nhãn |

### Tasks
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| GET | `/api/tasks?from=&to=&projectId=&status=&priority=&assigneeId=&search=` | Tìm/lọc công việc |
| POST | `/api/tasks` | Tạo công việc |
| GET | `/api/tasks/:id` | Chi tiết + bình luận + checklist + tệp |
| PATCH | `/api/tasks/:id` | Cập nhật (trạng thái, nhãn, người phụ trách...) |
| DELETE | `/api/tasks/:id` | Xoá, dọn tệp đính kèm |
| GET/POST | `/api/tasks/:id/comments` | Đọc/viết bình luận; hỗ trợ @email |
| POST | `/api/tasks/:id/checklist` | Thêm mục checklist |
| PATCH/DELETE | `/api/tasks/:id/checklist/:itemId` | Sửa/xoá mục checklist |
| POST | `/api/tasks/:id/attachments` | Tải tệp đính kèm (multipart) |
| DELETE | `/api/attachments/:id` | Xoá tệp đính kèm |

### Khác
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| GET | `/api/dashboard` | Thống kê + dữ liệu biểu đồ |
| GET | `/api/reports?from=&to=&projectId=` | Báo cáo năng suất theo thành viên |
| GET | `/api/reports/export?from=&to=&projectId=` | Xuất báo cáo CSV |
| GET | `/api/files/:name` | Tải ảnh/tệp (yêu cầu đăng nhập + quyền) |
| GET | `/api/notifications` | Danh sách + số chưa đọc |
| PATCH/DELETE | `/api/notifications/:id` | Đọc / xoá thông báo |
| POST | `/api/notifications/read-all` | Đọc tất cả |
| PATCH | `/api/profile` | Cập nhật hồ sơ |
| POST | `/api/profile/avatar` | Tải ảnh đại diện (multipart) |
| POST | `/api/profile/password` | Đổi mật khẩu |
| GET | `/api/admin/users` | Tổng quan người dùng (admin) |
| PATCH | `/api/admin/users/:id` | Đổi vai trò (admin, không tự hạ quyền) |
| GET | `/api/health` | Health check + kiểm tra DB |

---

## 10. Phân quyền

| Hành động | User | Chủ dự án | Admin |
| --- | --- | --- | --- |
| Xem dự án | Nếu là thành viên | ✓ | ✓ |
| Sửa/xoá dự án, quản lý thành viên | — | ✓ | ✓ |
| Tạo/sửa/xoá công việc, bình luận | Thành viên dự án | ✓ | ✓ |
| Quản lý người dùng, cấp/hạ quyền | — | — | ✓ |

Admin không thể tự hạ quyền mình để tránh khoá hệ thống.

---

## 11. Kiểm thử

Đã thực hiện:

- `npx tsc --noEmit` – pass.
- `npm run build` – build production thành công (47 route).
- **25 kiểm tra API end-to-end** bằng script tạm: đăng nhập, tạo dự án, thêm thành viên, tạo/sửa/xoá công việc, bình luận, thông báo giao việc & bình luận, đổi trạng thái + `completedAt`, chặn thành viên sửa dự án (403), chặn người ngoài xem dự án (404), đăng ký, quên/đặt lại mật khẩu, cấp quyền admin, chặn non-admin gọi API admin (403), chặn truy cập chưa đăng nhập (401), xoá dự án.
- **13 kiểm tra mở rộng**: tạo nhãn + gắn nhãn vào task, checklist thêm/toggle + đếm tiến độ, upload tải và tải xuống tệp, chặn tải tệp khi chưa đăng nhập (401), @mention tạo đúng thông báo `mention`, activity feed ghi nhận hành động, API báo cáo + xuất CSV, upload avatar và truy xuất ảnh, lọc task nâng cao theo trạng thái.
- **Kiểm tra realtime**: socket có cookie kết nối thành công, nhận `notification` khi được giao việc, nhận `task:changed` khi board thay đổi, socket không có cookie bị từ chối.
- Kiểm tra render SSR tất cả trang với tài khoản demo (dashboard, projects, project detail, reports, calendar, notifications, profile) và redirect `/admin` với user thường; các khối checklist, tệp đính kèm, nhãn, activity feed hiển thị đúng.

Kiểm thử thủ công nhanh:

1. Đăng nhập `demo@taskflow.app`.
2. Mở dự án seed, kéo một thẻ sang cột khác.
3. Mở tab ẩn danh, đăng nhập `admin@taskflow.app`, mở cùng dự án để thấy board đồng bộ.
4. Giao việc cho demo từ tài khoản admin → tab demo nhận toast ngay.
5. Thêm bình luận có `@admin@taskflow.app` → admin nhận thông báo nhắc đến.
6. Mở một task, thêm checklist, tải tệp, xem activity feed bên dưới Kanban.
7. Mở **Báo cáo**, đổi khoảng thời gian và bấm **Xuất CSV**.

---

## 12. Triển khai

### Yêu cầu
- Một Node.js host chạy lâu dài (Render, Railway, Fly.io, VPS, Docker…) vì Socket.io cần WebSocket.
- PostgreSQL managed (Neon, Supabase, RDS…) hoặc container Postgres.
- **Không deploy lên Vercel serverless** nếu giữ Socket.io/PGlite: serverless không giữ kết nối WebSocket và filesystem tạm.

### Biến môi trường production

```env
DATABASE_URL=postgres://user:password@host:5432/taskflow
JWT_SECRET=<chuỗi ngẫu nhiên 64+ ký tự>
APP_URL=https://taskflow.example.com
NODE_ENV=production
PORT=3000
SHOW_RESET_LINK=false

# Tuỳ chọn: gửi email thật
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=no-reply@example.com
SMTP_PASS=********
SMTP_FROM=TaskFlow <no-reply@example.com>
```

`APP_URL` bắt đầu bằng `https://` sẽ bật cookie `Secure`.

### Cách A – Docker Compose

```bash
export JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
export APP_URL=https://taskflow.example.com
docker compose up -d --build
```

Nạp seed (tuỳ chọn, chạy từ máy host trỏ vào Postgres đã publish cổng 5432):

```bash
DATABASE_URL=postgres://taskflow:taskflow@localhost:5432/taskflow npm run seed
```

Kiểm tra: `curl https://taskflow.example.com/api/health`.

### Cách B – Node host / VPS

```bash
npm ci
npm run build
npm start
```

- Health check: `GET /api/health`.
- Reverse proxy (Nginx) cần forward WebSocket:

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

- Chạy nền bằng `pm2 start server.mjs --name taskflow` hoặc systemd.
- Migration tự chạy khi app khởi động; có thể chạy trước bằng `npm run db:migrate`.
- **Quan trọng:** volume `.data` phải được giữ lại (ảnh đại diện + tệp đính kèm). Với Docker đã có volume `taskflow-uploads`; với VPS, backup thư mục `./.data/uploads`.

### Quy trình deploy khuyến nghị
1. Tạo PostgreSQL, lấy `DATABASE_URL`.
2. Set `JWT_SECRET`, `APP_URL`, `DATABASE_URL` (và `SMTP_*` nếu muốn gửi email) trên host.
3. Build & start.
4. Chạy seed nếu muốn tài khoản demo (nhớ đổi mật khẩu).
5. Kiểm tra `/api/health`, đăng nhập, tạo thử dự án, kiểm tra toast realtime.

---

## 13. Bảo mật & giới hạn đã biết

Đã có:
- Validate toàn bộ input bằng Zod; kiểm tra quyền ở mọi API.
- Mật khẩu bcrypt (10 rounds), không trả `password_hash` ra client.
- JWT httpOnly, kiểm tra chữ ký + user tồn tại trong DB mỗi request.
- Token reset mật khẩu lưu dưới dạng SHA-256, dùng một lần, hết hạn 30 phút; endpoint quên mật khẩu không tiết lộ email có tồn tại hay không.
- Chặn tự hạ quyền admin; kiểm tra thành viên dự án trước khi thao tác task.

Giới hạn (nên bổ sung khi lên production thật):
- **Email là tuỳ chọn**: nếu chưa cấu hình SMTP, link reset chỉ hiện ở dev/`SHOW_RESET_LINK=true` và lời mời dự án chỉ có thông báo trong app.
- **Tệp lưu trên filesystem local** (`.data/uploads`), chưa có virus scan, chưa phải S3/Cloudinary. Cần volume bền vững khi deploy.
- **Chưa có rate limiting** cho login/forgot-password/upload. Nên giới hạn ở reverse proxy hoặc Redis.
- **Chưa thu hồi JWT** khi đổi mật khẩu/đăng xuất thiết bị khác; token còn hiệu lực tới khi hết hạn. Có thể thêm `token_version`.
- **Chưa xác thực email** khi đăng ký.
- **Báo cáo lọc theo ngày tạo công việc** (không phải ngày hoàn thành) để phản ánh khối lượng trong kỳ.
- **Socket.io chạy một instance**: nếu scale nhiều instance cần Redis adapter và sticky session.
- **Nhắc deadline là lazy** (kích hoạt khi có người mở app), không phải cron độc lập. Với hệ thống lớn nên tách worker + queue.
- PGlite phù hợp dev/demo; production dùng PostgreSQL thật.

---

## 14. Hướng mở rộng

- Chuyển tệp sang S3/Cloudinary + virus scan, giới hạn dung lượng theo gói.
- Redis adapter cho Socket.io + rate limiting.
- Email digest deadline hàng ngày, thông báo qua push/Slack.
- Báo cáo nâng cao: lọc theo ngày hoàn thành, so sánh kỳ trước, export PDF.
- Unit test (Vitest) + E2E (Playwright) và CI/CD.
- Audit log chi tiết, phân quyền theo vai trò trong dự án (viewer/editor).

---

## 15. Ghi chú thiết kế UI

- Font Inter (hỗ trợ tiếng Việt), tông indigo → violet, nền sáng/tối riêng.
- Dark mode lưu trong `localStorage` (`taskflow-theme`), chống nhấp nháy bằng script inline trong `<head>`.
- Kanban dùng HTML5 Drag & Drop (không thêm thư viện); trên thiết bị cảm ứng có thể đổi trạng thái trong drawer chi tiết công việc.
- Mọi thao tác phá huỷ (xoá dự án, công việc) đều có modal xác nhận.
- Empty state, skeleton/spinner, thông báo lỗi inline ở tất cả form.

---

Made with care for teams that like clarity.
