# TOÀN LÊ ACADEMY (TOAN LE ACADEMY)

> **HỌC ĐÚNG CÁCH – LÀM CHỦ TƯƠNG LAI**  
> Nền tảng đào tạo trực tuyến chuyên sâu về **Trí tuệ nhân tạo (AI)**, **Sáng tạo nội dung (Media)**, **Tài chính cá nhân (Finance)** và **Bảo hiểm (Insurance)**.

## 1. Công nghệ sử dụng

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 (Premium Digital Academy UI System)
- **Forms & Validation:** React Hook Form + Zod
- **Database, Auth & Storage:** Supabase (PostgreSQL, Row Level Security, Auth, Storage)
- **Hosting:** Vercel + GitHub

## 2. Cấu trúc thư mục

```text
├── docs/
│   └── ARCHITECTURE.md
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql
│       └── 0002_phase2_auth_profiles_rbac.sql
├── src/
│   ├── middleware.ts            # Bảo vệ route theo session & role (admin, instructor, student)
│   ├── app/
│   │   ├── page.tsx             # Trang chủ
│   │   ├── gioi-thieu/          # Giới thiệu giảng viên Lê Huy Toàn & học viện
│   │   ├── hoc-vien/[slug]/     # 4 Học viện chuyên đề
│   │   ├── khoa-hoc/            # Thư viện khóa học + Chi tiết khóa học [slug]
│   │   ├── register/            # Đăng ký tài khoản (Supabase Auth + Zod)
│   │   ├── login/               # Đăng nhập & điều hướng theo role
│   │   ├── forgot-password/     # Quên mật khẩu
│   │   ├── reset-password/      # Đặt lại mật khẩu mới
│   │   ├── auth/callback/       # Xử lý xác minh email & recovery token
│   │   ├── profile/             # Hồ sơ cá nhân & Upload avatar
│   │   ├── dashboard/           # Student Dashboard
│   │   ├── instructor/          # Instructor Dashboard
│   │   └── admin/               # Admin Dashboard (Quản lý tài khoản & Phân quyền)
│   ├── components/
│   │   ├── admin/               # Bảng quản trị người dùng & phân quyền
│   │   ├── auth/                # Form hồ sơ cá nhân
│   │   ├── courses/             # CourseCard & Bộ lọc khóa học
│   │   └── layout/              # SiteHeader & SiteFooter
│   └── lib/
│       ├── auth/                # Types, Server guards, Server Actions
│       ├── data/                # Dữ liệu 4 học viện & catalog
│       └── supabase/            # Browser & Server Supabase SSR clients
├── .env.example
└── package.json
```

## 3. Hướng dẫn kết nối Supabase (Phase 2)

1. **Tạo Supabase Project** trên [supabase.com](https://supabase.com).
2. **Lấy Project URL và Publishable / Anon Key** trong **Project Settings → API** và điền vào `.env.local`:
   ```env
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```
3. **Chạy Migration SQL:** Mở **SQL Editor** trên Supabase Dashboard và chạy `supabase/migrations/0002_phase2_auth_profiles_rbac.sql` để tạo bảng `profiles`, `audit_logs`, bucket `avatars`, triggers và RLS policies.
4. **Cấu hình Redirect URLs:** Trong **Authentication → URL Configuration**, đặt Site URL (`http://localhost:3000` hoặc domain Vercel) và thêm Redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://your-domain.vercel.app/auth/callback`
5. **Email Verification:** Bật **Confirm email** trong **Authentication → Providers → Email**.

## 4. Cấu hình biến môi trường trên Vercel

Khi deploy lên Vercel:
- Thêm `NEXT_PUBLIC_SUPABASE_URL`
- Thêm `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Thêm `NEXT_PUBLIC_APP_URL` (domain production của bạn)
- Tuyệt đối không gắn `NEXT_PUBLIC_` cho `SUPABASE_SERVICE_ROLE_KEY`.

## 5. Hướng dẫn vận hành LMS (Phase 3)

### A. Supabase Storage
Migration `0003_phase3_lms_core.sql` tự động tạo 2 bucket:
- `course-thumbnails` (Public, giới hạn 5MB, chỉ `admin`/`instructor` upload).
- `course-materials` (Private, giới hạn 25MB cho PDF/PPTX/DOCX/ZIP, học viên tải qua `/api/lms/resources/[lessonId]` với Signed URL 60 giây).

### B. Tích hợp Video Provider (YouTube, Google Drive, Mux, Bunny, Cloudflare Stream)
- **YouTube & Google Drive (`/admin/courses/[courseId]/content`):** Dán URL YouTube (thường hoặc Shorts) hoặc Google Drive vào **Video LMS Studio**. Hệ thống tự nhận diện nguồn video, kiểm tra nhúng trước khi lưu và phát trực tiếp trong phòng học `/learn/[courseId]`.
- **Lưu ý bảo mật:** YouTube Unlisted và Google Drive link-sharing không thể ngăn hoàn toàn việc chia sẻ link nếu người xem tự sao chép từ trình duyệt. Với nội dung trả phí cần bảo mật cao hơn, hệ thống hỗ trợ sẵn `mux`, `bunny_stream` và `cloudflare_stream` (cấu hình `BUNNY_STREAM_CDN_HOST` hoặc `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`).
- Video trả phí được bảo vệ bởi RLS và API `/api/lms/video/[lessonId]`: không trả về `video_url` cho client nếu học viên chưa được cấp quyền.

### C. Tạo khóa học đầu tiên & Cấp quyền học viên
1. Đăng nhập bằng tài khoản `admin` → truy cập `/admin/courses` → **Tạo khóa học mới**.
2. Mở **Course Studio** để upload thumbnail, thêm chương/bài học (kéo thả để sắp xếp), đánh dấu bài học thử (`is_preview`) và chuyển trạng thái sang **Đã xuất bản (`published`)**.
3. Với khóa học **Miễn phí (`free`)**: học viên có thể tự bấm **Đăng ký học miễn phí** tại `/courses/[slug]`.
4. Với khóa học **Trả phí (`paid`)**: Admin nhập email học viên ở mục **Học viên đã đăng ký** trong Course Studio để cấp quyền học (`admin_grant`).

## 6. Tích hợp Thanh toán & Gói thành viên (Phase 4)

### A. Cấu hình VietQR (Chuyển khoản ngân hàng)
Điền trong `.env.local` và Vercel Environment Variables:
- `VIETQR_BANK_BIN` (VD: `970436` cho Vietcombank)
- `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_NAME`
- Khi học viên tạo đơn hàng, hệ thống tạo mã đơn duy nhất (`TLA-YYYYMMDD-XXXX`) và ảnh QR. Học viên có thể gửi thông báo đã chuyển khoản, nhưng quyền học **chỉ được cấp** khi Admin xác nhận giao dịch trong `/admin/memberships` hoặc qua Webhook hợp lệ.

### B. Cấu hình PayOS / VNPay & Webhook
1. Đăng ký tài khoản merchant tại **PayOS** (`my.payos.vn`) hoặc **VNPay** (`sandbox.vnpayment.vn`).
2. Cấu hình biến môi trường server-only (`PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` hoặc `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, và `SUPABASE_SERVICE_ROLE_KEY`).
3. Trỏ Webhook URL về:
   - PayOS: `https://your-domain.com/api/payments/webhook/payos`
   - VNPay IPN: `https://your-domain.com/api/payments/webhook/vnpay`
4. Endpoint kiểm tra chữ ký HMAC-SHA256 / HMAC-SHA512, kiểm tra số tiền, chống replay qua bảng `payment_events` (`event_id` unique) và tự động cấp quyền.

### C. Kiểm thử Sandbox
- Không bật cổng thanh toán thật khi chưa cấu hình credentials và kiểm thử sandbox.
- Nếu chưa cấu hình credentials PayOS/VNPay, các cổng này tự động ở trạng thái chưa kích hoạt trên `/checkout` và webhook trả về `503`.

## 7. Admin Dashboard & Quản trị kinh doanh (Phase 5)

Hệ thống quản trị trung tâm tại `/admin` (chỉ tài khoản `admin` mới được truy cập, riêng `/admin/courses` cho phép `instructor` quản lý khóa được phân công):
- `/admin`: Tổng quan 10 chỉ số KPI thực tế, bộ lọc thời gian và biểu đồ Recharts.
- `/admin/students`: Tìm kiếm, lọc, xem chi tiết, khóa/mở tài khoản, cấp/thu hồi quyền học, xuất CSV.
- `/admin/instructors`: Danh sách giảng viên, phân quyền `instructor`, cập nhật tiểu sử, gán khóa học.
- `/admin/courses`: Danh sách khóa học kèm số học viên đăng ký và doanh thu thực tế.
- `/admin/finance`: Doanh thu gộp, hoàn tiền, doanh thu thực nhận (`paid`), biểu đồ theo tháng/danh mục, bảng giao dịch và xuất CSV.
- `/admin/memberships`: Quản lý gói `FREE`/`BASIC`/`PREMIUM`, gói sắp hết hạn, duyệt/hoàn tiền đơn hàng.
- `/admin/coupons`: Tạo và quản lý mã giảm giá.
- `/admin/learning-analytics`: Tỷ lệ hoàn thành, khóa học phổ biến, bài học bỏ dở cao, tiến độ học viên, xuất CSV.
- `/admin/notifications`: Gửi/lên lịch thông báo toàn hệ thống hoặc theo gói/khóa học.
- `/admin/settings`: Cấu hình thông tin học viện (không chứa secret keys) và tra cứu Audit Log bất biến.

## 8. Cài đặt & Kiểm thử Local

```bash
npm install
npm run typecheck
npm run build
npm run start
```

## 6. Lộ trình triển khai

- [x] **Phase 1 (Foundation):** Kiến trúc, Design System, Trang chủ, Giới thiệu, 4 Học viện, Thư viện & Chi tiết khóa học.
- [x] **Phase 2 (Authentication & RBAC):** Đăng ký, Đăng nhập, Quên/Đặt lại mật khẩu, Hồ sơ cá nhân, Middleware, Student/Instructor/Admin Dashboards, PostgreSQL `profiles` + `audit_logs` + RLS.
- [ ] **Phase 3 (LMS Core):** Video hosting bảo mật, bài giảng, tài liệu PDF, tiến độ học tập, quiz & chứng nhận.
- [ ] **Phase 4 (Business & Payments):** Đơn hàng, chuyển khoản ngân hàng, duyệt thanh toán, cấp quyền tự động.
- [ ] **Phase 5 (Admin & Instructor LMS):** Quản trị khóa học, doanh thu, mã giảm giá.
- [ ] **Phase 6 (Testing & Deployment):** Kiểm thử toàn diện & Deploy Production trên Vercel.
