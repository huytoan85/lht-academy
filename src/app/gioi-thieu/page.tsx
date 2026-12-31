import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  GraduationCap,
  Target,
} from "lucide-react";
import { INSTRUCTOR_PROFILE } from "@/lib/data/catalog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description:
    "Tìm hiểu về giảng viên Lê Huy Toàn, sứ mệnh, tầm nhìn, phương pháp đào tạo và thành tựu của LHT ACADEMY.",
};

export default function AboutPage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#07172B] to-[#102B50] py-16 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="cyan">GIỚI THIỆU HỌC VIỆN</Badge>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold sm:text-5xl">
            LHT ACADEMY — Học Đúng Cách, Làm Chủ Tương Lai
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Chúng tôi xây dựng một môi trường học tập thực chiến, chuẩn mực và
            dễ áp dụng cho người Việt Nam trong 4 trụ cột năng lực cốt lõi: AI,
            Media, Tài chính và Bảo hiểm.
          </p>
        </div>
      </section>

      {/* Giảng viên & Hành trình đào tạo */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <Card className="p-8 lg:col-span-5 bg-[#07172B] text-white border-none">
            <Image
              src="/images/le-huy-toan.jpg"
              alt="Giảng viên Lê Huy Toàn"
              width={600}
              height={750}
              className="mb-6 h-80 w-full rounded-2xl object-cover object-top border border-white/15"
            />
            <p className="text-xs font-bold uppercase tracking-widest text-[#D6B15E]">
              Giảng viên chính &amp; Nhà sáng lập
            </p>
            <h2 className="mt-2 text-2xl font-extrabold">
              {INSTRUCTOR_PROFILE.name}
            </h2>
            <p className="mt-2 text-sm text-white/75">
              {INSTRUCTOR_PROFILE.tagline}
            </p>
            <div className="mt-6 space-y-3 border-t border-white/10 pt-6">
              {INSTRUCTOR_PROFILE.highlights.map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-sm text-white/85">
                  <CheckCircle2 className="h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-8 lg:col-span-7">
            <div>
              <h2 className="text-2xl font-extrabold text-[#07172B]">
                Hành trình đào tạo &amp; Triết lý giảng dạy
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#102B50]/80">
                {INSTRUCTOR_PROFILE.summary}
              </p>
              <p className="mt-3 text-base leading-relaxed text-[#102B50]/80">
                Từ thực tế đào tạo hàng trăm buổi cho nhân sự văn phòng, chủ
                doanh nghiệp, nhà sáng tạo nội dung và chuyên viên tư vấn tài
                chính – bảo hiểm, giảng viên Lê Huy Toàn nhận thấy rào cản lớn
                nhất không phải là thiếu thông tin, mà là thiếu một lộ trình hệ
                thống để chuyển hóa kiến thức thành kết quả công việc.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <Card className="p-6">
                <Target className="h-7 w-7 text-[#43C8F5]" />
                <h3 className="mt-4 text-lg font-bold text-[#07172B]">
                  Sứ mệnh
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#102B50]/75">
                  Giúp cá nhân và doanh nghiệp Việt Nam tiếp cận đúng phương
                  pháp ứng dụng AI, sáng tạo nội dung và quản trị tài chính –
                  bảo hiểm một cách minh bạch, thực tế.
                </p>
              </Card>
              <Card className="p-6">
                <Compass className="h-7 w-7 text-[#D6B15E]" />
                <h3 className="mt-4 text-lg font-bold text-[#07172B]">
                  Tầm nhìn
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#102B50]/75">
                  Trở thành học viện số đa chuyên ngành hàng đầu nơi học viên
                  vừa làm chủ công nghệ AI, vừa vững vàng năng lực tài chính và
                  xây dựng thương hiệu bền vững.
                </p>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Phương pháp & Thành tựu */}
      <section className="bg-white py-16 border-t border-[#102B50]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2">
            <Card className="p-8">
              <GraduationCap className="h-8 w-8 text-[#102B50]" />
              <h3 className="mt-4 text-xl font-extrabold text-[#07172B]">
                Phương pháp đào tạo 3 bước thực chiến
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-[#102B50]/80">
                <li>
                  <strong>1. Tư duy chuẩn (Why):</strong> Hiểu bản chất vấn đề
                  trước khi bấm nút hoặc dùng công cụ.
                </li>
                <li>
                  <strong>2. Quy trình mẫu (How):</strong> Thực hành theo từng
                  chương bài ngắn gọn, kèm tài liệu PDF và mẫu biểu tải về.
                </li>
                <li>
                  <strong>3. Đo lường kết quả (Apply):</strong> Làm bài tập,
                  kiểm tra năng lực và ứng dụng trực tiếp vào công việc.
                </li>
              </ul>
            </Card>

            <Card className="p-8">
              <Award className="h-8 w-8 text-[#D6B15E]" />
              <h3 className="mt-4 text-xl font-extrabold text-[#07172B]">
                Hoạt động đào tạo trọng tâm
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-[#102B50]/80">
                <li>
                  • Chương trình AI &amp; Automation cho đội ngũ văn phòng và
                  doanh nghiệp vừa và nhỏ.
                </li>
                <li>
                  • Workshop xây dựng thương hiệu cá nhân và sản xuất video AI
                  đa nền tảng.
                </li>
                <li>
                  • Huấn luyện hoạch định tài chính cá nhân và nâng chuẩn tư vấn
                  bảo hiểm nhân thọ hiện đại.
                </li>
              </ul>
              <div className="mt-6">
                <Link
                  href="/khoa-hoc"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#102B50] hover:text-[#43C8F5]"
                >
                  Khám phá thư viện khóa học
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
