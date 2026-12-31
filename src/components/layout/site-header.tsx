"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, User, X } from "lucide-react";
import { ACADEMIES } from "@/lib/data/academies";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getDefaultDashboardPath, type UserRole } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<{
    email: string;
    role: UserRole;
  } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();

    async function syncSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setAuthUser(null);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      setAuthUser({
        email: user.email ?? "",
        role: (profile?.role as UserRole | undefined) ?? "student",
      });
    }

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncSession();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setAuthUser(null);
    setMobileOpen(false);
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Trang chủ" },
    { href: "/gioi-thieu", label: "Giới thiệu" },
    { href: "/courses", label: "Thư viện khóa học" },
    { href: "/pricing", label: "Bảng giá" },
  ];

  const dashboardHref = authUser ? getDefaultDashboardPath(authUser.role) : "/dashboard";

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07172B]/95 backdrop-blur-md text-white">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 group"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#43C8F5] to-[#102B50] p-0.5 shadow-md shadow-[#43C8F5]/20">
            <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#07172B]">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-[#43C8F5]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path d="M4 6h16M12 6v13" strokeLinecap="round" />
                <path d="M16 12l4 7" stroke="#D6B15E" strokeLinecap="round" />
              </svg>
            </span>
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-wider text-white sm:text-base">
              LHT ACADEMY
            </span>
            <span className="hidden text-[10px] font-medium tracking-widest text-[#43C8F5] sm:block">
              HỌC ĐÚNG CÁCH – LÀM CHỦ TƯƠNG LAI
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-sm font-medium transition-colors hover:text-[#43C8F5]",
                pathname === item.href ? "text-[#43C8F5]" : "text-white/85"
              )}
            >
              {item.label}
            </Link>
          ))}

          <div className="relative group">
            <button
              type="button"
              className={cn(
                "inline-flex items-center gap-1 text-sm font-medium transition-colors hover:text-[#43C8F5] py-2",
                pathname.startsWith("/hoc-vien")
                  ? "text-[#43C8F5]"
                  : "text-white/85"
              )}
            >
              Học viện chuyên đề
              <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
            </button>
            <div className="invisible absolute left-0 top-full w-72 rounded-2xl border border-white/10 bg-[#07172B] p-2 opacity-0 shadow-2xl transition-all duration-150 group-hover:visible group-hover:opacity-100">
              {ACADEMIES.map((academy) => (
                <Link
                  key={academy.slug}
                  href={`/hoc-vien/${academy.slug}`}
                  className="block rounded-xl p-3 transition-colors hover:bg-[#102B50]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#43C8F5]">
                      {academy.code}. {academy.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-white/70 line-clamp-1">
                    {academy.tagline}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-3 lg:flex">
          {authUser ? (
            <>
              <Link
                href="/my-learning"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
              >
                Học tập
              </Link>
              <Link
                href="/my-orders"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
              >
                Đơn hàng
              </Link>
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#43C8F5] px-4 py-2 text-sm font-semibold text-[#07172B] hover:bg-[#5fd3f8]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
              >
                <User className="h-4 w-4" />
                Hồ sơ
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-sm font-medium text-white/85 hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-[#43C8F5] px-4 py-2.5 text-sm font-semibold text-[#07172B] shadow-md shadow-[#43C8F5]/20 transition-colors hover:bg-[#5fd3f8]"
              >
                Đăng ký học ngay
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white lg:hidden"
          aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#07172B] px-4 py-5 lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block rounded-xl px-3 py-2.5 text-sm font-medium",
                  pathname === item.href
                    ? "bg-[#102B50] text-[#43C8F5]"
                    : "text-white/85 hover:bg-white/5"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-white/50">
              4 Học viện chuyên đề
            </p>
            <div className="mt-2 space-y-1">
              {ACADEMIES.map((academy) => (
                <Link
                  key={academy.slug}
                  href={`/hoc-vien/${academy.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm text-white/85 hover:bg-white/5"
                >
                  <span className="font-semibold text-[#43C8F5]">
                    {academy.code}.
                  </span>{" "}
                  {academy.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            {authUser ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center rounded-xl bg-[#43C8F5] text-sm font-semibold text-[#07172B]"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-11 items-center justify-center rounded-xl border border-white/20 text-sm font-medium text-white"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center rounded-xl border border-white/20 text-sm font-medium text-white"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center rounded-xl bg-[#43C8F5] text-sm font-semibold text-[#07172B]"
                >
                  Đăng ký ngay
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
