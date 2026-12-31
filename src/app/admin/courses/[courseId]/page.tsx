import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import type {
  CourseCategory,
  CourseRecord,
  CourseSection,
  LessonRecord,
} from "@/lib/lms/types";
import { CourseEditorForm } from "@/components/lms/course-editor-form";
import { CurriculumBuilder } from "@/components/lms/curriculum-builder";
import {
  EnrollmentManager,
  type EnrollmentRowView,
} from "@/components/lms/enrollment-manager";
import { Badge } from "@/components/ui/badge";

interface CourseStudioPageProps {
  params: Promise<{ courseId: string }>;
}

export const metadata: Metadata = {
  title: "Course Studio",
};

export default async function CourseStudioPage({
  params,
}: CourseStudioPageProps) {
  const { courseId } = await params;
  const profile = await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const isAdmin = profile.role === "admin";

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) notFound();

  const { data: assignedRows } = await supabase
    .from("course_instructors")
    .select("instructor_id")
    .eq("course_id", courseId);

  const assignedInstructorIds = (assignedRows ?? []).map(
    (r) => r.instructor_id
  );

  if (
    !isAdmin &&
    course.instructor_id !== profile.id &&
    !assignedInstructorIds.includes(profile.id)
  ) {
    redirect("/admin/courses");
  }

  const [
    { data: categoriesData },
    { data: instructorsData },
    { data: sectionsData },
    { data: lessonsData },
    { data: enrollmentsData },
  ] = await Promise.all([
    supabase
      .from("course_categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    isAdmin
      ? supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("role", ["admin", "instructor"])
          .eq("status", "active")
      : Promise.resolve({ data: [] }),
    supabase
      .from("course_sections")
      .select("*")
      .eq("course_id", courseId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lessons")
      .select("*")
      .eq("course_id", courseId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("enrollments")
      .select("id, user_id, source, status, enrolled_at")
      .eq("course_id", courseId)
      .order("enrolled_at", { ascending: false }),
  ]);

  const studentIds = Array.from(
    new Set((enrollmentsData ?? []).map((e) => e.user_id))
  );
  const { data: studentProfiles } =
    studentIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", studentIds)
      : { data: [] };

  const studentMap = new Map(
    (studentProfiles ?? []).map((s) => [s.id, s])
  );

  const enrollmentViews: EnrollmentRowView[] = (enrollmentsData ?? []).map(
    (e) => {
      const stu = studentMap.get(e.user_id);
      return {
        id: e.id,
        userId: e.user_id,
        fullName: stu?.full_name ?? "",
        email: stu?.email ?? e.user_id,
        source: e.source,
        status: e.status,
        enrolledAt: e.enrolled_at,
      };
    }
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Danh sách khóa học
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Badge variant="cyan">COURSE STUDIO</Badge>
            <h1 className="text-2xl font-extrabold text-[#07172B]">
              {course.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/courses/${courseId}/content`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#43C8F5] px-4 text-xs font-bold text-[#07172B] hover:bg-[#5fd3f8]"
          >
            Quản lý Video (YouTube / Google Drive)
          </Link>
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#102B50]/20 bg-white px-4 text-xs font-bold text-[#102B50] hover:bg-[#F4F7FB]"
          >
            <Eye className="h-4 w-4" />
            Xem trước trang khóa học
          </Link>
        </div>
      </div>

      <CourseEditorForm
        course={course as CourseRecord}
        categories={(categoriesData ?? []) as CourseCategory[]}
        instructors={instructorsData ?? []}
        assignedInstructorIds={assignedInstructorIds}
        isAdmin={isAdmin}
      />

      <CurriculumBuilder
        courseId={courseId}
        initialSections={(sectionsData ?? []) as CourseSection[]}
        initialLessons={(lessonsData ?? []) as LessonRecord[]}
      />

      <EnrollmentManager
        courseId={courseId}
        enrollments={enrollmentViews}
        isAdmin={isAdmin}
      />
    </div>
  );
}
