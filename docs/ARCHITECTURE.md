# Kiến trúc hệ thống — TOÀN LÊ ACADEMY

> **Thương hiệu:** TOÀN LÊ ACADEMY (TOAN LE ACADEMY)  
> **Slogan:** HỌC ĐÚNG CÁCH – LÀM CHỦ TƯƠNG LAI  
> **Định vị:** Học viện đào tạo trực tuyến chuyên sâu về Trí tuệ nhân tạo (AI), Sáng tạo nội dung (Media), Tài chính (Finance) và Bảo hiểm (Insurance).

---

## 1. Tổng quan kiến trúc công nghệ

```
[ Browser / Mobile / Tablet ]
           │ HTTPS
           ▼
[ Next.js App Router (Vercel) ]
  ├── Server Components (RSC): SEO, Catalog, Academy Pages
  ├── Server Actions & Route Handlers: Auth, Orders, Admin Mutations, Signed Video URLs
  └── Zod Validation + React Hook Form: Client & Server Input Validation
           │
           ├──────────────────────────────────┐
           ▼                                  ▼
[ Supabase Platform ]               [ Video Hosting Chuyên Dụng ]
  ├── Supabase Auth (JWT + SSR)       (Cloudflare Stream / Bunny Stream / Mux)
  ├── PostgreSQL + RLS (19+ bảng)     ├── HLS Adaptive Streaming
  └── Supabase Storage (PDF/Tài liệu) └── Signed Playback Tokens (No GitHub storage)
```

### Nguyên tắc bảo mật cốt lõi
1. **Server-first Authorization:** Mọi kiểm tra quyền (`ADMIN`, `INSTRUCTOR`, `STUDENT`) và quyền truy cập bài học (`entitlements`) được thực hiện trên server (Server Components / Route Handlers / PostgreSQL RLS). Không bao giờ tin tưởng dữ liệu phân quyền từ client.
2. **Không lộ Secret Keys:** `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDFLARE_STREAM_API_TOKEN`, `BUNNY_STREAM_API_KEY` chỉ nằm ở biến môi trường server, tuyệt đối không gắn tiền tố `NEXT_PUBLIC_`.
3. **PostgreSQL Row Level Security (RLS):** Bật RLS cho toàn bộ bảng trong `public`. Học viên chỉ đọc/ghi dữ liệu của chính mình (`auth.uid() = user_id`), không thể tự nâng `role_id` lên `ADMIN`, không thể đọc đơn hàng hay tiến độ của học viên khác.

---

## 2. Bốn Học Viện Chuyên Đề

| Mã | Tên học viện | Trọng tâm đào tạo |
| --- | --- | --- |
| `01` | **AI ACADEMY** | ChatGPT thực chiến, Google Gemini, Google Workspace AI, AI Agent, Tự động hóa công việc, AI doanh nghiệp, Xây dựng trợ lý AI |
| `02` | **MEDIA ACADEMY** | Sáng tạo nội dung bằng AI, Tạo ảnh bằng AI, Sản xuất video AI, CapCut, Xây dựng thương hiệu cá nhân, Marketing & Truyền thông |
| `03` | **FINANCE ACADEMY** | Tài chính cá nhân, Quản lý thu nhập & chi tiêu, Hoạch định tài chính, Quản lý tài sản, Kiến thức đầu tư cơ bản |
| `04` | **INSURANCE ACADEMY** | Kiến thức bảo hiểm nhân thọ, Phân tích nhu cầu khách hàng, Kỹ năng tư vấn, Xử lý từ chối, Chăm sóc khách hàng, AI trong bảo hiểm |

---

## 3. Mô hình Entitlement (Quyền truy cập độc lập thanh toán)

Hệ thống tách biệt **Phương thức thanh toán** (`orders`, `payments`) khỏi **Quyền truy cập nội dung** (`enrollments`, `memberships`):

- **FREE:** Tài khoản đăng ký miễn phí -> học các khóa học `access_level = 'free'`, tải tài liệu miễn phí, nhận thông báo khóa mới.
- **BASIC (Membership):** Kích hoạt qua `memberships` với gói `BASIC` -> truy cập toàn bộ khóa học thuộc gói `basic` + `free`, xem video, tải tài liệu được cấp quyền, theo dõi tiến độ.
- **PREMIUM (Membership):** Kích hoạt qua `memberships` với gói `PREMIUM` -> truy cập toàn bộ thư viện khóa học `premium`, `basic`, `free`, làm bài kiểm tra (`quizzes`), nhận chứng nhận (`certificates`).
- **Mua lẻ từng khóa học:** Kích hoạt qua `enrollments` cho từng `course_id` cụ thể (`source = 'purchase' | 'admin_grant'`), không phụ thuộc người dùng có mua gói thành viên hay không.

Hàm kiểm tra quyền truy cập bài giảng trên server hợp nhất cả 3 nguồn:
1. Bài học mở xem thử (`lessons.is_preview = true`) hoặc khóa học miễn phí (`courses.is_free = true`).
2. Học viên có `enrollments` đang `active` cho `course_id` đó.
3. Học viên có `memberships` đang `active` và chưa hết hạn có `tier` đáp ứng `courses.required_tier`.

---

## 4. Kiến trúc Video & Tài liệu

- **Video bài giảng:** Không lưu file video lớn trong GitHub. Metadata (`video_provider`, `video_asset_id`, `duration_seconds`) lưu trong bảng `lessons`. Khi học viên đủ quyền mở bài học, Server Action / Route Handler gọi API của nhà cung cấp (Cloudflare Stream / Bunny Stream / Mux) để cấp **Signed URL / Signed Token** có thời hạn ngắn (TTL).
- **Tài liệu PDF / Đính kèm:** Lưu trong Supabase Storage bucket private (`course-resources`), chỉ cấp Signed Download URL khi server xác nhận học viên có entitlement hợp lệ.

---

## 5. Luồng Thanh toán Chuyển khoản & Sẵn sàng Cổng Thanh toán VN

1. Học viên chọn khóa học lẻ hoặc gói thành viên -> Hệ thống tạo bản ghi `orders` (mã đơn `TLA-YYYYMMDD-XXXX`, trạng thái `pending`).
2. Hiển thị thông tin chuyển khoản ngân hàng + nội dung chuyển khoản chuẩn hóa theo mã đơn.
3. Học viên bấm **Gửi xác nhận thanh toán** (kèm mã tham chiếu / ảnh chứng từ tải lên Supabase Storage) -> tạo/cập nhật `payments` trạng thái `submitted`.
4. Admin kiểm tra giao dịch thực tế trong Admin Dashboard -> bấm **Xác nhận thanh toán**.
5. Hệ thống cập nhật `payments.status = 'verified'`, `orders.status = 'paid'` và **tự động cấp quyền** (`enrollments` hoặc `memberships`) trong cùng transaction.
6. *Mở rộng tương lai:* Chỉ cần thêm Webhook Route Handler (`/api/webhooks/payment`) cho SePay / VNPay / MoMo gọi cùng service cấp quyền mà không phải sửa bảng `enrollments`/`memberships`.

---

## 6. Lộ trình triển khai 6 Phase

- **Phase 1 (Hiện tại): Foundation** — Kiến trúc, Database Migration SQL, Design System, Trang chủ, Giới thiệu, 4 Học viện, Thư viện & Chi tiết khóa học, Auth UI.
- **Phase 2: Authentication & Student Shell** — Kết nối Supabase thực tế, Đăng ký/Đăng nhập/Quên & Đặt lại mật khẩu, Middleware bảo vệ route, Dashboard học viên.
- **Phase 3: LMS Core** — Trình phát video bảo mật, Chương & Bài học, Tài liệu PDF, Tiến độ học tập, Bài kiểm tra & Chứng nhận.
- **Phase 4: Business & Payments** — Mua khóa học lẻ, Đăng ký gói Membership, Mã giảm giá, Đơn hàng & Xác nhận chuyển khoản ngân hàng.
- **Phase 5: Admin & Instructor Dashboard** — Quản trị khóa học, học viên, đơn hàng, duyệt thanh toán, cấp/thu hồi quyền, báo cáo doanh thu.
- **Phase 6: Testing & Production Deployment** — Kiểm thử phân quyền/RLS, kiểm thử responsive & Core Web Vitals, deploy Vercel + GitHub + Domain.
