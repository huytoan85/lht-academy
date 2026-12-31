"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { ACADEMIES } from "@/lib/data/academies";
import type { CourseItem, CourseLevel } from "@/lib/data/catalog";
import { CourseCard } from "@/components/courses/course-card";

interface CourseCatalogClientProps {
  courses: CourseItem[];
}

export function CourseCatalogClient({ courses }: CourseCatalogClientProps) {
  const [query, setQuery] = useState("");
  const [academyFilter, setAcademyFilter] = useState<string>("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");
  const [levelFilter, setLevelFilter] = useState<"all" | CourseLevel>("all");
  const [sortBy, setSortBy] = useState<"featured" | "newest" | "price-asc" | "price-desc">("featured");

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = courses.filter((course) => {
      if (
        q &&
        !course.title.toLowerCase().includes(q) &&
        !course.subtitle.toLowerCase().includes(q) &&
        !course.academyName.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (academyFilter !== "all" && course.academySlug !== academyFilter) {
        return false;
      }
      if (priceFilter === "free" && !course.isFree) return false;
      if (priceFilter === "paid" && course.isFree) return false;
      if (levelFilter !== "all" && course.level !== levelFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "featured") return Number(b.isFeatured) - Number(a.isFeatured);
      if (sortBy === "newest") return Number(b.isNewest) - Number(a.isNewest);
      if (sortBy === "price-asc") return a.priceVnd - b.priceVnd;
      if (sortBy === "price-desc") return b.priceVnd - a.priceVnd;
      return 0;
    });
  }, [courses, query, academyFilter, priceFilter, levelFilter, sortBy]);

  return (
    <div className="space-y-8">
      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-[#102B50]/10 bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/50" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm khóa học (ChatGPT, Video AI, Tài chính...)"
              className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] placeholder:text-[#102B50]/45 focus:border-[#43C8F5] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Academy */}
          <select
            value={academyFilter}
            onChange={(e) => setAcademyFilter(e.target.value)}
            aria-label="Lọc theo chuyên ngành"
            className="h-11 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
          >
            <option value="all">Tất cả học viện</option>
            {ACADEMIES.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.code}. {a.name}
              </option>
            ))}
          </select>

          {/* Price */}
          <select
            value={priceFilter}
            onChange={(e) =>
              setPriceFilter(e.target.value as "all" | "free" | "paid")
            }
            aria-label="Lọc miễn phí hoặc trả phí"
            className="h-11 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
          >
            <option value="all">Miễn phí &amp; Trả phí</option>
            <option value="free">Chỉ khóa miễn phí</option>
            <option value="paid">Chỉ khóa trả phí</option>
          </select>

          {/* Level */}
          <select
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(e.target.value as "all" | CourseLevel)
            }
            aria-label="Lọc theo trình độ"
            className="h-11 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
          >
            <option value="all">Mọi trình độ</option>
            <option value="Cơ bản">Cơ bản</option>
            <option value="Trung cấp">Trung cấp</option>
            <option value="Nâng cao">Nâng cao</option>
          </select>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-[#102B50]/10 pt-4 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-xs font-medium text-[#102B50]/70">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#43C8F5]" />
            Đang hiển thị <strong>{filteredCourses.length}</strong> khóa học phù hợp
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-courses" className="text-xs font-medium text-[#102B50]/70">
              Sắp xếp:
            </label>
            <select
              id="sort-courses"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "featured" | "newest" | "price-asc" | "price-desc"
                )
              }
              className="h-9 rounded-lg border border-[#102B50]/15 bg-white px-2.5 text-xs font-semibold text-[#07172B] focus:border-[#43C8F5] focus:outline-none"
            >
              <option value="featured">Nổi bật nhất</option>
              <option value="newest">Mới nhất</option>
              <option value="price-asc">Học phí: Thấp đến cao</option>
              <option value="price-desc">Học phí: Cao đến thấp</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#102B50]/20 bg-white p-12 text-center">
          <p className="text-base font-bold text-[#07172B]">
            Không tìm thấy khóa học phù hợp với bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-sm text-[#102B50]/70">
            Hãy thử xóa từ khóa tìm kiếm hoặc chọn &ldquo;Tất cả học viện&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
