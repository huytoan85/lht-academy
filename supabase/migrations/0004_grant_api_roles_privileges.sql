-- ============================================================================
-- TOÀN LÊ ACADEMY - Grant Data API role privileges (protected by RLS)
-- Migration: 0004_grant_api_roles_privileges.sql
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Profiles & Audit Logs (RLS restricts anon to 0 rows; authenticated to own/admin)
grant select, update on public.profiles to authenticated;
grant select, insert on public.audit_logs to authenticated;

-- Public catalog tables
grant select on public.course_categories to anon, authenticated;
grant insert, update, delete on public.course_categories to authenticated;

grant select on public.courses to anon, authenticated;
grant insert, update, delete on public.courses to authenticated;

grant select, insert, delete on public.course_instructors to authenticated;

grant select on public.course_sections to anon, authenticated;
grant insert, update, delete on public.course_sections to authenticated;

grant select on public.lessons to anon, authenticated;
grant insert, update, delete on public.lessons to authenticated;

grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update on public.lesson_progress to authenticated;

grant execute on function public.get_course_syllabus(uuid) to anon, authenticated;
