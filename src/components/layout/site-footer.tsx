import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { ACADEMIES } from "@/lib/data/academies";

export function SiteFooter() {
  return (
    <footer className="bg-[#07172B] text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div>
              <p className="text-lg font-extrabold tracking-wider text-white">
                LHT ACADEMY
              </p>
              <p className="text-xs font-semibold tracking-widest text-[#D6B15E] mt-1">
                HỌC ĐÚNG CÁCH – LÀM CHỦ TƯƠNG LAI
              </p>
            </div>
            <p className="text-sm leading-relaxed text-white/70">
              Học viện đào tạo trực tuyến chuyên sâu về Trí tuệ nhân tạo, Sáng
              tạo nội dung, Tài chính cá nhân và Bảo hiểm hiện đại dành cho người
              Việt Nam.
            </p>
          </div>

          {/* 4 Học viện */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#43C8F5]">
              Học viện chuyên đề
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              {ACADEMIES.map((academy) => (
                <li key={academy.slug}>
                  <Link
                    href={`/hoc-vien/${academy.slug}`}
                    className="transition-colors hover:text-[#43C8F5]"
                  >
                    {academy.code}. {academy.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Liên kết nhanh */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#43C8F5]">
              Nền tảng học tập
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/gioi-thieu" className="hover:text-[#43C8F5]">
                  Giới thiệu giảng viên
                </Link>
              </li>
              <li>
                <Link href="/khoa-hoc" className="hover:text-[#43C8F5]">
                  Thư viện khóa học
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#43C8F5]">
                  Đăng ký thành viên
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#43C8F5]">
                  Đăng nhập học viên
                </Link>
              </li>
            </ul>
          </div>

          {/* Liên hệ */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#43C8F5]">
              Thông tin liên hệ
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-[#D6B15E] mt-0.5 shrink-0" />
                <a
                  href="mailto:lienhe@lhtacademy.vn"
                  className="hover:text-[#43C8F5]"
                >
                  lienhe@lhtacademy.vn
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#D6B15E] mt-0.5 shrink-0" />
                <a href="tel:0933750577" className="hover:text-[#43C8F5]">
                  Hotline: 0933750577
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0" />
                <a
                  href="https://zalo.me/0933750577"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#43C8F5]"
                >
                  Zalo: 0933750577
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#D6B15E] mt-0.5 shrink-0" />
                <span>Đào tạo trực tuyến toàn quốc – Việt Nam</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/55 sm:flex-row">
          <p>
            © {new Date().getFullYear()} LHT ACADEMY (LHT ACADEMY). Bảo
            lưu mọi quyền.
          </p>
          <p>Phase 2 • Next.js App Router &amp; Supabase Auth + RLS</p>
        </div>
      </div>
    </footer>
  );
}
