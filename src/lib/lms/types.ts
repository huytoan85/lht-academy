export type CourseLevel = "basic" | "intermediate" | "advanced";
export type CourseStatus = "draft" | "published" | "archived";
export type CourseType = "free" | "paid";
export type LessonType =
  | "video"
  | "text"
  | "pdf"
  | "slide"
  | "attachment"
  | "assignment"
  | "external_link";
export type VideoProvider =
  | "youtube"
  | "google_drive"
  | "mux"
  | "bunny_stream"
  | "cloudflare_stream"
  | "direct";

export interface CourseCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface CourseRecord {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  description: string;
  thumbnail_url: string | null;
  category_id: string | null;
  instructor_id: string | null;
  level: CourseLevel;
  duration_minutes: number;
  price_vnd: number;
  sale_price_vnd: number | null;
  status: CourseStatus;
  course_type: CourseType;
  created_at: string;
  updated_at: string;
}

export interface CourseSection {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
}

export interface LessonRecord {
  id: string;
  course_id: string;
  section_id: string;
  title: string;
  slug: string;
  description: string | null;
  lesson_type: LessonType;
  content_html: string | null;
  video_provider: VideoProvider | null;
  video_url: string | null;
  thumbnail_url: string | null;
  video_asset_id: string | null;
  video_playback_id: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  external_url: string | null;
  duration_seconds: number;
  is_preview: boolean;
  require_previous_complete: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface SyllabusLesson {
  id: string;
  section_id: string;
  title: string;
  lesson_type: LessonType;
  duration_seconds: number;
  is_preview: boolean;
  sort_order: number;
}

export interface EnrollmentRecord {
  id: string;
  user_id: string;
  course_id: string;
  source: "free_signup" | "admin_grant" | "purchase";
  status: "active" | "revoked" | "expired";
  granted_by: string | null;
  enrolled_at: string;
  expires_at: string | null;
}

export interface LessonProgressRecord {
  id: string;
  user_id: string;
  course_id: string;
  lesson_id: string;
  last_position_seconds: number;
  watched_seconds: number;
  is_completed: boolean;
  completed_at: string | null;
  updated_at: string;
}

export function getLevelLabel(level: CourseLevel): string {
  if (level === "basic") return "Cơ bản";
  if (level === "intermediate") return "Trung cấp";
  return "Nâng cao";
}

export function getCourseStatusLabel(status: CourseStatus): string {
  if (status === "published") return "Đã xuất bản";
  if (status === "archived") return "Lưu trữ";
  return "Bản nháp";
}

export function getLessonTypeLabel(type: LessonType): string {
  const map: Record<LessonType, string> = {
    video: "Video bài giảng",
    text: "Bài viết / Văn bản",
    pdf: "Tài liệu PDF",
    slide: "Slide trình chiếu",
    attachment: "Tài liệu đính kèm",
    assignment: "Bài tập thực hành",
    external_link: "Tài nguyên liên kết",
  };
  return map[type];
}

export function slugifyVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
