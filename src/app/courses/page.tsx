import type { Metadata } from "next";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { CourseCategory, CourseLevel } from "@/lib/lms/types";
import {
  PublicCourseCatalog,
  type PublicCourseCardData,
} from "@/components/lms/public-course-catalog";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Danh sách khóa học",
  description:
    "Khám phá toàn bộ khóa học thực chiến đã xuất bản trên hệ thống LMS LHT ACADEMY.",
};

interface CoursesPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    level?: string;
    sort?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 9;

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const categorySlug = params.category ?? "all";
  const levelFilter = params.level ?? "all";
  const sort = params.sort === "popular" ? "popular" : "newest";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  let categories: CourseCategory[] = [];
  let courses: PublicCourseCardData[] = [];
  let totalCount = 0;

  if (isSupabaseServerConfigured()) {
    const supabase = await createClient();
    const { data: catRows } = await supabase
      .from("course_categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    categories = (catRows ?? []) as CourseCategory[];

    const matchedCategory = categories.find((c) => c.slug === categorySlug);

    let query = supabase
      .from("courses")
      .select(
        "id, slug, title, short_description, thumbnail_url, level, duration_minutes, price_vnd, sale_price_vnd, course_type, category_id, instructor_id, created_at",
        { count: "exact" }
      )
      .eq("status", "published");

    if (q) {
      query = query.ilike("title", `%${q}%`);
    }
    if (matchedCategory) {
      query = query.eq("category_id", matchedCategory.id);
    }
    if (["basic", "intermediate", "advanced"].includes(levelFilter)) {
      query = query.eq("level", levelFilter);
    }

    query = query.order("created_at", { ascending: false });

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data: courseRows, count } = await query.range(from, to);

    totalCount = count ?? 0;
    const rows = courseRows ?? [];

    const instructorIds = Array.from(
      new Set(rows.map((r) => r.instructor_id).filter(Boolean))
    ) as string[];
    const courseIds = rows.map((r) => r.id);

    const [{ data: instructors }, { data: enrollments }] = await Promise.all([
      instructorIds.length > 0
        ? supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", instructorIds)
        : Promise.resolve({ data: [] }),
      courseIds.length > 0
        ? supabase
            .from("enrollments")
            .select("course_id")
            .in("course_id", courseIds)
            .eq("status", "active")
        : Promise.resolve({ data: [] }),
    ]);

    const instructorMap = new Map(
      (instructors ?? []).map((i) => [i.id, i.full_name])
    );
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
    const countMap = new Map<string, number>();
    for (const e of enrollments ?? []) {
      countMap.set(e.course_id, (countMap.get(e.course_id) ?? 0) + 1);
    }

    courses = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      short_description: r.short_description,
      thumbnail_url: r.thumbnail_url,
      level: r.level as CourseLevel,
      duration_minutes: r.duration_minutes,
      price_vnd: r.price_vnd,
      sale_price_vnd: r.sale_price_vnd,
      course_type: r.course_type as "free" | "paid",
      category_name: r.category_id ? categoryMap.get(r.category_id) ?? null : null,
      instructor_name: r.instructor_id
        ? instructorMap.get(r.instructor_id) ?? null
        : null,
      enrollment_count: countMap.get(r.id) ?? 0,
    }));

    if (sort === "popular") {
      courses.sort((a, b) => b.enrollment_count - a.enrollment_count);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="flex flex-col">
      <section className="bg-gradient-to-br from-[#07172B] to-[#102B50] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="cyan">HỆ THỐNG KHÓA HỌC LMS</Badge>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Khóa học tại LHT ACADEMY
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
            Tìm kiếm và lựa chọn chương trình đào tạo phù hợp với mục tiêu nghề
            nghiệp và doanh nghiệp của bạn.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <PublicCourseCatalog
          courses={courses}
          categories={categories}
          initialQuery={q}
          initialCategory={categorySlug}
          initialLevel={levelFilter}
          initialSort={sort}
          currentPage={page}
          totalPages={totalPages}
          totalCount={totalCount}
        />
      </section>
    </div>
  );
}
