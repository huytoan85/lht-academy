-- ============================================================================
-- TOÀN LÊ ACADEMY - Phase 5: Admin BI, Notifications, System Settings & Audit
-- Migration: 0006_phase5_admin_notifications_settings.sql
-- ============================================================================

-- 1. Extend profiles for Instructor bio/title
alter table public.profiles
  add column if not exists instructor_title text,
  add column if not exists instructor_bio text;

-- 2. Extend audit_logs with result column (immutable: no update/delete policies)
alter table public.audit_logs
  add column if not exists result text not null default 'success';

-- 3. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  target_scope text not null default 'all' check (target_scope in ('all', 'membership_tier', 'course', 'user')),
  target_tier text check (target_tier is null or target_tier in ('FREE', 'BASIC', 'PREMIUM')),
  target_course_id uuid references public.courses(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete cascade,
  link_url text,
  status text not null default 'sent' check (status in ('sent', 'scheduled', 'draft')),
  scheduled_at timestamptz,
  sent_at timestamptz default now(),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notifications_status_sent on public.notifications(status, sent_at desc);

drop trigger if exists trg_notifications_updated_at on public.notifications;
create trigger trg_notifications_updated_at
  before update on public.notifications
  for each row execute function public.set_updated_at();

create table if not exists public.notification_reads (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  unique(notification_id, user_id)
);

-- 4. SYSTEM SETTINGS (Singleton id = 1, non-secret configuration only)
create table if not exists public.system_settings (
  id integer primary key default 1 check (id = 1),
  academy_name text not null default 'TOÀN LÊ ACADEMY',
  logo_url text,
  contact_email text not null default 'lienhe@toanleacademy.vn',
  support_email text not null default 'hotro@toanleacademy.vn',
  contact_phone text not null default '',
  contact_address text not null default 'Đào tạo trực tuyến toàn quốc – Việt Nam',
  learning_policy text not null default 'Học viên được cấp quyền truy cập bài giảng theo gói thành viên hoặc khóa học đã đăng ký hợp lệ.',
  refund_policy text not null default 'Hỗ trợ xem xét hoàn tiền theo chính sách minh bạch khi học viên liên hệ trong thời gian quy định.',
  payment_display_note text not null default 'Thanh toán chuyển khoản VietQR theo đúng mã đơn hàng để được đối soát nhanh chóng.',
  homepage_banner_text text not null default 'HỌC ĐÚNG CÁCH – LÀM CHỦ TƯƠNG LAI',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.system_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists trg_system_settings_updated_at on public.system_settings;
create trigger trg_system_settings_updated_at
  before update on public.system_settings
  for each row execute function public.set_updated_at();

-- 5. RLS POLICIES
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;
alter table public.system_settings enable row level security;

drop policy if exists "notifications_select_scoped_or_admin" on public.notifications;
drop policy if exists "notifications_admin_write" on public.notifications;

create policy "notifications_select_scoped_or_admin" on public.notifications
  for select to authenticated
  using (
    private.is_admin()
    or (
      status = 'sent'
      and (
        target_scope = 'all'
        or (target_scope = 'user' and target_user_id = (select auth.uid()))
        or (
          target_scope = 'course'
          and target_course_id is not null
          and private.has_active_enrollment((select auth.uid()), target_course_id)
        )
        or (
          target_scope = 'membership_tier'
          and target_tier is not null
          and exists (
            select 1
            from public.subscriptions s
            join public.membership_plans mp on mp.id = s.plan_id
            where s.user_id = (select auth.uid())
              and s.status = 'active'
              and (s.expires_at is null or s.expires_at > now())
              and mp.code = target_tier
          )
        )
      )
    )
  );

create policy "notifications_admin_write" on public.notifications
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "notification_reads_own" on public.notification_reads;
create policy "notification_reads_own" on public.notification_reads
  for all to authenticated
  using (user_id = (select auth.uid()) or private.is_admin())
  with check (user_id = (select auth.uid()));

drop policy if exists "system_settings_select_public" on public.system_settings;
drop policy if exists "system_settings_admin_update" on public.system_settings;

create policy "system_settings_select_public" on public.system_settings
  for select to anon, authenticated
  using (true);

create policy "system_settings_admin_update" on public.system_settings
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- 6. GRANTS
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.notification_reads to authenticated;
grant select on public.system_settings to anon, authenticated;
grant update on public.system_settings to authenticated;
