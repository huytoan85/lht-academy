import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { ACADEMIES, getAcademyBySlug } from "@/lib/data/academies";
import { getCoursesByAcademy } from "@/lib/data/catalog";
import { CourseCard } from "@/components/courses/course-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface AcademyPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return ACADEMIES.map((academy) => ({ slug: academy.slug }));
}

export async function generateMetadata({
  params,
}: AcademyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const academy = getAcademyBySlug(slug);
  if (!academy) return { title: "Không tìm thấy học viện" };

  return {
    title: academy.name,
    description: academy.description,
  };
}

export default async function AcademyDetailPage({ params }: AcademyPageProps) {
  const { slug } = await params;
  const academy = getAcademyBySlug(slug);

  if (!academy) {
    notFound();
  }

  const courses = getCoursesByAcademy(academy.slug);

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#07172B] via-[#102B50] to-[#0b203d] py-16 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="cyan">HỌC VIỆN {academy.code}</Badge>
            <span className="text-xs font-semibold tracking-wider text-white/60 uppercase">
              {academy.englishName}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl">
            {academy.name}
          </h1>
          <p className="mt-3 text-lg font-medium text-[#43C8F5]">
            {academy.tagline}
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/80">
            {academy.description}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/dang-ky"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#43C8F5] px-6 text-sm font-bold text-[#07172B] hover:bg-[#5fd3f8]"
            >
              Đăng ký học ngay
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/khoa-hoc"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 px-6 text-sm font-semibold text-white hover:bg-white/10"
            >
              Xem toàn bộ thư viện
            </Link>
          </div>
        </div>
      </section>

      {/* Topics & Outcomes */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6">
            <div className="flex items-center gap-2 text-[#102B50]">
              <Layers className="h-5 w-5 text-[#43C8F5]" />
              <h2 className="text-lg font-extrabold">Chuyên đề đào tạo</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#102B50]/85">
              {academy.topics.map((topic) => (
                <li key={topic} className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full bg-[#43C8F5] shrink-0" />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-extrabold text-[#07172B]">
              Đối tượng phù hợp
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#102B50]/85">
              {academy.targetAudience.map((aud) => (
                <li key={aud} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#102B50] mt-0.5 shrink-0" />
                  <span>{aud}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6 bg-[#07172B] text-white border-none">
            <h2 className="text-lg font-extrabold text-[#D6B15E]">
              Kết quả đạt được
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              {academy.outcomes.map((out) => (
                <li key={out} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0" />
                  <span>{out}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* Courses in Academy */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-extrabold text-[#07172B]">
            Khóa học thuộc {academy.name} ({courses.length})
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>
    </div>
  );
}
