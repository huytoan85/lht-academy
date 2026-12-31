import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import type { CourseSection, LessonRecord } from "@/lib/lms/types";
import { VideoContentStudio } from "@/components/lms/video-content-studio";
import { Badge } from "@/components/ui/badge";

interface CourseContentPageProps {
  params: Promise<{ courseId: string }>;
}

export const metadata: Metadata = {
  title: "Quản lý Video & Chủ đề",
};

export default async function CourseContentPage({
  params,
}: CourseContentPageProps) {
  const { courseId } = await params;
  const profile = await requireRole(["admin", "instructor"]);
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, slug, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) notFound();

  if (profile.role !== "admin" && course.instructor_id !== profile.id) {
    const { data: assigned } = await supabase
      .from("course_instructors")
      .select("id")
      .eq("course_id", courseId)
      .eq("instructor_id", profile.id)
      .maybeSingle();
    if (!assigned) redirect("/admin/courses");
  }

  const [{ data: sectionsData }, { data: lessonsData }] = await Promise.all([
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
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href={`/admin/courses/${courseId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Course Studio
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Badge variant="cyan">VIDEO LMS STUDIO</Badge>
          <h1 className="text-2xl font-extrabold text-[#07172B]">
            {course.title}
          </h1>
        </div>
      </div>

      <VideoContentStudio
        courseId={courseId}
        initialSections={(sectionsData ?? []) as CourseSection[]}
        initialLessons={(lessonsData ?? []) as LessonRecord[]}
      />
    </div>
  );
}
