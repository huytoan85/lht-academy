"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, Clock, Search, UserCheck } from "lucide-react";
import {
  getLevelLabel,
  type CourseCategory,
  type CourseLevel,
} from "@/lib/lms/types";
import { formatDuration, formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface PublicCourseCardData {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  thumbnail_url: string | null;
  level: CourseLevel;
  duration_minutes: number;
  price_vnd: number;
  sale_price_vnd: number | null;
  course_type: "free" | "paid";
  category_name: string | null;
  instructor_name: string | null;
  enrollment_count: number;
}

interface PublicCourseCatalogProps {
  courses: PublicCourseCardData[];
  categories: CourseCategory[];
  initialQuery: string;
  initialCategory: string;
  initialLevel: string;
  initialSort: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

export function PublicCourseCatalog({
  courses,
  categories,
  initialQuery,
  initialCategory,
  initialLevel,
  initialSort,
  currentPage,
  totalPages,
  totalCount,
}: PublicCourseCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  function updateParams(overrides: Record<string, string | number>) {
    const params = new URLSearchParams();
    const nextQ = String(overrides.q ?? query).trim();
    const nextCategory = String(overrides.category ?? initialCategory);
    const nextLevel = String(overrides.level ?? initialLevel);
    const nextSort = String(overrides.sort ?? initialSort);
    const nextPage = Number(overrides.page ?? 1);

    if (nextQ) params.set("q", nextQ);
    if (nextCategory && nextCategory !== "all") params.set("category", nextCategory);
    if (nextLevel && nextLevel !== "all") params.set("level", nextLevel);
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    router.push(qs ? `/courses?${qs}` : "/courses");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: query, page: 1 });
  }

  return (
    <div className="space-y-8">
      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-2xl border border-[#102B50]/10 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/50" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm khóa học..."
              className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={initialCategory}
            onChange={(e) => updateParams({ category: e.target.value, page: 1 })}
            aria-label="Lọc theo danh mục"
            className="h-11 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
          >
            <option value="all">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={initialLevel}
            onChange={(e) => updateParams({ level: e.target.value, page: 1 })}
            aria-label="Lọc theo trình độ"
            className="h-11 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
          >
            <option value="all">Mọi trình độ</option>
            <option value="basic">Cơ bản</option>
            <option value="intermediate">Trung cấp</option>
            <option value="advanced">Nâng cao</option>
          </select>

          <select
            value={initialSort}
            onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
            aria-label="Sắp xếp"
            className="h-11 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
          >
            <option value="newest">Mới nhất</option>
            <option value="popular">Phổ biến nhất</option>
          </select>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#102B50]/10 pt-4 text-xs text-[#102B50]/70">
          <span>
            Tìm thấy <strong>{totalCount}</strong> khóa học đã xuất bản
          </span>
          <button
            type="submit"
            className="rounded-lg bg-[#102B50] px-3.5 py-1.5 font-semibold text-white hover:bg-[#173a6b] cursor-pointer"
          >
            Tìm kiếm
          </button>
        </div>
      </form>

      {/* Course Grid */}
      {courses.length === 0 ? (
        <Card className="p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#102B50]/30" />
          <p className="mt-3 text-base font-bold text-[#07172B]">
            Chưa có khóa học nào phù hợp với bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-sm text-[#102B50]/70">
            Hãy thử thay đổi từ khóa tìm kiếm hoặc quay lại xem tất cả khóa học.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const effectivePrice =
              course.course_type === "free"
                ? 0
                : course.sale_price_vnd ?? course.price_vnd;

            return (
              <Card
                key={course.id}
                className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative h-44 bg-gradient-to-br from-[#07172B] to-[#102B50] overflow-hidden">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="bg-academy-grid flex h-full w-full items-center justify-center p-4 text-center text-white/75 text-xs font-semibold">
                      LHT ACADEMY
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-2">
                    {course.category_name && (
                      <Badge variant="navy">{course.category_name}</Badge>
                    )}
                    <Badge
                      variant={course.course_type === "free" ? "success" : "gold"}
                    >
                      {course.course_type === "free" ? "MIỄN PHÍ" : "TRẢ PHÍ"}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <Link href={`/courses/${course.slug}`}>
                    <h3 className="text-lg font-bold leading-snug text-[#07172B] group-hover:text-[#102B50] line-clamp-2">
                      {course.title}
                    </h3>
                  </Link>
                  <p className="mt-2 text-sm text-[#102B50]/75 line-clamp-2">
                    {course.short_description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#102B50]/70">
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-[#43C8F5]" />
                      {course.instructor_name || "Lê Huy Toàn"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#D6B15E]" />
                      {formatDuration(course.duration_minutes)}
                    </span>
                    <Badge variant="neutral">{getLevelLabel(course.level)}</Badge>
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="flex items-center justify-between border-t border-[#102B50]/10 pt-4">
                      <div>
                        {effectivePrice === 0 ? (
                          <span className="text-base font-extrabold text-emerald-700">
                            Miễn phí
                          </span>
                        ) : (
                          <div className="flex items-baseline gap-2">
                            <span className="text-base font-extrabold text-[#102B50]">
                              {formatVND(effectivePrice)}
                            </span>
                            {course.sale_price_vnd !== null &&
                              course.sale_price_vnd < course.price_vnd && (
                                <span className="text-xs text-[#102B50]/45 line-through">
                                  {formatVND(course.price_vnd)}
                                </span>
                              )}
                          </div>
                        )}
                      </div>

                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-[#102B50] hover:text-[#43C8F5]"
                      >
                        Xem chi tiết
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => updateParams({ page: pageNum })}
              className={`h-9 w-9 rounded-lg text-xs font-bold cursor-pointer ${
                pageNum === currentPage
                  ? "bg-[#102B50] text-white"
                  : "border border-[#102B50]/15 bg-white text-[#102B50] hover:bg-[#F4F7FB]"
              }`}
            >
              {pageNum}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
