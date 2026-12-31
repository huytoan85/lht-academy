"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import type { UserRole } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  role: UserRole;
}

const ADMIN_LINKS = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
  { href: "/admin/students", label: "Học viên", icon: Users },
  { href: "/admin/instructors", label: "Giảng viên", icon: GraduationCap },
  { href: "/admin/courses", label: "Khóa học (LMS)", icon: BookOpen },
  { href: "/admin/finance", label: "Doanh thu & Giao dịch", icon: TrendingUp },
  { href: "/admin/memberships", label: "Gói thành viên", icon: CreditCard },
  { href: "/admin/coupons", label: "Mã giảm giá", icon: Tag },
  { href: "/admin/learning-analytics", label: "Báo cáo học tập", icon: BarChart3 },
  { href: "/admin/notifications", label: "Thông báo", icon: Bell },
  { href: "/admin/settings", label: "Cấu hình & Audit Log", icon: Settings },
];

const INSTRUCTOR_LINKS = [
  { href: "/instructor", label: "Tổng quan Giảng viên", icon: LayoutDashboard, exact: true },
  { href: "/admin/courses", label: "Khóa học phụ trách", icon: BookOpen },
];

export function AdminSidebar({ role }: AdminSidebarProps) {
  const pathname = usePathname();
  const links = role === "admin" ? ADMIN_LINKS : INSTRUCTOR_LINKS;

  return (
    <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#102B50]/10 bg-[#07172B] text-white">
      <div className="p-4 lg:p-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#43C8F5]">
          {role === "admin" ? "ADMIN CONTROL CENTER" : "INSTRUCTOR STUDIO"}
        </p>
        <nav className="mt-4 flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {links.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-[#43C8F5] text-[#07172B]"
                    : "text-white/80 hover:bg-[#102B50] hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
