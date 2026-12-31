import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  Lock,
  PlayCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth/server";
import { checkCourseAccess } from "@/lib/lms/entitlements";
import { sanitizeLessonHtml } from "@/lib/lms/sanitize";
import { resolveVideoPlaybackSource } from "@/lib/lms/video-provider";
import {
  getLessonTypeLabel,
  type CourseSection,
  type LessonProgressRecord,
  type LessonRecord,
} from "@/lib/lms/types";
import { VideoPlayer } from "@/components/lms/video-player";
import { LessonCompleteButton } from "@/components/lms/lesson-complete-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface LearnPageProps {
  params: Promise<{ courseId: string; lessonId: string }>;
}

export const metadata: Metadata = {
  title: "Học tập",
};

export default async function LearnLessonPage({ params }: LearnPageProps) {
  const { courseId, lessonId } = await params;
  const profile = await requireAuth();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, instructor_id, status")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) notFound();

  // Check authorization via centralized entitlement service
  const [access, { data: currentLesson }] = await Promise.all([
    checkCourseAccess(profile.id, courseId),
    supabase
      .from("lessons")
      .select("*")
      .eq("id", lessonId)
      .eq("course_id", courseId)
      .maybeSingle(),
  ]);

  const canManage = access.reason === "manager";
  const isEnrolled = access.hasAccess && access.reason !== "manager";

  if (!currentLesson) {
    redirect(`/courses/${course.slug}?error=not_enrolled`);
  }

  if (!isEnrolled && !canManage && !currentLesson.is_preview) {
    redirect(`/courses/${course.slug}?error=not_enrolled`);
  }

  const [{ data: sectionsData }, { data: lessonsData }, { data: progressData }] =
    await Promise.all([
      supabase
        .from("course_sections")
        .select("*")
        .eq("course_id", courseId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("lessons")
        .select("id, section_id, title, lesson_type, duration_seconds, is_preview, is_published, sort_order")
        .eq("course_id", courseId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("lesson_progress")
        .select("*")
        .eq("user_id", profile.id)
        .eq("course_id", courseId),
    ]);

  const sections = (sectionsData ?? []) as CourseSection[];
  const allLessons = (lessonsData ?? []).filter(
    (l) => l.is_published || canManage
  );
  const progressRows = (progressData ?? []) as LessonProgressRecord[];
  const progressMap = new Map(progressRows.map((p) => [p.lesson_id, p]));

  // Flatten ordered lessons across sections
  const orderedLessons = sections.flatMap((sec) =>
    allLessons.filter((l) => l.section_id === sec.id)
  );

  const currentIdx = orderedLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = currentIdx > 0 ? orderedLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < orderedLessons.length - 1
      ? orderedLessons[currentIdx + 1]
      : null;

  // Enforce require_previous_complete rule
  const isLockedByPrevious =
    Boolean(currentLesson.require_previous_complete) &&
    !canManage &&
    Boolean(prevLesson) &&
    !progressMap.get(prevLesson!.id)?.is_completed;

  const currentProgress = progressMap.get(lessonId);
  const completedCount = orderedLessons.filter(
    (l) => progressMap.get(l.id)?.is_completed
  ).length;
  const progressPct =
    orderedLessons.length > 0
      ? Math.round((completedCount / orderedLessons.length) * 100)
      : 0;

  const typedLesson = currentLesson as LessonRecord;
  const videoSource =
    typedLesson.lesson_type === "video" && !isLockedByPrevious
      ? resolveVideoPlaybackSource(
          typedLesson.video_provider,
          typedLesson.video_url || typedLesson.video_playback_id
        )
      : null;

  const safeHtml = sanitizeLessonHtml(typedLesson.content_html);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/my-learning"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Khóa học của tôi
          </Link>
          <h1 className="mt-1 text-xl font-extrabold text-[#07172B] sm:text-2xl">
            {course.title}
          </h1>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#102B50]/10 bg-white px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#102B50]/75">
            Tiến độ: {completedCount}/{orderedLessons.length} bài
          </span>
          <Badge variant="cyan">{progressPct}%</Badge>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Learning Area */}
        <div className="space-y-6 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">
              {getLessonTypeLabel(typedLesson.lesson_type)}
            </Badge>
            <h2 className="text-xl font-bold text-[#07172B]">
              {typedLesson.title}
            </h2>
          </div>

          {isLockedByPrevious ? (
            <Card className="p-10 text-center space-y-3">
              <Lock className="mx-auto h-10 w-10 text-[#D6B15E]" />
              <h3 className="text-lg font-bold text-[#07172B]">
                Bài học này đang được khóa theo lộ trình
              </h3>
              <p className="text-sm text-[#102B50]/75">
                Vui lòng hoàn thành bài học trước đó (
                <strong>{prevLesson?.title}</strong>) trước khi mở bài này.
              </p>
              {prevLesson && (
                <div className="pt-2">
                  <Link
                    href={`/learn/${courseId}/${prevLesson.id}`}
                    className="inline-flex h-10 items-center rounded-xl bg-[#102B50] px-5 text-xs font-bold text-white"
                  >
                    Quay lại bài trước
                  </Link>
                </div>
              )}
            </Card>
          ) : (
            <>
              {/* Video Player */}
              {typedLesson.lesson_type === "video" && (
                videoSource ? (
                  <VideoPlayer
                    courseId={courseId}
                    lessonId={lessonId}
                    playbackUrl={videoSource.playbackUrl}
                    mode={videoSource.mode}
                    notice={videoSource.notice}
                    initialPositionSeconds={
                      currentProgress?.last_position_seconds ?? 0
                    }
                    initialWatchedSeconds={
                      currentProgress?.watched_seconds ?? 0
                    }
                    durationSeconds={typedLesson.duration_seconds}
                    initialCompleted={Boolean(currentProgress?.is_completed)}
                  />
                ) : (
                  <Card className="p-8 text-center text-sm text-[#102B50]/75">
                    Video bài giảng chưa được cấu hình nguồn phát hợp lệ.
                  </Card>
                )
              )}

              {/* Description & HTML Content */}
              {(typedLesson.description || safeHtml) && (
                <Card className="p-6 space-y-4">
                  {typedLesson.description && (
                    <p className="text-sm text-[#102B50]/80">
                      {typedLesson.description}
                    </p>
                  )}
                  {safeHtml && (
                    <div
                      className="prose prose-sm max-w-none text-[#07172B]"
                      dangerouslySetInnerHTML={{ __html: safeHtml }}
                    />
                  )}
                </Card>
              )}

              {/* Downloadable Attachment (PDF / Slide / File) */}
              {typedLesson.attachment_path && (
                <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#43C8F5]">
                      Tài liệu đính kèm
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#07172B]">
                      {typedLesson.attachment_name || "Tải tài liệu bài học"}
                    </p>
                  </div>
                  <a
                    href={`/api/lms/resources/${lessonId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#102B50] px-4 text-xs font-bold text-white hover:bg-[#173a6b]"
                  >
                    <Download className="h-4 w-4" />
                    Tải xuống tài liệu
                  </a>
                </Card>
              )}

              {/* External Link */}
              {typedLesson.external_url && (
                <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#D6B15E]">
                      Tài nguyên tham khảo
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#07172B] break-all">
                      {typedLesson.external_url}
                    </p>
                  </div>
                  <a
                    href={typedLesson.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#102B50]/20 px-4 text-xs font-bold text-[#102B50] hover:bg-[#F4F7FB]"
                  >
                    Mở liên kết
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Card>
              )}

              {/* Explicit completion button for non-video or iframe lessons */}
              {(typedLesson.lesson_type !== "video" ||
                videoSource?.mode === "iframe") && (
                <div className="pt-2">
                  <LessonCompleteButton
                    courseId={courseId}
                    lessonId={lessonId}
                    isCompleted={Boolean(currentProgress?.is_completed)}
                  />
                </div>
              )}
            </>
          )}

          {/* Previous / Next Navigation */}
          <div className="flex items-center justify-between border-t border-[#102B50]/10 pt-6">
            {prevLesson ? (
              <Link
                href={`/learn/${courseId}/${prevLesson.id}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#102B50]/20 bg-white px-4 text-xs font-bold text-[#102B50] hover:bg-[#F4F7FB]"
              >
                <ArrowLeft className="h-4 w-4" />
                Bài trước
              </Link>
            ) : (
              <span />
            )}

            {nextLesson && (
              <Link
                href={`/learn/${courseId}/${nextLesson.id}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#102B50] px-5 text-xs font-bold text-white hover:bg-[#173a6b]"
              >
                Bài tiếp theo
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Curriculum Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <Card className="overflow-hidden">
            <div className="border-b border-[#102B50]/10 bg-[#07172B] px-5 py-4 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-[#43C8F5]">
                Nội dung khóa học
              </p>
              <p className="mt-1 text-sm font-bold">
                {completedCount}/{orderedLessons.length} bài hoàn thành
              </p>
            </div>

            <div className="max-h-[70vh] overflow-y-auto divide-y divide-[#102B50]/10">
              {sections.map((section) => {
                const secLessons = allLessons.filter(
                  (l) => l.section_id === section.id
                );
                return (
                  <div key={section.id} className="p-4 space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[#102B50]">
                      {section.title}
                    </p>
                    <ul className="space-y-1">
                      {secLessons.map((l) => {
                        const isActive = l.id === lessonId;
                        const isDone = Boolean(progressMap.get(l.id)?.is_completed);
                        return (
                          <li key={l.id}>
                            <Link
                              href={`/learn/${courseId}/${l.id}`}
                              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors ${
                                isActive
                                  ? "bg-[#43C8F5]/15 font-bold text-[#07172B]"
                                  : "text-[#102B50]/80 hover:bg-[#F4F7FB]"
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              ) : isActive ? (
                                <PlayCircle className="h-4 w-4 text-[#43C8F5] shrink-0" />
                              ) : (
                                <Circle className="h-4 w-4 text-[#102B50]/30 shrink-0" />
                              )}
                              <span className="line-clamp-2">{l.title}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
