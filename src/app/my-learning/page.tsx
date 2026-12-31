import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, PlayCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Khóa học của tôi",
  description: "Theo dõi tiến độ và tiếp tục học tập tại LHT ACADEMY.",
};

interface EnrolledCourseView {
  courseId: string;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  resumeLessonId: string | null;
  resumeLessonTitle: string | null;
}

export default async function MyLearningPage() {
  const profile = await requireAuth();
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("course_id, enrolled_at")
    .eq("user_id", profile.id)
    .eq("status", "active")
    .order("enrolled_at", { ascending: false });

  const courseIds = (enrollments ?? []).map((e) => e.course_id);

  let views: EnrolledCourseView[] = [];

  if (courseIds.length > 0) {
    const [{ data: courses }, { data: lessons }, { data: progressRows }] =
      await Promise.all([
        supabase
          .from("courses")
          .select("id, slug, title, thumbnail_url")
          .in("id", courseIds),
        supabase
          .from("lessons")
          .select("id, course_id, title, sort_order")
          .in("course_id", courseIds)
          .eq("is_published", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("lesson_progress")
          .select("course_id, lesson_id, is_completed, updated_at")
          .eq("user_id", profile.id)
          .in("course_id", courseIds)
          .order("updated_at", { ascending: false }),
      ]);

    const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));

    views = courseIds
      .map((cid) => {
        const course = courseMap.get(cid);
        if (!course) return null;

        const courseLessons = (lessons ?? []).filter((l) => l.course_id === cid);
        const courseProgress = (progressRows ?? []).filter(
          (p) => p.course_id === cid
        );
        const completedSet = new Set(
          courseProgress.filter((p) => p.is_completed).map((p) => p.lesson_id)
        );

        const totalLessons = courseLessons.length;
        const completedLessons = courseLessons.filter((l) =>
          completedSet.has(l.id)
        ).length;
        const progressPercent =
          totalLessons > 0
            ? Math.round((completedLessons / totalLessons) * 100)
            : 0;

        const lastTouchedId = courseProgress[0]?.lesson_id ?? null;
        const lastLesson =
          courseLessons.find((l) => l.id === lastTouchedId) ??
          courseLessons.find((l) => !completedSet.has(l.id)) ??
          courseLessons[0] ??
          null;

        return {
          courseId: course.id,
          slug: course.slug,
          title: course.title,
          thumbnailUrl: course.thumbnail_url,
          totalLessons,
          completedLessons,
          progressPercent,
          resumeLessonId: lastLesson?.id ?? null,
          resumeLessonTitle: lastLesson?.title ?? null,
        };
      })
      .filter(Boolean) as EnrolledCourseView[];
  }

  const inProgress = views.filter((v) => v.progressPercent < 100);
  const completed = views.filter((v) => v.progressPercent === 100 && v.totalLessons > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="cyan">KHU VỰC HỌC VIÊN</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Khóa học của tôi
          </h1>
          <p className="mt-1 text-sm text-[#102B50]/75">
            Theo dõi tiến độ và tiếp tục bài học gần nhất của bạn.
          </p>
        </div>
        <Link
          href="/courses"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#102B50] px-4 text-xs font-bold text-white hover:bg-[#173a6b]"
        >
          Khám phá thêm khóa học
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {views.length === 0 ? (
        <Card className="p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#102B50]/35" />
          <h2 className="mt-4 text-lg font-bold text-[#07172B]">
            Bạn chưa đăng ký khóa học nào
          </h2>
          <p className="mt-1 text-sm text-[#102B50]/70">
            Hãy vào danh sách khóa học để đăng ký khóa học miễn phí hoặc liên hệ
            quản trị viên để được cấp quyền.
          </p>
          <div className="mt-6">
            <Link
              href="/courses"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#43C8F5] px-6 text-sm font-bold text-[#07172B] hover:bg-[#5fd3f8]"
            >
              Xem danh sách khóa học
            </Link>
          </div>
        </Card>
      ) : (
        <>
          {/* Đang học */}
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#07172B]">
              Đang học ({inProgress.length})
            </h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {inProgress.map((item) => (
                <Card key={item.courseId} className="flex flex-col overflow-hidden">
                  <div className="h-40 bg-[#07172B]">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="bg-academy-grid flex h-full w-full items-center justify-center text-xs font-bold text-white/70">
                        LHT ACADEMY
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-bold text-[#07172B] line-clamp-2">
                      {item.title}
                    </h3>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-[#102B50]/75">
                        <span>
                          Tiến độ: {item.completedLessons}/{item.totalLessons} bài
                        </span>
                        <span className="text-[#102B50]">{item.progressPercent}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F7FB]">
                        <div
                          className="h-full rounded-full bg-[#43C8F5]"
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {item.resumeLessonTitle && (
                      <p className="mt-3 text-xs text-[#102B50]/70 line-clamp-1">
                        Bài gần nhất: <strong>{item.resumeLessonTitle}</strong>
                      </p>
                    )}

                    <div className="mt-auto pt-5">
                      <Link
                        href={
                          item.resumeLessonId
                            ? `/learn/${item.courseId}/${item.resumeLessonId}`
                            : `/courses/${item.slug}`
                        }
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#43C8F5] text-xs font-bold text-[#07172B] hover:bg-[#5fd3f8]"
                      >
                        <PlayCircle className="h-4 w-4" />
                        Tiếp tục học
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Đã hoàn thành */}
          {completed.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#07172B]">
                Đã hoàn thành ({completed.length})
              </h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {completed.map((item) => (
                  <Card key={item.courseId} className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#07172B]">
                        {item.title}
                      </h3>
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" />
                        100%
                      </Badge>
                    </div>
                    <p className="text-xs text-[#102B50]/70">
                      Đã hoàn thành {item.completedLessons}/{item.totalLessons} bài học.
                    </p>
                    {item.resumeLessonId && (
                      <Link
                        href={`/learn/${item.courseId}/${item.resumeLessonId}`}
                        className="inline-flex h-9 items-center justify-center rounded-xl border border-[#102B50]/20 px-4 text-xs font-semibold text-[#102B50] hover:bg-[#F4F7FB]"
                      >
                        Xem lại bài học
                      </Link>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
