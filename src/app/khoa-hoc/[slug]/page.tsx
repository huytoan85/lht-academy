import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  PlayCircle,
  UserCheck,
} from "lucide-react";
import { CATALOG_COURSES, getCourseBySlug } from "@/lib/data/catalog";
import { formatDuration, formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return CATALOG_COURSES.map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  if (!course) return { title: "Không tìm thấy khóa học" };

  return {
    title: course.title,
    description: course.subtitle,
  };
}

export default async function CourseDetailPage({
  params,
}: CourseDetailPageProps) {
  const { slug } = await params;
  const course = getCourseBySlug(slug);

  if (!course) {
    notFound();
  }

  return (
    <div className="flex flex-col">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#07172B] via-[#102B50] to-[#0b203d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/khoa-hoc"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#43C8F5] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Thư viện khóa học
          </Link>

          <div className="mt-5 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="cyan">{course.academyName}</Badge>
                <Badge variant="gold">Trình độ: {course.level}</Badge>
              </div>
              <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl">
                {course.title}
              </h1>
              <p className="text-base text-white/80 sm:text-lg">
                {course.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-white/80">
                <span className="inline-flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#43C8F5]" />
                  Giảng viên: <strong className="text-white">{course.instructorName}</strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#43C8F5]" />
                  {course.lessonCount} bài học
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#D6B15E]" />
                  {formatDuration(course.durationMinutes)}
                </span>
              </div>
            </div>

            {/* Enrollment Box */}
            <Card className="lg:col-span-4 p-6 text-[#07172B]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#102B50]/60">
                Quyền truy cập khóa học
              </p>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#102B50]">
                  {formatVND(course.priceVnd)}
                </span>
                {course.originalPriceVnd && (
                  <span className="text-sm text-[#102B50]/45 line-through">
                    {formatVND(course.originalPriceVnd)}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs text-[#102B50]/75">
                {course.isFree
                  ? "Khóa học miễn phí cho mọi tài khoản đã đăng ký."
                  : `Thuộc quyền lợi gói ${course.requiredTier.toUpperCase()} hoặc mua lẻ khóa học này.`}
              </p>

              <div className="mt-6 space-y-3">
                <Link
                  href="/dang-ky"
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-[#43C8F5] text-sm font-bold text-[#07172B] hover:bg-[#5fd3f8]"
                >
                  {course.isFree ? "Đăng ký học miễn phí" : "Đăng ký tham gia khóa học"}
                </Link>
                <Link
                  href="/dang-nhap"
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-[#102B50]/20 text-sm font-semibold text-[#102B50] hover:bg-[#F4F7FB]"
                >
                  Đã có tài khoản? Đăng nhập
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-8">
            {/* Description */}
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-[#07172B]">
                Tổng quan khóa học
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#102B50]/85 sm:text-base">
                {course.description}
              </p>

              <h3 className="mt-6 text-base font-bold text-[#07172B]">
                Bạn sẽ đạt được gì sau khóa học?
              </h3>
              <ul className="mt-3 space-y-2.5">
                {course.outcomes.map((outcome) => (
                  <li
                    key={outcome}
                    className="flex items-start gap-2.5 text-sm text-[#102B50]/85"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Syllabus */}
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#07172B]">
                Nội dung chương trình học
              </h2>
              {course.sections.map((section) => (
                <Card key={section.id} className="overflow-hidden">
                  <div className="border-b border-[#102B50]/10 bg-[#F4F7FB] px-6 py-4">
                    <h3 className="text-base font-bold text-[#07172B]">
                      {section.title}
                    </h3>
                  </div>
                  <ul className="divide-y divide-[#102B50]/10">
                    {section.lessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="flex items-center justify-between gap-4 px-6 py-4 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          {lesson.isPreview ? (
                            <PlayCircle className="h-4 w-4 text-[#43C8F5] shrink-0" />
                          ) : (
                            <Lock className="h-4 w-4 text-[#102B50]/40 shrink-0" />
                          )}
                          <span className="font-medium text-[#07172B]">
                            {lesson.title}
                          </span>
                          {lesson.isPreview && (
                            <Badge variant="cyan">Học thử</Badge>
                          )}
                        </div>
                        <span className="text-xs font-medium text-[#102B50]/65 shrink-0">
                          {lesson.durationMinutes} phút
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
