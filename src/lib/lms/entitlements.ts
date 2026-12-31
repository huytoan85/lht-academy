import { createClient } from "@/lib/supabase/server";

export interface CourseAccessResult {
  hasAccess: boolean;
  reason: "enrolled" | "membership" | "manager" | "none";
}

/**
 * Centralized server-side entitlement check for a course.
 * Checks:
 * 1. Admin or assigned Instructor
 * 2. Active non-expired individual enrollment
 * 3. Active non-expired membership subscription linked via plan_course_access
 */
export async function checkCourseAccess(
  userId: string,
  courseId: string
): Promise<CourseAccessResult> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [{ data: profile }, { data: course }, { data: assigned }, { data: enrollment }, { data: activeSubs }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("role, status")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("courses")
        .select("instructor_id")
        .eq("id", courseId)
        .maybeSingle(),
      supabase
        .from("course_instructors")
        .select("id")
        .eq("course_id", courseId)
        .eq("instructor_id", userId)
        .maybeSingle(),
      supabase
        .from("enrollments")
        .select("id, expires_at")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("subscriptions")
        .select("plan_id, expires_at")
        .eq("user_id", userId)
        .eq("status", "active"),
    ]);

  if (profile?.status === "active") {
    if (profile.role === "admin") {
      return { hasAccess: true, reason: "manager" };
    }
    if (
      profile.role === "instructor" &&
      (course?.instructor_id === userId || Boolean(assigned))
    ) {
      return { hasAccess: true, reason: "manager" };
    }
  }

  if (
    enrollment &&
    (!enrollment.expires_at || enrollment.expires_at > nowIso)
  ) {
    return { hasAccess: true, reason: "enrolled" };
  }

  const validPlanIds = (activeSubs ?? [])
    .filter((s) => !s.expires_at || s.expires_at > nowIso)
    .map((s) => s.plan_id);

  if (validPlanIds.length > 0) {
    const { data: planAccess } = await supabase
      .from("plan_course_access")
      .select("id")
      .eq("course_id", courseId)
      .in("plan_id", validPlanIds)
      .limit(1)
      .maybeSingle();

    if (planAccess) {
      return { hasAccess: true, reason: "membership" };
    }
  }

  return { hasAccess: false, reason: "none" };
}
