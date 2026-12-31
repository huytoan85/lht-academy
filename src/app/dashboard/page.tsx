import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LineChart,
  LogOut,
  Shield,
  UserCog,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth/server";
import { signOutAction } from "@/lib/auth/actions";
import { getRoleLabel, getStatusLabel } from "@/lib/auth/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard Học viên",
  description: "Khu vực học tập cá nhân tại LHT ACADEMY.",
};

interface StudentDashboardProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function StudentDashboardPage({
  searchParams,
}: StudentDashboardProps) {
  const profile = await requireAuth();
  const params = await searchParams;
  const supabase = await createClient();
  const [{ count: enrolledCount }, { data: notificationsData }] =
    await Promise.all([
      supabase
        .from("enrollments")
        .select("*", { count: "exact", head: true })
        .eq("user_id", profile.id)
        .eq("status", "active"),
      supabase
        .from("notifications")
        .select("id, title, body, sent_at")
        .eq("status", "sent")
        .order("sent_at", { ascending: false })
        .limit(5),
    ]);
  const initials = (profile.full_name || profile.email)
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {params.error === "forbidden" && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>
            Bạn không có quyền truy cập khu vực vừa yêu cầu. Hệ thống đã chuyển
            hướng về trang phù hợp với vai trò tài khoản của bạn.
          </span>
        </div>
      )}

      {/* Welcome Header */}
      <Card className="bg-gradient-to-br from-[#07172B] to-[#102B50] p-6 sm:p-8 text-white border-none">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name || "Avatar"}
                className="h-16 w-16 rounded-2xl object-cover border border-white/20"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#43C8F5]/20 border border-[#43C8F5]/40 text-xl font-extrabold text-[#43C8F5]">
                {initials}
              </div>
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#43C8F5]">
                STUDENT DASHBOARD
              </p>
              <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                Xin chào, {profile.full_name || profile.email}
              </h1>
              <p className="mt-1 text-xs text-white/75">
                {getRoleLabel(profile.role)} •{" "}
                {getStatusLabel(profile.status)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {profile.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D6B15E] px-4 text-xs font-bold text-[#07172B] hover:bg-[#e1bf72]"
              >
                <Shield className="h-4 w-4" />
                Vào Admin Dashboard
              </Link>
            )}
            {(profile.role === "instructor" || profile.role === "admin") && (
              <Link
                href="/instructor"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
              >
                <GraduationCap className="h-4 w-4" />
                Khu vực Giảng viên
              </Link>
            )}
            <Link
              href="/profile"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#43C8F5] px-4 text-xs font-bold text-[#07172B] hover:bg-[#5fd3f8]"
            >
              <UserCog className="h-4 w-4" />
              Cập nhật hồ sơ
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

      {/* Account Info & Phase 3 Placeholders */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#07172B]">
              Thông tin tài khoản
            </h2>
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              Đã xác thực
            </Badge>
          </div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3 border-b border-[#102B50]/10 pb-2">
              <dt className="text-[#102B50]/65">Email</dt>
              <dd className="font-semibold text-[#07172B] truncate">
                {profile.email}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[#102B50]/10 pb-2">
              <dt className="text-[#102B50]/65">Số điện thoại</dt>
              <dd className="font-semibold text-[#07172B]">
                {profile.phone || "Chưa cập nhật"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#102B50]/65">Ngày tham gia</dt>
              <dd className="font-semibold text-[#07172B]">
                {new Date(profile.created_at).toLocaleDateString("vi-VN")}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#07172B]">
              Khóa học của tôi
            </h2>
            <BookOpen className="h-5 w-5 text-[#43C8F5]" />
          </div>
          <p className="mt-3 text-sm text-[#102B50]/75">
            Bạn đang có <strong>{enrolledCount ?? 0}</strong> khóa học đã được
            cấp quyền truy cập.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/my-learning"
              className="inline-flex h-10 items-center rounded-xl bg-[#43C8F5] px-4 text-xs font-bold text-[#07172B] hover:bg-[#5fd3f8]"
            >
              Vào khu vực học tập →
            </Link>
            <Link
              href="/courses"
              className="inline-flex h-10 items-center rounded-xl border border-[#102B50]/20 px-4 text-xs font-semibold text-[#102B50] hover:bg-[#F4F7FB]"
            >
              Xem khóa học
            </Link>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#07172B]">
              Tiến độ học tập
            </h2>
            <LineChart className="h-5 w-5 text-[#D6B15E]" />
          </div>
          <p className="mt-3 text-sm text-[#102B50]/75">
            Theo dõi tỷ lệ hoàn thành bài giảng và tiến độ học tập theo từng
            khóa học của bạn.
          </p>
          <div className="mt-5">
            <Link
              href="/my-learning"
              className="inline-flex h-10 items-center rounded-xl border border-[#102B50]/20 px-4 text-xs font-semibold text-[#102B50] hover:bg-[#F4F7FB]"
            >
              Xem tiến độ học tập →
            </Link>
          </div>
        </Card>
      </div>
      {/* Student Notifications */}
      {notificationsData && notificationsData.length > 0 && (
        <Card className="p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#07172B]">
            Thông báo từ Học viện
          </h2>
          <ul className="divide-y divide-[#102B50]/10 text-xs">
            {notificationsData.map((n) => (
              <li key={n.id} className="py-2.5">
                <p className="font-bold text-[#07172B]">{n.title}</p>
                <p className="mt-0.5 text-[#102B50]/75">{n.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
