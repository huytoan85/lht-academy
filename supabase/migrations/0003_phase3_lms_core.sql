-- ============================================================================
-- TOÀN LÊ ACADEMY - Phase 3: LMS Core (Courses, Curriculum, Enrollments, Progress)
-- Migration: 0003_phase3_lms_core.sql
-- ============================================================================

-- 1. COURSE CATEGORIES
create table if not exists public.course_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_course_categories_updated_at on public.course_categories;
create trigger trg_course_categories_updated_at
  before update on public.course_categories
  for each row execute function public.set_updated_at();

insert into public.course_categories (slug, name, description, sort_order) values
  ('ai-academy', 'AI ACADEMY', 'ChatGPT thực chiến, Google Gemini, Google Workspace AI, AI Agent & Tự động hóa.', 1),
  ('media-academy', 'MEDIA ACADEMY', 'Sáng tạo nội dung AI, Tạo ảnh AI, Sản xuất video AI, CapCut & Thương hiệu cá nhân.', 2),
  ('finance-academy', 'FINANCE ACADEMY', 'Tài chính cá nhân, Quản lý thu chi, Hoạch định tài chính & Quản lý tài sản.', 3),
  ('insurance-academy', 'INSURANCE ACADEMY', 'Kiến thức bảo hiểm nhân thọ, Phân tích nhu cầu, Kỹ năng tư vấn & AI trong bảo hiểm.', 4)
on conflict (slug) do nothing;

-- 2. COURSES
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_description text not null default '',
  description text not null default '',
  thumbnail_url text,
  category_id uuid references public.course_categories(id) on delete set null,
  instructor_id uuid references public.profiles(id) on delete set null,
  level text not null default 'basic' check (level in ('basic', 'intermediate', 'advanced')),
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  price_vnd integer not null default 0 check (price_vnd >= 0),
  sale_price_vnd integer check (sale_price_vnd is null or sale_price_vnd >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  course_type text not null default 'free' check (course_type in ('free', 'paid')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_courses_status_created on public.courses(status, created_at desc);
create index if not exists idx_courses_category on public.courses(category_id);
create index if not exists idx_courses_instructor on public.courses(instructor_id);

drop trigger if exists trg_courses_updated_at on public.courses;
create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- 3. COURSE INSTRUCTORS (Many-to-many assignment by ADMIN)
create table if not exists public.course_instructors (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(course_id, instructor_id)
);

create index if not exists idx_course_instructors_course on public.course_instructors(course_id);
create index if not exists idx_course_instructors_user on public.course_instructors(instructor_id);

-- 4. COURSE SECTIONS
create table if not exists public.course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_course_sections_course_order on public.course_sections(course_id, sort_order);

drop trigger if exists trg_course_sections_updated_at on public.course_sections;
create trigger trg_course_sections_updated_at
  before update on public.course_sections
  for each row execute function public.set_updated_at();

-- 5. LESSONS
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid not null references public.course_sections(id) on delete cascade,
  title text not null,
  slug text not null,
  description text,
  lesson_type text not null default 'video' check (
    lesson_type in ('video', 'text', 'pdf', 'slide', 'attachment', 'assignment', 'external_link')
  ),
  content_html text,
  video_provider text check (video_provider in ('mux', 'bunny_stream', 'cloudflare_stream', 'direct')),
  video_asset_id text,
  video_playback_id text,
  attachment_path text,
  attachment_name text,
  external_url text,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  is_preview boolean not null default false,
  require_previous_complete boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id, slug)
);

create index if not exists idx_lessons_course_section_order on public.lessons(course_id, section_id, sort_order);

drop trigger if exists trg_lessons_updated_at on public.lessons;
create trigger trg_lessons_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

-- 6. ENROLLMENTS
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  source text not null default 'free_signup' check (source in ('free_signup', 'admin_grant', 'purchase')),
  status text not null default 'active' check (status in ('active', 'revoked', 'expired')),
  granted_by uuid references public.profiles(id) on delete set null,
  enrolled_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, course_id)
);

create index if not exists idx_enrollments_user_status on public.enrollments(user_id, status);
create index if not exists idx_enrollments_course_status on public.enrollments(course_id, status);

drop trigger if exists trg_enrollments_updated_at on public.enrollments;
create trigger trg_enrollments_updated_at
  before update on public.enrollments
  for each row execute function public.set_updated_at();

-- 7. LESSON PROGRESS
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  watched_seconds integer not null default 0 check (watched_seconds >= 0),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, lesson_id)
);

create index if not exists idx_lesson_progress_user_course on public.lesson_progress(user_id, course_id);

drop trigger if exists trg_lesson_progress_updated_at on public.lesson_progress;
create trigger trg_lesson_progress_updated_at
  before update on public.lesson_progress
  for each row execute function public.set_updated_at();

-- 8. PRIVATE SECURITY HELPER FUNCTIONS
create or replace function private.can_manage_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    private.is_admin()
    or exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'instructor'
        and p.status = 'active'
        and (
          exists (
            select 1 from public.courses c
            where c.id = p_course_id and c.instructor_id = p.id
          )
          or exists (
            select 1 from public.course_instructors ci
            where ci.course_id = p_course_id and ci.instructor_id = p.id
          )
        )
    );
$$;

create or replace function private.has_active_enrollment(p_user_id uuid, p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.enrollments e
    where e.user_id = p_user_id
      and e.course_id = p_course_id
      and e.status = 'active'
      and (e.expires_at is null or e.expires_at > now())
  );
$$;

-- 9. SAFE PUBLIC SYLLABUS RPC (Never exposes private video/content/attachment fields)
create or replace function public.get_course_syllabus(p_course_id uuid)
returns table (
  id uuid,
  section_id uuid,
  title text,
  lesson_type text,
  duration_seconds integer,
  is_preview boolean,
  sort_order integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    l.id,
    l.section_id,
    l.title,
    l.lesson_type,
    l.duration_seconds,
    l.is_preview,
    l.sort_order
  from public.lessons l
  join public.courses c on c.id = l.course_id
  where l.course_id = p_course_id
    and l.is_published = true
    and (c.status = 'published' or private.can_manage_course(c.id))
  order by l.sort_order asc;
$$;

-- 10. ROW LEVEL SECURITY (RLS)
alter table public.course_categories enable row level security;
alter table public.courses enable row level security;
alter table public.course_instructors enable row level security;
alter table public.course_sections enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;

-- course_categories
drop policy if exists "course_categories_select" on public.course_categories;
drop policy if exists "course_categories_admin_write" on public.course_categories;

create policy "course_categories_select" on public.course_categories
  for select to anon, authenticated
  using (is_active = true or private.is_admin());

create policy "course_categories_admin_write" on public.course_categories
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- courses
drop policy if exists "courses_select" on public.courses;
drop policy if exists "courses_insert_admin" on public.courses;
drop policy if exists "courses_update_manage" on public.courses;
drop policy if exists "courses_delete_admin" on public.courses;

create policy "courses_select" on public.courses
  for select to anon, authenticated
  using (
    status = 'published'
    or private.can_manage_course(id)
    or ((select auth.uid()) is not null and private.has_active_enrollment((select auth.uid()), id))
  );

create policy "courses_insert_admin" on public.courses
  for insert to authenticated
  with check (private.is_admin());

create policy "courses_update_manage" on public.courses
  for update to authenticated
  using (private.can_manage_course(id))
  with check (private.can_manage_course(id));

create policy "courses_delete_admin" on public.courses
  for delete to authenticated
  using (private.is_admin());

-- course_instructors
drop policy if exists "course_instructors_select" on public.course_instructors;
drop policy if exists "course_instructors_admin_write" on public.course_instructors;

create policy "course_instructors_select" on public.course_instructors
  for select to authenticated
  using (private.is_admin() or instructor_id = (select auth.uid()));

create policy "course_instructors_admin_write" on public.course_instructors
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- course_sections
drop policy if exists "course_sections_select" on public.course_sections;
drop policy if exists "course_sections_write_manage" on public.course_sections;

create policy "course_sections_select" on public.course_sections
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = course_id
        and (
          c.status = 'published'
          or private.can_manage_course(c.id)
          or ((select auth.uid()) is not null and private.has_active_enrollment((select auth.uid()), c.id))
        )
    )
  );

create policy "course_sections_write_manage" on public.course_sections
  for all to authenticated
  using (private.can_manage_course(course_id))
  with check (private.can_manage_course(course_id));

-- lessons (strictly protects paid/private lesson content & video IDs)
drop policy if exists "lessons_select" on public.lessons;
drop policy if exists "lessons_write_manage" on public.lessons;

create policy "lessons_select" on public.lessons
  for select to anon, authenticated
  using (
    (
      is_published = true
      and is_preview = true
      and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published')
    )
    or private.can_manage_course(course_id)
    or (
      (select auth.uid()) is not null
      and is_published = true
      and private.has_active_enrollment((select auth.uid()), course_id)
    )
  );

create policy "lessons_write_manage" on public.lessons
  for all to authenticated
  using (private.can_manage_course(course_id))
  with check (private.can_manage_course(course_id));

-- enrollments
drop policy if exists "enrollments_select" on public.enrollments;
drop policy if exists "enrollments_insert_free_or_admin" on public.enrollments;
drop policy if exists "enrollments_admin_update" on public.enrollments;
drop policy if exists "enrollments_admin_delete" on public.enrollments;

create policy "enrollments_select" on public.enrollments
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_admin()
    or private.can_manage_course(course_id)
  );

create policy "enrollments_insert_free_or_admin" on public.enrollments
  for insert to authenticated
  with check (
    private.is_admin()
    or (
      user_id = (select auth.uid())
      and source = 'free_signup'
      and status = 'active'
      and granted_by is null
      and exists (
        select 1 from public.courses c
        where c.id = course_id
          and c.status = 'published'
          and c.course_type = 'free'
      )
    )
  );

create policy "enrollments_admin_update" on public.enrollments
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

create policy "enrollments_admin_delete" on public.enrollments
  for delete to authenticated
  using (private.is_admin());

-- lesson_progress
drop policy if exists "lesson_progress_select" on public.lesson_progress;
drop policy if exists "lesson_progress_insert_own" on public.lesson_progress;
drop policy if exists "lesson_progress_update_own" on public.lesson_progress;

create policy "lesson_progress_select" on public.lesson_progress
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy "lesson_progress_insert_own" on public.lesson_progress
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      private.has_active_enrollment((select auth.uid()), course_id)
      or private.can_manage_course(course_id)
    )
  );

create policy "lesson_progress_update_own" on public.lesson_progress
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      private.has_active_enrollment((select auth.uid()), course_id)
      or private.can_manage_course(course_id)
    )
  );

-- 11. SUPABASE STORAGE BUCKETS FOR LMS
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'course-thumbnails',
    'course-thumbnails',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'course-materials',
    'course-materials',
    false,
    26214400,
    array[
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip'
    ]
  )
on conflict (id) do nothing;

drop policy if exists "course_thumbnails_public_read" on storage.objects;
drop policy if exists "course_thumbnails_manage_write" on storage.objects;
drop policy if exists "course_thumbnails_manage_update" on storage.objects;
drop policy if exists "course_thumbnails_manage_delete" on storage.objects;

create policy "course_thumbnails_public_read" on storage.objects
  for select to public
  using (bucket_id = 'course-thumbnails');

create policy "course_thumbnails_manage_write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'course-thumbnails'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );

create policy "course_thumbnails_manage_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  )
  with check (
    bucket_id = 'course-thumbnails'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );

create policy "course_thumbnails_manage_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );

drop policy if exists "course_materials_manage_write" on storage.objects;
drop policy if exists "course_materials_manage_update" on storage.objects;
drop policy if exists "course_materials_manage_delete" on storage.objects;
drop policy if exists "course_materials_manage_read" on storage.objects;

create policy "course_materials_manage_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'course-materials'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );

create policy "course_materials_manage_write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'course-materials'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );

create policy "course_materials_manage_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'course-materials'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  )
  with check (
    bucket_id = 'course-materials'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );

create policy "course_materials_manage_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'course-materials'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'instructor') and p.status = 'active'
    )
  );
