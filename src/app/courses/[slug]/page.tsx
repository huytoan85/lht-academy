import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Lock,
  PlayCircle,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserProfile } from "@/lib/auth/server";
import { checkCourseAccess } from "@/lib/lms/entitlements";
import {
  getLevelLabel,
  getLessonTypeLabel,
  type CourseLevel,
  type CourseSection,
  type SyllabusLesson,
} from "@/lib/lms/types";
import { formatDuration, formatVND } from "@/lib/utils";
import { EnrollButton } from "@/components/lms/enroll-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface CourseDetailProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}

export async function generateMetadata({
  params,
}: CourseDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("title, short_description")
    .eq("slug", slug)
    .maybeSingle();

  if (!course) return { title: "Không tìm thấy khóa học" };

  return {
    title: course.title,
    description: course.short_description,
  };
}

export default async function CourseDetailPage({
  params,
  searchParams,
}: CourseDetailProps) {
  const { slug } = await params;
  const queryParams = await searchParams;
  const supabase = await createClient();
  const profile = await getCurrentUserProfile();

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!course) {
    notFound();
  }

  const [{ data: category }, { data: instructor }, { data: sectionsData }, { data: syllabusData }] =
    await Promise.all([
      course.category_id
        ? supabase
            .from("course_categories")
            .select("name")
            .eq("id", course.category_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      course.instructor_id
        ? supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", course.instructor_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("course_sections")
        .select("*")
        .eq("course_id", course.id)
        .order("sort_order", { ascending: true }),
      supabase.rpc("get_course_syllabus", { p_course_id: course.id }),
    ]);

  let isEnrolled = false;
  let canManage = false;

  if (profile) {
    const access = await checkCourseAccess(profile.id, course.id);
    if (access.reason === "manager") {
      canManage = true;
    } else if (access.hasAccess) {
      isEnrolled = true;
    }
  }

  const sections = (sectionsData ?? []) as CourseSection[];
  const lessons = (syllabusData ?? []) as SyllabusLesson[];
  const firstLessonId = lessons[0]?.id ?? null;

  const effectivePrice =
    course.course_type === "free"
      ? 0
      : course.sale_price_vnd ?? course.price_vnd;

  return (
    <div className="flex flex-col">
      {queryParams.error === "not_enrolled" && (
        <div className="mx-auto mt-6 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              Bạn chưa được cấp quyền truy cập khóa học này. Vui lòng đăng ký
              hoặc liên hệ quản trị viên.
            </span>
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#07172B] via-[#102B50] to-[#0b203d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#43C8F5] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách khóa học
          </Link>

          <div className="mt-5 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {category?.name && <Badge variant="cyan">{category.name}</Badge>}
                <Badge variant="gold">
                  Trình độ: {getLevelLabel(course.level as CourseLevel)}
                </Badge>
                {course.status !== "published" && (
                  <Badge variant="neutral">CHẾ ĐỘ XEM TRƯỚC ({course.status})</Badge>
                )}
              </div>

              <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl">
                {course.title}
              </h1>
              <p className="text-base text-white/80">{course.short_description}</p>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-white/80">
                <span className="inline-flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#43C8F5]" />
                  Giảng viên:{" "}
                  <strong className="text-white">
                    {instructor?.full_name || "Lê Huy Toàn"}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#D6B15E]" />
                  {formatDuration(course.duration_minutes)}
                </span>
                <span>{lessons.length} bài học</span>
              </div>

              {course.thumbnail_url && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-white/15">
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="max-h-80 w-full object-cover"
                  />
                </div>
              )}
            </div>

            <Card className="lg:col-span-4 p-6 text-[#07172B]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#102B50]/60">
                Học phí khóa học
              </p>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#102B50]">
                  {formatVND(effectivePrice)}
                </span>
                {course.course_type === "paid" &&
                  course.sale_price_vnd !== null &&
                  course.sale_price_vnd < course.price_vnd && (
                    <span className="text-sm text-[#102B50]/45 line-through">
                      {formatVND(course.price_vnd)}
                    </span>
                  )}
              </div>

              <div className="mt-6">
                <EnrollButton
                  courseId={course.id}
                  courseType={course.course_type as "free" | "paid"}
                  isAuthenticated={Boolean(profile)}
                  isEnrolled={isEnrolled}
                  canManage={canManage}
                  firstLessonId={firstLessonId}
                />
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Description & Syllabus */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-[#07172B]">
                Giới thiệu chương trình
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#102B50]/85 sm:text-base">
                {course.description || course.short_description}
              </p>
            </Card>

            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#07172B]">
                Nội dung học tập ({sections.length} chương • {lessons.length} bài)
              </h2>

              {sections.length === 0 ? (
                <Card className="p-6 text-sm text-[#102B50]/70">
                  Chương trình học đang được cập nhật.
                </Card>
              ) : (
                sections.map((section) => {
                  const secLessons = lessons.filter(
                    (l) => l.section_id === section.id
                  );
                  return (
                    <Card key={section.id} className="overflow-hidden">
                      <div className="border-b border-[#102B50]/10 bg-[#F4F7FB] px-6 py-4">
                        <h3 className="text-base font-bold text-[#07172B]">
                          {section.title}
                        </h3>
                      </div>
                      <ul className="divide-y divide-[#102B50]/10">
                        {secLessons.map((lesson) => {
                          const canOpen =
                            isEnrolled || canManage || lesson.is_preview;
                          return (
                            <li
                              key={lesson.id}
                              className="flex items-center justify-between gap-4 px-6 py-4 text-sm"
                            >
                              <div className="flex items-center gap-3">
                                {canOpen ? (
                                  <PlayCircle className="h-4 w-4 text-[#43C8F5] shrink-0" />
                                ) : (
                                  <Lock className="h-4 w-4 text-[#102B50]/40 shrink-0" />
                                )}
                                {canOpen ? (
                                  <Link
                                    href={`/learn/${course.id}/${lesson.id}`}
                                    className="font-medium text-[#07172B] hover:text-[#43C8F5]"
                                  >
                                    {lesson.title}
                                  </Link>
                                ) : (
                                  <span className="font-medium text-[#07172B]">
                                    {lesson.title}
                                  </span>
                                )}
                                <Badge variant="neutral">
                                  {getLessonTypeLabel(lesson.lesson_type)}
                                </Badge>
                                {lesson.is_preview && (
                                  <Badge variant="cyan">Học thử</Badge>
                                )}
                              </div>
                              <span className="text-xs text-[#102B50]/65 shrink-0">
                                {Math.ceil((lesson.duration_seconds || 0) / 60)} phút
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
