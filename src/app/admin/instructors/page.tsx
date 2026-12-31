import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import {
  InstructorsManagerClient,
  type InstructorRowView,
} from "@/components/admin/instructors-manager-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Quản lý giảng viên",
};

export default async function AdminInstructorsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [
    { data: profilesData },
    { data: coursesData },
    { data: assignedData },
    { data: enrollmentsData },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, instructor_title, instructor_bio")
      .in("role", ["instructor", "admin"])
      .order("created_at", { ascending: false }),
    supabase.from("courses").select("id, title, instructor_id"),
    supabase.from("course_instructors").select("course_id, instructor_id"),
    supabase
      .from("enrollments")
      .select("course_id")
      .eq("status", "active"),
  ]);

  const enrollmentCountByCourse = new Map<string, number>();
  for (const e of enrollmentsData ?? []) {
    enrollmentCountByCourse.set(
      e.course_id,
      (enrollmentCountByCourse.get(e.course_id) ?? 0) + 1
    );
  }

  const instructors: InstructorRowView[] = (profilesData ?? []).map((p) => {
    const extraCourseIds = new Set(
      (assignedData ?? [])
        .filter((a) => a.instructor_id === p.id)
        .map((a) => a.course_id)
    );
    const ownedCourses = (coursesData ?? []).filter(
      (c) => c.instructor_id === p.id || extraCourseIds.has(c.id)
    );
    const totalStudents = ownedCourses.reduce(
      (sum, c) => sum + (enrollmentCountByCourse.get(c.id) ?? 0),
      0
    );

    return {
      id: p.id,
      fullName: p.full_name,
      email: p.email,
      role: p.role,
      instructorTitle: p.instructor_title ?? "",
      instructorBio: p.instructor_bio ?? "",
      courseTitles: ownedCourses.map((c) => c.title),
      totalStudents,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="gold">QUẢN LÝ GIẢNG VIÊN</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
          Đội ngũ giảng viên ({instructors.length})
        </h1>
      </div>

      <InstructorsManagerClient
        instructors={instructors}
        courses={(coursesData ?? []).map((c) => ({ id: c.id, title: c.title }))}
      />
    </div>
  );
}
