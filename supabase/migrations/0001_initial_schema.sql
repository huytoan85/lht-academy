-- ============================================================================
-- TOÀN LÊ ACADEMY - Initial PostgreSQL Schema & Row Level Security (RLS)
-- Migration: 0001_initial_schema.sql
-- ============================================================================
-- Security notes:
-- 1. Never use `user_metadata` in RLS or authorization logic (user-editable).
-- 2. Never use deprecated `auth.role()`; use `TO authenticated` / `TO anon`.
-- 3. Every table in `public` has RLS enabled.
-- 4. Users cannot self-elevate `profiles.role_id` to ADMIN or INSTRUCTOR.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Non-exposed schema for internal security helper functions
create schema if not exists private;

-- Generic updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. ROLES & PROFILES
-- ============================================================================

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('ADMIN', 'INSTRUCTOR', 'STUDENT')),
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.roles (code, name, description) values
  ('ADMIN', 'Quản trị viên', 'Toàn quyền quản trị hệ thống, nội dung, học viên và thanh toán'),
  ('INSTRUCTOR', 'Giảng viên', 'Quản lý nội dung các khóa học được phân công'),
  ('STUDENT', 'Học viên', 'Học tập, theo dõi tiến độ và quản lý tài khoản cá nhân')
on conflict (code) do nothing;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text,
  avatar_url text,
  bio text,
  role_id uuid not null references public.roles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_id on public.profiles(role_id);
create index if not exists idx_profiles_email on public.profiles(email);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Helper functions inside `private` schema (not exposed to Data API)
create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.code
  from public.profiles p
  join public.roles r on r.id = p.role_id
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(private.current_user_role() = 'ADMIN', false);
$$;

create or replace function private.is_instructor_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(private.current_user_role() in ('ADMIN', 'INSTRUCTOR'), false);
$$;

-- Prevent non-admin users from modifying their own role_id or is_active
create or replace function private.guard_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not private.is_admin() then
    if new.role_id is distinct from old.role_id then
      raise exception 'Không có quyền thay đổi vai trò tài khoản.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Không có quyền thay đổi trạng thái kích hoạt.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_guard_profile_sensitive_columns
  before update on public.profiles
  for each row execute function private.guard_profile_sensitive_columns();

-- Auto-create STUDENT profile when a new auth user signs up
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  student_role_id uuid;
begin
  select id into student_role_id from public.roles where code = 'STUDENT' limit 1;
  insert into public.profiles (id, email, full_name, role_id)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    student_role_id
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ============================================================================
-- 2. CATEGORIES & COURSES
-- ============================================================================

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  code text not null,
  name text not null,
  short_description text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.handle_updated_at();

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  instructor_id uuid references public.profiles(id) on delete set null,
  slug text not null unique,
  title text not null,
  subtitle text,
  description text not null,
  thumbnail_url text,
  level text not null default 'Cơ bản' check (level in ('Cơ bản', 'Trung cấp', 'Nâng cao')),
  required_tier text not null default 'free' check (required_tier in ('free', 'basic', 'premium')),
  is_free boolean not null default false,
  price_vnd integer not null default 0 check (price_vnd >= 0),
  original_price_vnd integer check (original_price_vnd is null or original_price_vnd >= 0),
  duration_minutes integer not null default 0,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_courses_category_id on public.courses(category_id);
create index if not exists idx_courses_instructor_id on public.courses(instructor_id);
create index if not exists idx_courses_published on public.courses(is_published, is_featured);

create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.handle_updated_at();

create table if not exists public.course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_course_sections_course_id on public.course_sections(course_id, sort_order);

create trigger trg_course_sections_updated_at
  before update on public.course_sections
  for each row execute function public.handle_updated_at();

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid not null references public.course_sections(id) on delete cascade,
  title text not null,
  slug text not null,
  content_markdown text,
  video_provider text check (video_provider in ('cloudflare_stream', 'bunny_stream', 'mux', 'external')),
  video_asset_id text,
  duration_seconds integer not null default 0,
  is_preview boolean not null default false,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id, slug)
);

create index if not exists idx_lessons_course_section on public.lessons(course_id, section_id, sort_order);

create trigger trg_lessons_updated_at
  before update on public.lessons
  for each row execute function public.handle_updated_at();

create table if not exists public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  title text not null,
  file_path text not null,
  file_type text not null default 'pdf',
  file_size_bytes bigint,
  is_free_preview boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lesson_resources_lesson_id on public.lesson_resources(lesson_id);

create trigger trg_lesson_resources_updated_at
  before update on public.lesson_resources
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. MEMBERSHIP PLANS, ENTITLEMENTS, ORDERS & PAYMENTS
-- ============================================================================

create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('FREE', 'BASIC', 'PREMIUM')),
  name text not null,
  description text,
  price_vnd integer not null default 0 check (price_vnd >= 0),
  billing_cycle text not null default 'lifetime' check (billing_cycle in ('monthly', 'yearly', 'lifetime')),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_membership_plans_updated_at
  before update on public.membership_plans
  for each row execute function public.handle_updated_at();

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_memberships_user_status on public.memberships(user_id, status);

create trigger trg_memberships_updated_at
  before update on public.memberships
  for each row execute function public.handle_updated_at();

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  source text not null default 'purchase' check (source in ('free', 'purchase', 'membership', 'admin_grant')),
  status text not null default 'active' check (status in ('active', 'revoked', 'expired')),
  enrolled_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, course_id)
);

create index if not exists idx_enrollments_user_course on public.enrollments(user_id, course_id, status);

create trigger trg_enrollments_updated_at
  before update on public.enrollments
  for each row execute function public.handle_updated_at();

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  max_uses integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.handle_updated_at();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('course', 'membership')),
  course_id uuid references public.courses(id) on delete set null,
  plan_id uuid references public.membership_plans(id) on delete set null,
  coupon_id uuid references public.coupons(id) on delete set null,
  subtotal_vnd integer not null check (subtotal_vnd >= 0),
  discount_vnd integer not null default 0 check (discount_vnd >= 0),
  total_vnd integer not null check (total_vnd >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'refunded')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  method text not null default 'bank_transfer' check (method in ('bank_transfer', 'vnpay', 'momo', 'sepay')),
  amount_vnd integer not null check (amount_vnd >= 0),
  transaction_reference text,
  proof_image_path text,
  status text not null default 'submitted' check (status in ('submitted', 'verified', 'rejected')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_payments_user_id on public.payments(user_id);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 4. PROGRESS, QUIZZES, CERTIFICATES, REVIEWS, NOTIFICATIONS
-- ============================================================================

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  is_completed boolean not null default false,
  watched_seconds integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, lesson_id)
);

create index if not exists idx_lesson_progress_user_course on public.lesson_progress(user_id, course_id);

create trigger trg_lesson_progress_updated_at
  before update on public.lesson_progress
  for each row execute function public.handle_updated_at();

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  title text not null,
  description text,
  passing_score integer not null default 70 check (passing_score between 1 and 100),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_quizzes_course_id on public.quizzes(course_id);

create trigger trg_quizzes_updated_at
  before update on public.quizzes
  for each row execute function public.handle_updated_at();

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_text text not null,
  options jsonb not null,
  correct_option_index integer not null,
  explanation text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_quiz_questions_quiz_id on public.quiz_questions(quiz_id, sort_order);

create trigger trg_quiz_questions_updated_at
  before update on public.quiz_questions
  for each row execute function public.handle_updated_at();

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score integer not null default 0,
  passed boolean not null default false,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_user_quiz on public.quiz_attempts(user_id, quiz_id);

create trigger trg_quiz_attempts_updated_at
  before update on public.quiz_attempts
  for each row execute function public.handle_updated_at();

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, course_id)
);

create index if not exists idx_certificates_user_id on public.certificates(user_id);

create trigger trg_certificates_updated_at
  before update on public.certificates
  for each row execute function public.handle_updated_at();

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id, user_id)
);

create index if not exists idx_reviews_course_approved on public.reviews(course_id, is_approved);

create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.handle_updated_at();

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read on public.notifications(user_id, is_read, created_at desc);

create trigger trg_notifications_updated_at
  before update on public.notifications
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. ENTITLEMENT HELPER FUNCTION (IN PRIVATE SCHEMA)
-- ============================================================================

create or replace function private.has_course_access(p_user_id uuid, p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course_id
      and c.is_published = true
      and (
        c.is_free = true
        or c.required_tier = 'free'
        or exists (
          select 1 from public.enrollments e
          where e.user_id = p_user_id
            and e.course_id = c.id
            and e.status = 'active'
            and (e.expires_at is null or e.expires_at > now())
        )
        or exists (
          select 1
          from public.memberships m
          join public.membership_plans mp on mp.id = m.plan_id
          where m.user_id = p_user_id
            and m.status = 'active'
            and (m.expires_at is null or m.expires_at > now())
            and (
              (mp.code = 'PREMIUM')
              or (mp.code = 'BASIC' and c.required_tier in ('free', 'basic'))
            )
        )
      )
  );
$$;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.courses enable row level security;
alter table public.course_sections enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_resources enable row level security;
alter table public.membership_plans enable row level security;
alter table public.memberships enable row level security;
alter table public.enrollments enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.certificates enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;

-- ROLES: authenticated can read role names; only ADMIN modifies
create policy "roles_select_authenticated" on public.roles
  for select to authenticated using (true);

create policy "roles_admin_all" on public.roles
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- PROFILES: user reads/updates own profile; ADMIN reads/updates all
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id or private.is_admin());

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or private.is_admin())
  with check ((select auth.uid()) = id or private.is_admin());

-- CATEGORIES & MEMBERSHIP PLANS: public catalog readable by anon & authenticated
create policy "categories_select_public" on public.categories
  for select to anon, authenticated using (is_active = true or private.is_admin());

create policy "categories_admin_all" on public.categories
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "membership_plans_select_public" on public.membership_plans
  for select to anon, authenticated using (is_active = true or private.is_admin());

create policy "membership_plans_admin_all" on public.membership_plans
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- COURSES & SECTIONS: published courses readable publicly; instructors edit assigned; admins edit all
create policy "courses_select_public" on public.courses
  for select to anon, authenticated
  using (is_published = true or instructor_id = (select auth.uid()) or private.is_admin());

create policy "courses_instructor_admin_write" on public.courses
  for all to authenticated
  using (private.is_admin() or instructor_id = (select auth.uid()))
  with check (private.is_admin() or instructor_id = (select auth.uid()));

create policy "course_sections_select_public" on public.course_sections
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = course_id
        and (c.is_published = true or c.instructor_id = (select auth.uid()) or private.is_admin())
    )
  );

create policy "course_sections_write_instructor_admin" on public.course_sections
  for all to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.courses c where c.id = course_id and c.instructor_id = (select auth.uid())
    )
  )
  with check (
    private.is_admin() or exists (
      select 1 from public.courses c where c.id = course_id and c.instructor_id = (select auth.uid())
    )
  );

-- LESSONS & RESOURCES: metadata/preview visible; full content requires entitlement or admin/instructor
create policy "lessons_select_entitled_or_preview" on public.lessons
  for select to anon, authenticated
  using (
    is_preview = true
    or private.is_admin()
    or exists (
      select 1 from public.courses c where c.id = course_id and c.instructor_id = (select auth.uid())
    )
    or ((select auth.uid()) is not null and private.has_course_access((select auth.uid()), course_id))
  );

create policy "lessons_write_instructor_admin" on public.lessons
  for all to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.courses c where c.id = course_id and c.instructor_id = (select auth.uid())
    )
  )
  with check (
    private.is_admin() or exists (
      select 1 from public.courses c where c.id = course_id and c.instructor_id = (select auth.uid())
    )
  );

create policy "lesson_resources_select_entitled" on public.lesson_resources
  for select to authenticated
  using (
    is_free_preview = true
    or private.is_admin()
    or exists (
      select 1 from public.lessons l
      where l.id = lesson_id
        and private.has_course_access((select auth.uid()), l.course_id)
    )
  );

create policy "lesson_resources_write_admin" on public.lesson_resources
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- MEMBERSHIPS & ENROLLMENTS: strictly own rows or ADMIN
create policy "memberships_select_own" on public.memberships
  for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

create policy "memberships_admin_write" on public.memberships
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "enrollments_select_own" on public.enrollments
  for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

create policy "enrollments_admin_write" on public.enrollments
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- COUPONS: only ADMIN manages; authenticated can validate active coupons via server
create policy "coupons_admin_all" on public.coupons
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- ORDERS & PAYMENTS: student sees & creates own; only ADMIN verifies/updates status
create policy "orders_select_own" on public.orders
  for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

create policy "orders_insert_own" on public.orders
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "orders_admin_update" on public.orders
  for update to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "payments_select_own" on public.payments
  for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

create policy "payments_insert_own" on public.payments
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "payments_admin_update" on public.payments
  for update to authenticated using (private.is_admin()) with check (private.is_admin());

-- LESSON PROGRESS, QUIZ ATTEMPTS, CERTIFICATES: strictly own rows or ADMIN
create policy "lesson_progress_own" on public.lesson_progress
  for all to authenticated
  using ((select auth.uid()) = user_id or private.is_admin())
  with check ((select auth.uid()) = user_id or private.is_admin());

create policy "quizzes_select_entitled" on public.quizzes
  for select to authenticated
  using (
    private.is_admin()
    or private.has_course_access((select auth.uid()), course_id)
  );

create policy "quizzes_admin_write" on public.quizzes
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "quiz_questions_select_entitled" on public.quiz_questions
  for select to authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and private.has_course_access((select auth.uid()), q.course_id)
    )
  );

create policy "quiz_questions_admin_write" on public.quiz_questions
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "quiz_attempts_own" on public.quiz_attempts
  for all to authenticated
  using ((select auth.uid()) = user_id or private.is_admin())
  with check ((select auth.uid()) = user_id or private.is_admin());

create policy "certificates_select_own" on public.certificates
  for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

create policy "certificates_admin_write" on public.certificates
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- REVIEWS: approved reviews are public; users can insert/update their own
create policy "reviews_select_approved_or_own" on public.reviews
  for select to anon, authenticated
  using (is_approved = true or (select auth.uid()) = user_id or private.is_admin());

create policy "reviews_insert_own" on public.reviews
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "reviews_update_own_or_admin" on public.reviews
  for update to authenticated
  using ((select auth.uid()) = user_id or private.is_admin())
  with check ((select auth.uid()) = user_id or private.is_admin());

-- NOTIFICATIONS: user reads/marks own; ADMIN manages all
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id or private.is_admin());

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id or private.is_admin())
  with check ((select auth.uid()) = user_id or private.is_admin());

create policy "notifications_admin_insert" on public.notifications
  for insert to authenticated with check (private.is_admin());
