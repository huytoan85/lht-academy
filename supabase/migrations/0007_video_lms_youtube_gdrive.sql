-- ============================================================================
-- LHT ACADEMY - Video LMS: Support YouTube & Google Drive video_url + thumbnail
-- Migration: 0007_video_lms_youtube_gdrive.sql
-- ============================================================================

alter table public.lessons
  add column if not exists video_url text,
  add column if not exists thumbnail_url text;

alter table public.lessons
  drop constraint if exists lessons_video_provider_check;

alter table public.lessons
  add constraint lessons_video_provider_check
  check (
    video_provider is null
    or video_provider in (
      'youtube',
      'google_drive',
      'mux',
      'bunny_stream',
      'cloudflare_stream',
      'direct'
    )
  );
