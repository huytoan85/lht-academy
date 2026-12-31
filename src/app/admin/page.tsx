import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import { parseDateRangeParams } from "@/lib/admin/date-range";
import type { AuditLogItem, UserProfile } from "@/lib/auth/types";
import { formatVND } from "@/lib/utils";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { AdminOverviewCharts } from "@/components/admin/admin-overview-charts";
import { UserManagementTable } from "@/components/admin/user-management-table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Trung tâm quản trị và phân tích kinh doanh LHT ACADEMY.",
};

interface AdminOverviewProps {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}

export default async function AdminDashboardPage({
  searchParams,
}: AdminOverviewProps) {
  const adminProfile = await requireRole(["admin"]);
  const params = await searchParams;
  const dateRange = parseDateRangeParams(params);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const monthStartIso = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  ).toISOString();

  const [
    { data: profilesData },
    { data: coursesData },
    { data: ordersData },
    { data: plansData },
    { data: subsData },
    { data: logsData },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("courses").select("id, status"),
    supabase
      .from("orders")
      .select("id, total_vnd, status, created_at, paid_at")
      .gte("created_at", dateRange.startIso)
      .lte("created_at", dateRange.endIso)
      .order("created_at", { ascending: true }),
    supabase.from("membership_plans").select("id, code"),
    supabase
      .from("subscriptions")
      .select("plan_id, status, expires_at")
      .eq("status", "active"),
    supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const users = (profilesData ?? []) as UserProfile[];
  const students = users.filter((u) => u.role === "student");
  const instructors = users.filter((u) => u.role === "instructor");
  const activeStudents = students.filter((u) => u.status === "active");
  const newStudentsThisMonth = students.filter(
    (u) => u.created_at >= monthStartIso
  );

  const courses = coursesData ?? [];
  const publishedCourses = courses.filter((c) => c.status === "published");

  const orders = ordersData ?? [];
  const paidOrders = orders.filter((o) => o.status === "paid");
  const realizedRevenue = paidOrders.reduce((sum, o) => sum + o.total_vnd, 0);

  const planCodeById = new Map((plansData ?? []).map((p) => [p.id, p.code]));
  const activeSubs = (subsData ?? []).filter(
    (s) => !s.expires_at || s.expires_at > nowIso
  );
  const basicCount = activeSubs.filter(
    (s) => planCodeById.get(s.plan_id) === "BASIC"
  ).length;
  const premiumCount = activeSubs.filter(
    (s) => planCodeById.get(s.plan_id) === "PREMIUM"
  ).length;
  const freeCount = activeSubs.filter(
    (s) => planCodeById.get(s.plan_id) === "FREE"
  ).length;

  // Build time-series charts from real DB rows
  const revByDay = new Map<string, number>();
  for (const o of paidOrders) {
    const day = (o.paid_at || o.created_at).slice(0, 10);
    revByDay.set(day, (revByDay.get(day) ?? 0) + o.total_vnd);
  }
  const revenueSeries = Array.from(revByDay.entries()).map(([date, revenue]) => ({
    date,
    revenue,
  }));

  const stuByDay = new Map<string, number>();
  for (const s of students) {
    if (s.created_at >= dateRange.startIso && s.created_at <= dateRange.endIso) {
      const day = s.created_at.slice(0, 10);
      stuByDay.set(day, (stuByDay.get(day) ?? 0) + 1);
    }
  }
  const studentGrowthSeries = Array.from(stuByDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, students: count }));

  const statusCountMap = new Map<string, number>();
  for (const o of orders) {
    statusCountMap.set(o.status, (statusCountMap.get(o.status) ?? 0) + 1);
  }
  const orderStatusDistribution = Array.from(statusCountMap.entries()).map(
    ([name, count]) => ({ name, count })
  );

  const logs = (logsData ?? []) as AuditLogItem[];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <Badge variant="gold">TỔNG QUAN HỌC VIỆN</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="text-xs text-[#102B50]/70">
            Khoảng dữ liệu: <strong>{dateRange.label}</strong>
          </p>
        </div>

        <DateRangeFilter
          range={dateRange.range}
          fromInput={dateRange.fromInput}
          toInput={dateRange.toInput}
        />
      </div>

      {/* 10 Real KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Tổng học viên
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#07172B]">
            {students.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Học viên hoạt động
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            {activeStudents.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Học viên mới tháng này
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#43C8F5]">
            {newStudentsThisMonth.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Tổng giảng viên
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#102B50]">
            {instructors.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Khóa học (Xuất bản / Tổng)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#07172B]">
            {publishedCourses.length} / {courses.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Tổng đơn hàng (trong kỳ)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#07172B]">
            {orders.length}
          </p>
        </Card>
        <Card className="p-4 sm:col-span-2">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Doanh thu thực nhận (Đơn đã thanh toán)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#102B50]">
            {formatVND(realizedRevenue)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Thành viên BASIC
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#43C8F5]">
            {basicCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Thành viên PREMIUM
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#D6B15E]">
            {premiumCount}
          </p>
        </Card>
      </div>

      {/* Charts */}
      <AdminOverviewCharts
        revenueSeries={revenueSeries}
        studentGrowthSeries={studentGrowthSeries}
        planDistribution={[
          { name: "FREE", value: freeCount },
          { name: "BASIC", value: basicCount },
          { name: "PREMIUM", value: premiumCount },
        ]}
        orderStatusDistribution={orderStatusDistribution}
      />

      {/* Quick User Role & Status Management */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#07172B]">
            Tài khoản gần đây &amp; Phân quyền nhanh
          </h2>
          <Link
            href="/admin/students"
            className="text-xs font-bold text-[#102B50] hover:text-[#43C8F5]"
          >
            Xem toàn bộ học viên →
          </Link>
        </div>
        <UserManagementTable
          users={users.slice(0, 15)}
          currentAdminId={adminProfile.id}
        />
      </div>

      {/* Recent Audit Logs */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#07172B]">
            Nhật ký quản trị gần đây
          </h2>
          <Link
            href="/admin/settings"
            className="text-xs font-bold text-[#102B50] hover:text-[#43C8F5]"
          >
            Xem toàn bộ Audit Log →
          </Link>
        </div>
        {logs.length === 0 ? (
          <p className="text-xs text-[#102B50]/65">Chưa có nhật ký nào.</p>
        ) : (
          <ul className="divide-y divide-[#102B50]/10 text-xs">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>
                  <strong>{log.action}</strong> •{" "}
                  <span className="text-[#102B50]/70">
                    {JSON.stringify(log.details)}
                  </span>
                </span>
                <span className="text-[#102B50]/60">
                  {new Date(log.created_at).toLocaleString("vi-VN")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
