import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Cpu,
  Layers,
  LineChart,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import { ACADEMIES } from "@/lib/data/academies";
import {
  CATALOG_COURSES,
  FAQS,
  INSTRUCTOR_PROFILE,
  MEMBERSHIP_PLANS,
  TESTIMONIALS,
} from "@/lib/data/catalog";
import { CourseCard } from "@/components/courses/course-card";
import { FaqAccordion } from "@/components/home/faq-accordion";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatVND } from "@/lib/utils";

const academyIcons = {
  "ai-academy": Cpu,
  "media-academy": Video,
  "finance-academy": LineChart,
  "insurance-academy": ShieldCheck,
};

export default function HomePage() {
  const featuredCourses = CATALOG_COURSES.filter((c) => c.isFeatured).slice(0, 3);
  const newestCourses = CATALOG_COURSES.filter((c) => c.isNewest).slice(0, 3);

  return (
    <div className="flex flex-col">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#07172B] via-[#102B50] to-[#0b203d] text-white">
        <div className="bg-academy-grid absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#43C8F5]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-10 h-72 w-72 rounded-full bg-[#D6B15E]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#43C8F5]/30 bg-[#43C8F5]/10 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#43C8F5]">
              <Sparkles className="h-3.5 w-3.5 text-[#D6B15E]" />
              NỀN TẢNG ĐÀO TẠO TRỰC TUYẾN CHUẨN CHUYÊN GIA
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
              HỌC ĐÚNG CÁCH –{" "}
              <span className="text-[#43C8F5]">LÀM CHỦ TƯƠNG LAI</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              <strong className="text-white">LHT ACADEMY</strong> là học viện
              đào tạo trực tuyến chuyên sâu về{" "}
              <span className="text-[#43C8F5] font-medium">Trí tuệ nhân tạo</span>,{" "}
              <span className="text-[#D6B15E] font-medium">Sáng tạo nội dung</span>,{" "}
              <span className="text-[#43C8F5] font-medium">Tài chính cá nhân</span>{" "}
              và <span className="text-[#D6B15E] font-medium">Bảo hiểm</span> —
              giúp bạn nâng cấp năng lực thực chiến trong kỷ nguyên số.
            </p>

            <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
              <Link
                href="/dang-ky"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#43C8F5] px-7 text-base font-bold text-[#07172B] shadow-lg shadow-[#43C8F5]/25 transition-all hover:bg-[#5cd2fa]"
              >
                Đăng ký học ngay
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/khoa-hoc"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-7 text-base font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/15"
              >
                <PlayCircle className="h-4 w-4 text-[#D6B15E]" />
                Khám phá khóa học
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
              <div>
                <p className="text-xl font-extrabold text-[#43C8F5]">4 Học viện</p>
                <p className="text-xs text-white/70">AI • Media • Finance • Insurance</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-[#D6B15E]">Thực chiến</p>
                <p className="text-xs text-white/70">Video HD, PDF &amp; Bài tập mẫu</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xl font-extrabold text-white">Linh hoạt</p>
                <p className="text-xs text-white/70">Gói thành viên hoặc mua lẻ</p>
              </div>
            </div>
          </div>

          {/* Right Preview Panel */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-[#07172B]/80 p-6 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#43C8F5]">
                    Hệ sinh thái đào tạo
                  </p>
                  <p className="text-lg font-bold text-white">
                    LHT ACADEMY LMS
                  </p>
                </div>
                <span className="rounded-full bg-[#D6B15E]/20 px-3 py-1 text-xs font-bold text-[#D6B15E]">
                  4 Chuyên ngành
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {ACADEMIES.map((academy) => {
                  const Icon = academyIcons[academy.slug];
                  return (
                    <Link
                      key={academy.slug}
                      href={`/hoc-vien/${academy.slug}`}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#102B50]/60 p-3.5 transition-all hover:border-[#43C8F5]/50 hover:bg-[#102B50]"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#43C8F5]">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-white">
                            {academy.code}. {academy.name}
                          </p>
                          <p className="text-xs text-white/65 line-clamp-1">
                            {academy.topics.slice(0, 3).join(" • ")}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-white/50 shrink-0" />
                    </Link>
                  );
                })}
              </div>

              <div className="mt-5 rounded-2xl border border-[#43C8F5]/20 bg-[#43C8F5]/10 p-4 text-xs text-white/85">
                <span className="font-bold text-[#43C8F5]">Kiến trúc thực tế:</span>{" "}
                Hỗ trợ học theo lộ trình, theo dõi tiến độ từng bài học, làm bài
                kiểm tra và cấp chứng nhận hoàn thành.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FOUR ACADEMIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Badge variant="cyan">4 HỌC VIỆN CHUYÊN ĐỀ</Badge>
            <h2 className="mt-3 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
              Lộ trình đào tạo toàn diện cho kỷ nguyên số
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#102B50]/75 sm:text-base">
              Mỗi học viện được thiết kế thành một hệ thống kỹ năng chuyên sâu,
              kết hợp giữa tư duy nền tảng, công cụ AI và ứng dụng thực tế tại Việt Nam.
            </p>
          </div>
          <Link
            href="/khoa-hoc"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#102B50] hover:text-[#43C8F5]"
          >
            Xem tất cả khóa học
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {ACADEMIES.map((academy) => {
            const Icon = academyIcons[academy.slug];
            return (
              <Card
                key={academy.slug}
                className="flex flex-col p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-[#43C8F5]/40"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#102B50] text-[#43C8F5]">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="text-2xl font-extrabold text-[#102B50]/15">
                    {academy.code}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-[#07172B]">
                  {academy.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#102B50]/75">
                  {academy.tagline}
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-[#102B50]/80">
                  {academy.topics.slice(0, 4).map((topic) => (
                    <li key={topic} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#43C8F5]" />
                      {topic}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-6">
                  <Link
                    href={`/hoc-vien/${academy.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#102B50] hover:text-[#43C8F5]"
                  >
                    Khám phá chuyên đề
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. FEATURED COURSES */}
      <section className="bg-white py-16 lg:py-20 border-y border-[#102B50]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="gold">KHÓA HỌC NỔI BẬT</Badge>
              <h2 className="mt-3 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
                Chương trình được học viên quan tâm nhiều nhất
              </h2>
            </div>
            <Link
              href="/khoa-hoc"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#102B50] hover:text-[#43C8F5]"
            >
              Vào thư viện khóa học
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. INSTRUCTOR SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 rounded-3xl bg-[#07172B] p-8 text-white sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#102B50] to-[#07172B] p-8">
              <div className="bg-academy-grid absolute inset-0 opacity-60" />
              <div className="relative space-y-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#43C8F5]/15 border border-[#43C8F5]/40 text-2xl font-extrabold text-[#43C8F5]">
                  LHT
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#D6B15E]">
                    Giảng viên &amp; Nhà sáng lập
                  </p>
                  <h3 className="mt-1 text-2xl font-extrabold text-white">
                    {INSTRUCTOR_PROFILE.name}
                  </h3>
                  <p className="mt-1 text-sm text-white/75">
                    {INSTRUCTOR_PROFILE.tagline}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <Badge variant="cyan">GIỚI THIỆU GIẢNG VIÊN</Badge>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              {INSTRUCTOR_PROFILE.title}
            </h2>
            <p className="text-sm leading-relaxed text-white/80 sm:text-base">
              {INSTRUCTOR_PROFILE.summary}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {INSTRUCTOR_PROFILE.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-white/85">
                  <CheckCircle2 className="h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                href="/gioi-thieu"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D6B15E] px-5 py-3 text-sm font-bold text-[#07172B] transition-colors hover:bg-[#e1bf72]"
              >
                Tìm hiểu hành trình đào tạo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. NEWEST COURSES */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="navy">KHÓA HỌC MỚI NHẤT</Badge>
            <h2 className="mt-3 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
              Cập nhật kiến thức &amp; công cụ mới nhất
            </h2>
          </div>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {newestCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>

      {/* 6. BENEFITS & MEMBERSHIP PLANS */}
      <section className="bg-white py-16 lg:py-20 border-y border-[#102B50]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="cyan">LỢI ÍCH &amp; MÔ HÌNH THÀNH VIÊN</Badge>
            <h2 className="mt-3 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
              Chọn gói thành viên phù hợp hoặc mua lẻ từng khóa học
            </h2>
            <p className="mt-3 text-sm text-[#102B50]/75 sm:text-base">
              Hệ thống phân quyền linh hoạt: bắt đầu miễn phí, nâng cấp lên BASIC
              hoặc PREMIUM, hoặc sở hữu riêng từng khóa học chuyên sâu.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Bot,
                title: "Ứng dụng AI thực tế",
                desc: "Không lý thuyết khô khan, tập trung vào quy trình làm việc hàng ngày.",
              },
              {
                icon: Layers,
                title: "Tài liệu & Mẫu biểu",
                desc: "Tải kèm PDF hướng dẫn, prompt mẫu và bảng tính hoạch định.",
              },
              {
                icon: BookOpenCheck,
                title: "Theo dõi tiến độ",
                desc: "Dashboard cá nhân lưu lịch sử học tập và bài kiểm tra đánh giá.",
              },
              {
                icon: Award,
                title: "Chứng nhận hoàn thành",
                desc: "Cấp chứng nhận điện tử khi hoàn thành chương trình đủ điều kiện.",
              },
            ].map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-2xl bg-[#F4F7FB] p-6 border border-[#102B50]/10"
              >
                <benefit.icon className="h-7 w-7 text-[#102B50]" />
                <h3 className="mt-4 text-base font-bold text-[#07172B]">
                  {benefit.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#102B50]/75">{benefit.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {MEMBERSHIP_PLANS.map((plan) => (
              <Card
                key={plan.code}
                className={
                  plan.highlighted
                    ? "relative flex flex-col border-2 border-[#D6B15E] bg-[#07172B] p-8 text-white shadow-xl"
                    : "flex flex-col p-8"
                }
              >
                {plan.highlighted && (
                  <span className="absolute -top-3.5 right-6 rounded-full bg-[#D6B15E] px-3.5 py-1 text-xs font-extrabold text-[#07172B]">
                    KHUYÊN DÙNG
                  </span>
                )}
                <p
                  className={
                    plan.highlighted
                      ? "text-xs font-bold tracking-widest text-[#43C8F5]"
                      : "text-xs font-bold tracking-widest text-[#102B50]/60"
                  }
                >
                  GÓI {plan.code}
                </p>
                <h3 className="mt-2 text-2xl font-extrabold">{plan.name}</h3>
                <p
                  className={
                    plan.highlighted
                      ? "mt-2 text-sm text-white/75"
                      : "mt-2 text-sm text-[#102B50]/75"
                  }
                >
                  {plan.description}
                </p>
                <div className="mt-6 border-y border-current/10 py-4">
                  <p className="text-3xl font-extrabold">
                    {formatVND(plan.priceVnd)}
                  </p>
                  <p
                    className={
                      plan.highlighted
                        ? "mt-1 text-xs text-white/65"
                        : "mt-1 text-xs text-[#102B50]/60"
                    }
                  >
                    {plan.billingLabel}
                  </p>
                </div>

                <ul className="mt-6 space-y-3 text-sm">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={
                          plan.highlighted
                            ? "h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0"
                            : "h-4 w-4 text-[#102B50] mt-0.5 shrink-0"
                        }
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <Link
                    href="/dang-ky"
                    className={
                      plan.highlighted
                        ? "flex h-11 w-full items-center justify-center rounded-xl bg-[#43C8F5] font-bold text-[#07172B] hover:bg-[#5fd3f8]"
                        : "flex h-11 w-full items-center justify-center rounded-xl bg-[#102B50] font-semibold text-white hover:bg-[#173a6b]"
                    }
                  >
                    {plan.priceVnd === 0 ? "Đăng ký miễn phí" : "Đăng ký gói này"}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <Badge variant="gold">ĐÁNH GIÁ HỌC VIÊN</Badge>
          <h2 className="mt-3 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Học viên nói gì về trải nghiệm tại LHT ACADEMY
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <Badge variant="cyan">{item.academy}</Badge>
                  <Users className="h-4 w-4 text-[#102B50]/40" />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#102B50]/85">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>
              <div className="mt-6 border-t border-[#102B50]/10 pt-4">
                <p className="font-bold text-[#07172B]">{item.name}</p>
                <p className="text-xs text-[#102B50]/65">{item.role}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="text-center mb-10">
          <Badge variant="navy">CÂU HỎI THƯỜNG GẶP</Badge>
          <h2 className="mt-3 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Giải đáp nhanh trước khi bắt đầu
          </h2>
        </div>
        <FaqAccordion items={FAQS} />
      </section>
    </div>
  );
}
