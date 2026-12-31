import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import type { UserStatus } from "@/lib/auth/types";
import {
  StudentsManagerClient,
  type StudentRowView,
} from "@/components/admin/students-manager-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Quản lý học viên",
};

export default async function AdminStudentsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [
    { data: studentsData },
    { data: subsData },
    { data: plansData },
    { data: enrollmentsData },
    { data: coursesData },
    { data: lessonsData },
    { data: progressData },
    { data: ordersData },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, status, created_at")
      .eq("role", "student")
      .order("created_at", { ascending: false }),
    supabase
      .from("subscriptions")
      .select("user_id, plan_id, status, expires_at")
      .eq("status", "active"),
    supabase.from("membership_plans").select("id, code"),
    supabase
      .from("enrollments")
      .select("id, user_id, course_id, status"),
    supabase.from("courses").select("id, title"),
    supabase
      .from("lessons")
      .select("id, course_id")
      .eq("is_published", true),
    supabase
      .from("lesson_progress")
      .select("user_id, course_id, is_completed")
      .eq("is_completed", true),
    supabase
      .from("orders")
      .select("user_id, order_code, total_vnd, status, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const planCodeMap = new Map((plansData ?? []).map((p) => [p.id, p.code]));
  const courseTitleMap = new Map((coursesData ?? []).map((c) => [c.id, c.title]));

  const lessonCountByCourse = new Map<string, number>();
  for (const l of lessonsData ?? []) {
    lessonCountByCourse.set(
      l.course_id,
      (lessonCountByCourse.get(l.course_id) ?? 0) + 1
    );
  }

  const students: StudentRowView[] = (studentsData ?? []).map((s) => {
    const activeSub = (subsData ?? []).find(
      (sub) =>
        sub.user_id === s.id &&
        (!sub.expires_at || sub.expires_at > nowIso)
    );
    const planCode = activeSub
      ? planCodeMap.get(activeSub.plan_id) ?? "FREE"
      : "NONE";

    const stuEnrollments = (enrollmentsData ?? [])
      .filter((e) => e.user_id === s.id)
      .map((e) => {
        const completedLessons = (progressData ?? []).filter(
          (p) => p.user_id === s.id && p.course_id === e.course_id
        ).length;
        return {
          enrollmentId: e.id,
          courseId: e.course_id,
          courseTitle: courseTitleMap.get(e.course_id) ?? e.course_id,
          status: e.status,
          completedLessons,
          totalLessons: lessonCountByCourse.get(e.course_id) ?? 0,
        };
      });

    const stuOrders = (ordersData ?? [])
      .filter((o) => o.user_id === s.id)
      .map((o) => ({
        orderCode: o.order_code,
        totalVnd: o.total_vnd,
        status: o.status,
        createdAt: o.created_at,
      }));

    return {
      id: s.id,
      fullName: s.full_name,
      email: s.email,
      phone: s.phone,
      status: s.status as UserStatus,
      createdAt: s.created_at,
      planCode,
      enrollments: stuEnrollments,
      orders: stuOrders,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="cyan">QUẢN LÝ HỌC VIÊN</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
          Danh sách học viên ({students.length})
        </h1>
      </div>

      <StudentsManagerClient
        students={students}
        courses={coursesData ?? []}
      />
    </div>
  );
}
