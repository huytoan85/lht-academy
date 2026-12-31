import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, GraduationCap, LogOut, Shield, UserCog } from "lucide-react";
import { requireRole } from "@/lib/auth/server";
import { signOutAction } from "@/lib/auth/actions";
import { getRoleLabel } from "@/lib/auth/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Instructor Dashboard",
  description: "Khu vực quản lý đào tạo dành cho Giảng viên LHT ACADEMY.",
};

export default async function InstructorDashboardPage() {
  const profile = await requireRole(["instructor", "admin"]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Card className="bg-gradient-to-br from-[#07172B] to-[#102B50] p-6 sm:p-8 text-white border-none">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <Badge variant="gold">INSTRUCTOR WORKSPACE</Badge>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Xin chào Giảng viên, {profile.full_name || profile.email}
            </h1>
            <p className="mt-1 text-xs text-white/75">
              {getRoleLabel(profile.role)} • {profile.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {profile.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D6B15E] px-4 text-xs font-bold text-[#07172B] hover:bg-[#e1bf72]"
              >
                <Shield className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
            <Link
              href="/profile"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#43C8F5] px-4 text-xs font-bold text-[#07172B] hover:bg-[#5fd3f8]"
            >
              <UserCog className="h-4 w-4" />
              Hồ sơ giảng viên
            </Link>
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </Button>
            </form>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2.5 text-[#07172B]">
            <GraduationCap className="h-5 w-5 text-[#43C8F5]" />
            <h2 className="text-lg font-extrabold">
              Khu vực quản lý đào tạo
            </h2>
          </div>
          <p className="mt-2 text-sm text-[#102B50]/75">
            Tài khoản của bạn đã được cấp quyền <strong>INSTRUCTOR</strong> để
            quản lý nội dung chương học, video bài giảng và tài liệu cho các
            khóa học được phân công.
          </p>
          <div className="mt-5">
            <Link
              href="/admin/courses"
              className="inline-flex h-10 items-center rounded-xl bg-[#102B50] px-4 text-xs font-bold text-white hover:bg-[#173a6b]"
            >
              Mở Course Studio →
            </Link>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2.5 text-[#07172B]">
            <BookOpen className="h-5 w-5 text-[#D6B15E]" />
            <h2 className="text-lg font-extrabold">
              Danh sách khóa học phụ trách
            </h2>
          </div>
          <p className="mt-2 text-sm text-[#102B50]/75">
            Chưa có khóa học được đồng bộ trong database (sẵn sàng cho PHASE 3).
          </p>
          <div className="mt-4">
            <Link
              href="/dashboard"
              className="text-xs font-bold text-[#102B50] hover:text-[#43C8F5]"
            >
              Chuyển sang góc nhìn Học viên →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
