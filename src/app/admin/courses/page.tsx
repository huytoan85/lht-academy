import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import { getDefaultDashboardPath } from "@/lib/auth/types";
import type { CourseCategory, CourseRecord } from "@/lib/lms/types";
import { AdminCoursesClient } from "@/components/lms/admin-courses-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Quản trị khóa học",
  description: "Tạo và quản lý khóa học trên hệ thống LMS LHT ACADEMY.",
};

export default async function AdminCoursesPage() {
  const profile = await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const isAdmin = profile.role === "admin";

  const [
    { data: categoriesData },
    { data: coursesData },
    { data: instructorsData },
    { data: enrollmentsData },
    { data: paidItemsData },
  ] = await Promise.all([
    supabase
      .from("course_categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("courses")
      .select("*")
      .order("created_at", { ascending: false }),
    isAdmin
      ? supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("role", ["admin", "instructor"])
          .eq("status", "active")
      : Promise.resolve({ data: [] }),
    supabase.from("enrollments").select("course_id").eq("status", "active"),
    isAdmin
      ? supabase
          .from("order_items")
          .select("course_id, unit_price_vnd, orders!inner(status)")
          .eq("item_type", "course")
          .eq("orders.status", "paid")
      : Promise.resolve({ data: [] }),
  ]);

  const enrollmentCounts: Record<string, number> = {};
  for (const e of enrollmentsData ?? []) {
    enrollmentCounts[e.course_id] = (enrollmentCounts[e.course_id] ?? 0) + 1;
  }

  const courseRevenues: Record<string, number> = {};
  for (const it of paidItemsData ?? []) {
    if (it.course_id) {
      courseRevenues[it.course_id] =
        (courseRevenues[it.course_id] ?? 0) + it.unit_price_vnd;
    }
  }

  let visibleCourses = (coursesData ?? []) as CourseRecord[];

  if (!isAdmin) {
    const { data: assignedRows } = await supabase
      .from("course_instructors")
      .select("course_id")
      .eq("instructor_id", profile.id);
    const assignedSet = new Set((assignedRows ?? []).map((r) => r.course_id));
    visibleCourses = visibleCourses.filter(
      (c) => c.instructor_id === profile.id || assignedSet.has(c.id)
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Link
          href={getDefaultDashboardPath(profile.role)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Dashboard
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Badge variant={isAdmin ? "gold" : "cyan"}>
            {isAdmin ? "ADMIN LMS" : "INSTRUCTOR LMS"}
          </Badge>
          <h1 className="text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Quản lý khóa học
          </h1>
        </div>
      </div>

      <AdminCoursesClient
        courses={visibleCourses}
        categories={(categoriesData ?? []) as CourseCategory[]}
        instructors={instructorsData ?? []}
        isAdmin={isAdmin}
        enrollmentCounts={enrollmentCounts}
        courseRevenues={courseRevenues}
      />
    </div>
  );
}
