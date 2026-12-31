import type { Metadata } from "next";
import { CATALOG_COURSES } from "@/lib/data/catalog";
import { CourseCatalogClient } from "@/components/courses/course-catalog-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Thư viện khóa học",
  description:
    "Khám phá các khóa học thực chiến về AI, Media, Tài chính cá nhân và Bảo hiểm tại LHT ACADEMY.",
};

export default function CoursesPage() {
  return (
    <div className="flex flex-col">
      <section className="bg-gradient-to-br from-[#07172B] to-[#102B50] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="cyan">THƯ VIỆN KHÓA HỌC</Badge>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Chương trình đào tạo tại LHT ACADEMY
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
            Tìm kiếm và lọc khóa học theo chuyên ngành, trình độ hoặc hình thức
            miễn phí / trả phí.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <CourseCatalogClient courses={CATALOG_COURSES} />
      </section>
    </div>
  );
}
