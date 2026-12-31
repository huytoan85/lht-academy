import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  type SyllabusLesson,
} from "@/lib/lms/types";
import { EnrollButton } from "@/components/lms/enroll-button";
import { LessonCompleteButton } from "@/components/lms/lesson-complete-button";
import { VideoPlayer } from "@/components/lms/video-player";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface CourseClassroomProps {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ lesson?: string }>;
}

export const metadata: Metadata = {
  title: "Phòng học trực tuyến",
};

export default async function CourseClassroomPage({
  params,
  searchParams,
}: CourseClassroomProps) {
  const { courseId } = await params;
  const query = await searchParams;
  const profile = await requireAuth();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, course_type, price_vnd, sale_price_vnd, status")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) notFound();

  const [access, { data: sectionsData }, { data: syllabusData }, { data: progressData }] =
    await Promise.all([
      checkCourseAccess(profile.id, courseId),
      supabase
        .from("course_sections")
        .select("*")
        .eq("course_id", courseId)
        .order("sort_order", { ascending: true }),
      supabase.rpc("get_course_syllabus", { p_course_id: courseId }),
      supabase
        .from("lesson_progress")
        .select("*")
        .eq("user_id", profile.id)
        .eq("course_id", courseId),
    ]);

  const sections = (sectionsData ?? []) as CourseSection[];
  const syllabus = (syllabusData ?? []) as SyllabusLesson[];

  const orderedLessons = sections.flatMap((sec) =>
    syllabus.filter((l) => l.section_id === sec.id)
  );

  const activeSyllabusLesson =
    orderedLessons.find((l) => l.id === query.lesson) ??
    orderedLessons[0] ??
    null;

  const currentIdx = activeSyllabusLesson
    ? orderedLessons.findIndex((l) => l.id === activeSyllabusLesson.id)
    : -1;
  const prevLesson = currentIdx > 0 ? orderedLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < orderedLessons.length - 1
      ? orderedLessons[currentIdx + 1]
      : null;

  const activeSection = activeSyllabusLesson
    ? sections.find((s) => s.id === activeSyllabusLesson.section_id)
    : null;

  const progressRows = (progressData ?? []) as LessonProgressRecord[];
  const progressMap = new Map(progressRows.map((p) => [p.lesson_id, p]));
  const completedCount = orderedLessons.filter(
    (l) => progressMap.get(l.id)?.is_completed
  ).length;
  const progressPct =
    orderedLessons.length > 0
      ? Math.round((completedCount / orderedLessons.length) * 100)
      : 0;

  const canWatchActive =
    Boolean(activeSyllabusLesson) &&
    (access.hasAccess || Boolean(activeSyllabusLesson?.is_preview));

  // ONLY fetch full lesson record (including video_url) when server confirms access!
  let fullLesson: LessonRecord | null = null;
  if (canWatchActive && activeSyllabusLesson) {
    const { data: lessonRow } = await supabase
      .from("lessons")
      .select("*")
      .eq("id", activeSyllabusLesson.id)
      .eq("course_id", courseId)
      .maybeSingle();
    fullLesson = (lessonRow as LessonRecord | null) ?? null;
  }

  const videoSource =
    fullLesson && fullLesson.lesson_type === "video"
      ? resolveVideoPlaybackSource(
          fullLesson.video_provider,
          fullLesson.video_url || fullLesson.video_playback_id
        )
      : null;

  const currentProgress = activeSyllabusLesson
    ? progressMap.get(activeSyllabusLesson.id)
    : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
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
        {/* LEFT AREA: Video Player + Metadata + Actions */}
        <div className="space-y-6 lg:col-span-8">
          {!activeSyllabusLesson ? (
            <Card className="p-10 text-center text-sm text-[#102B50]/70">
              Khóa học này chưa có bài giảng nào được xuất bản.
            </Card>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {activeSection && (
                    <Badge variant="navy">{activeSection.title}</Badge>
                  )}
                  <Badge variant="neutral">
                    {getLessonTypeLabel(activeSyllabusLesson.lesson_type)}
                  </Badge>
                </div>
                <h2 className="text-xl font-extrabold text-[#07172B]">
                  {activeSyllabusLesson.title}
                </h2>
              </div>

              {!canWatchActive || !fullLesson ? (
                /* LOCKED STAGE — Zero video URLs leaked to client */
                <Card className="flex flex-col items-center justify-center gap-4 bg-[#07172B] p-10 text-center text-white border-none">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D6B15E]/20 text-[#D6B15E]">
                    <Lock className="h-8 w-8" />
                  </div>
                  <div className="max-w-md space-y-2">
                    <h3 className="text-lg font-extrabold">
                      Nội dung bài học đang được khóa
                    </h3>
                    <p className="text-xs leading-relaxed text-white/75">
                      {course.course_type === "free"
                        ? "Đây là khóa học miễn phí. Bạn chỉ cần bấm đăng ký để mở toàn bộ chủ đề và video bài giảng ngay lập tức."
                        : "Vui lòng mua khóa học hoặc đăng ký gói thành viên phù hợp để mở khóa toàn bộ chủ đề và video bài giảng."}
                    </p>
                  </div>
                  <div className="w-full max-w-xs pt-2">
                    <EnrollButton
                      courseId={course.id}
                      courseType={course.course_type as "free" | "paid"}
                      isAuthenticated={true}
                      isEnrolled={false}
                      canManage={false}
                      firstLessonId={activeSyllabusLesson.id}
                    />
                  </div>
                </Card>
              ) : (
                <>
                  {fullLesson.lesson_type === "video" && (
                    videoSource ? (
                      <VideoPlayer
                        courseId={courseId}
                        lessonId={fullLesson.id}
                        playbackUrl={videoSource.playbackUrl}
                        mode={videoSource.mode}
                        notice={videoSource.notice}
                        initialPositionSeconds={
                          currentProgress?.last_position_seconds ?? 0
                        }
                        initialWatchedSeconds={
                          currentProgress?.watched_seconds ?? 0
                        }
                        durationSeconds={fullLesson.duration_seconds}
                        initialCompleted={Boolean(currentProgress?.is_completed)}
                      />
                    ) : (
                      <Card className="p-8 text-center text-sm text-[#102B50]/75">
                        Video bài giảng chưa được cấu hình URL hợp lệ.
                      </Card>
                    )
                  )}

                  {(fullLesson.description || fullLesson.content_html) && (
                    <Card className="p-6 space-y-3">
                      {fullLesson.description && (
                        <p className="text-sm text-[#102B50]/85">
                          {fullLesson.description}
                        </p>
                      )}
                      {fullLesson.content_html && (
                        <div
                          className="prose prose-sm max-w-none text-[#07172B]"
                          dangerouslySetInnerHTML={{
                            __html: sanitizeLessonHtml(fullLesson.content_html),
                          }}
                        />
                      )}
                    </Card>
                  )}

                  {fullLesson.attachment_path && (
                    <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#43C8F5]">
                          Tài liệu đính kèm
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-[#07172B]">
                          {fullLesson.attachment_name || "Tải tài liệu bài học"}
                        </p>
                      </div>
                      <a
                        href={`/api/lms/resources/${fullLesson.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#102B50] px-4 text-xs font-bold text-white"
                      >
                        <Download className="h-4 w-4" />
                        Tải xuống
                      </a>
                    </Card>
                  )}

                  {fullLesson.external_url && (
                    <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
                      <span className="text-xs font-semibold text-[#102B50] break-all">
                        {fullLesson.external_url}
                      </span>
                      <a
                        href={fullLesson.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#102B50]/20 px-3 text-xs font-bold text-[#102B50]"
                      >
                        Mở tài nguyên
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Card>
                  )}

                  <div className="pt-1">
                    <LessonCompleteButton
                      courseId={courseId}
                      lessonId={fullLesson.id}
                      isCompleted={Boolean(currentProgress?.is_completed)}
                    />
                  </div>
                </>
              )}

              {/* Prev / Next Navigation */}
              <div className="flex items-center justify-between border-t border-[#102B50]/10 pt-5">
                {prevLesson ? (
                  <Link
                    href={`/learn/${courseId}?lesson=${prevLesson.id}`}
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
                    href={`/learn/${courseId}?lesson=${nextLesson.id}`}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#102B50] px-5 text-xs font-bold text-white hover:bg-[#173a6b]"
                  >
                    Bài tiếp theo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </>
          )}
        </div>

        {/* RIGHT AREA: Modules & Video Lessons */}
        <aside className="lg:col-span-4">
          <Card className="overflow-hidden">
            <div className="border-b border-[#102B50]/10 bg-[#07172B] px-5 py-4 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-[#43C8F5]">
                Nội dung khóa học
              </p>
              <p className="mt-1 text-sm font-bold">
                {sections.length} chủ đề • {orderedLessons.length} phần bài giảng
              </p>
            </div>

            <div className="max-h-[72vh] overflow-y-auto divide-y divide-[#102B50]/10">
              {sections.map((section) => {
                const secLessons = syllabus.filter(
                  (l) => l.section_id === section.id
                );
                return (
                  <div key={section.id} className="p-4 space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[#102B50]">
                      {section.title}
                    </p>
                    <ul className="space-y-1">
                      {secLessons.map((l, idx) => {
                        const isActive = l.id === activeSyllabusLesson?.id;
                        const isDone = Boolean(progressMap.get(l.id)?.is_completed);
                        const isUnlocked = access.hasAccess || l.is_preview;

                        return (
                          <li key={l.id}>
                            <Link
                              href={`/learn/${courseId}?lesson=${l.id}`}
                              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors ${
                                isActive
                                  ? "bg-[#43C8F5]/15 font-bold text-[#07172B]"
                                  : "text-[#102B50]/80 hover:bg-[#F4F7FB]"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {isDone ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                ) : !isUnlocked ? (
                                  <Lock className="h-3.5 w-3.5 text-[#D6B15E] shrink-0" />
                                ) : isActive ? (
                                  <PlayCircle className="h-4 w-4 text-[#43C8F5] shrink-0" />
                                ) : (
                                  <Circle className="h-4 w-4 text-[#102B50]/30 shrink-0" />
                                )}
                                <span className="truncate">
                                  {idx + 1}. {l.title}
                                </span>
                              </div>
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
