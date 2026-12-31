import type { Metadata } from "next";
import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import { LearningAnalyticsCharts } from "@/components/admin/learning-analytics-charts";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Báo cáo học tập",
};

export default async function AdminLearningAnalyticsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [
    { data: coursesData },
    { data: lessonsData },
    { data: enrollmentsData },
    { data: progressData },
    { data: profilesData },
  ] = await Promise.all([
    supabase.from("courses").select("id, title"),
    supabase
      .from("lessons")
      .select("id, course_id, title")
      .eq("is_published", true),
    supabase
      .from("enrollments")
      .select("user_id, course_id, status")
      .eq("status", "active"),
    supabase
      .from("lesson_progress")
      .select("user_id, course_id, lesson_id, is_completed, updated_at"),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const courses = coursesData ?? [];
  const lessons = lessonsData ?? [];
  const enrollments = enrollmentsData ?? [];
  const progress = progressData ?? [];
  const profileMap = new Map((profilesData ?? []).map((p) => [p.id, p]));
  const courseMap = new Map(courses.map((c) => [c.id, c.title]));

  const lessonsPerCourse = new Map<string, number>();
  for (const l of lessons) {
    lessonsPerCourse.set(l.course_id, (lessonsPerCourse.get(l.course_id) ?? 0) + 1);
  }

  let completedEnrollments = 0;
  let inProgressEnrollments = 0;

  const studentProgressRows = enrollments.map((e) => {
    const total = lessonsPerCourse.get(e.course_id) ?? 0;
    const done = progress.filter(
      (p) =>
        p.user_id === e.user_id && p.course_id === e.course_id && p.is_completed
    ).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    if (total > 0 && pct === 100) completedEnrollments++;
    else inProgressEnrollments++;

    const stu = profileMap.get(e.user_id);
    return {
      studentName: stu?.full_name || stu?.email || e.user_id,
      studentEmail: stu?.email || "",
      courseTitle: courseMap.get(e.course_id) || e.course_id,
      done,
      total,
      pct,
    };
  });

  const overallCompletionRate =
    enrollments.length > 0
      ? Math.round((completedEnrollments / enrollments.length) * 100)
      : 0;

  // Top courses & completion rate by course
  const courseStats = courses.map((c) => {
    const cEnrolls = enrollments.filter((e) => e.course_id === c.id);
    const total = lessonsPerCourse.get(c.id) ?? 0;
    let cDone = 0;
    for (const e of cEnrolls) {
      const done = progress.filter(
        (p) =>
          p.user_id === e.user_id && p.course_id === c.id && p.is_completed
      ).length;
      if (total > 0 && done >= total) cDone++;
    }
    return {
      id: c.id,
      course: c.title.slice(0, 22),
      fullTitle: c.title,
      enrollCount: cEnrolls.length,
      completionRate:
        cEnrolls.length > 0 ? Math.round((cDone / cEnrolls.length) * 100) : 0,
    };
  });

  const topCourses = [...courseStats]
    .sort((a, b) => b.enrollCount - a.enrollCount)
    .slice(0, 5);

  // Drop-off lessons (started but not completed)
  const dropOffLessons = lessons
    .map((l) => {
      const rows = progress.filter((p) => p.lesson_id === l.id);
      const started = rows.length;
      const incomplete = rows.filter((r) => !r.is_completed).length;
      return {
        id: l.id,
        title: l.title,
        courseTitle: courseMap.get(l.course_id) || "",
        started,
        incomplete,
        dropOffRate: started > 0 ? Math.round((incomplete / started) * 100) : 0,
      };
    })
    .filter((x) => x.started > 0)
    .sort((a, b) => b.dropOffRate - a.dropOffRate)
    .slice(0, 5);

  // Activity by day
  const dayMap = new Map<string, number>();
  for (const p of progress) {
    const d = p.updated_at.slice(0, 10);
    dayMap.set(d, (dayMap.get(d) ?? 0) + 1);
  }
  const activityByDay = Array.from(dayMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, actions]) => ({ date, actions }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="cyan">LEARNING ANALYTICS</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Báo cáo học tập
          </h1>
        </div>
        <a
          href="/api/admin/export?type=learning"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#102B50] px-4 text-xs font-bold text-white"
        >
          <Download className="h-4 w-4" />
          Xuất báo cáo học tập CSV
        </a>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Tổng lượt đăng ký học
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#07172B]">
            {enrollments.length}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Đang học
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#43C8F5]">
            {inProgressEnrollments}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Đã hoàn thành
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            {completedEnrollments}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Tỷ lệ hoàn thành chung
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#102B50]">
            {overallCompletionRate}%
          </p>
        </Card>
      </div>

      <LearningAnalyticsCharts
        completionByCourse={courseStats.map((c) => ({
          course: c.course,
          completionRate: c.completionRate,
        }))}
        activityByDay={activityByDay}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#07172B]">
            Khóa học có lượt đăng ký cao nhất
          </h2>
          {topCourses.length === 0 ? (
            <p className="text-xs text-[#102B50]/60">Chưa có dữ liệu khóa học.</p>
          ) : (
            <ul className="divide-y divide-[#102B50]/10 text-xs">
              {topCourses.map((c) => (
                <li key={c.id} className="flex justify-between py-2.5">
                  <span className="font-semibold">{c.fullTitle}</span>
                  <span>
                    <strong>{c.enrollCount}</strong> học viên ({c.completionRate}%
                    hoàn thành)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#07172B]">
            Bài học có tỷ lệ bỏ dở cao
          </h2>
          {dropOffLessons.length === 0 ? (
            <p className="text-xs text-[#102B50]/60">
              Chưa đủ dữ liệu bài học đang học dở.
            </p>
          ) : (
            <ul className="divide-y divide-[#102B50]/10 text-xs">
              {dropOffLessons.map((l) => (
                <li key={l.id} className="flex justify-between py-2.5">
                  <div>
                    <p className="font-semibold">{l.title}</p>
                    <p className="text-[#102B50]/60">{l.courseTitle}</p>
                  </div>
                  <Badge variant="gold">
                    {l.dropOffRate}% chưa xong ({l.incomplete}/{l.started})
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Student Progress Table */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#07172B]">
          Tiến độ học tập theo từng học viên
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
              <tr>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Khóa học</th>
                <th className="px-4 py-3">Bài hoàn thành</th>
                <th className="px-4 py-3">Tiến độ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#102B50]/10">
              {studentProgressRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-[#102B50]/60">
                    Chưa có dữ liệu ghi danh.
                  </td>
                </tr>
              ) : (
                studentProgressRows.slice(0, 50).map((r, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3">
                      <p className="font-bold">{r.studentName}</p>
                      <p className="text-[#102B50]/65">{r.studentEmail}</p>
                    </td>
                    <td className="px-4 py-3">{r.courseTitle}</td>
                    <td className="px-4 py-3">
                      {r.done}/{r.total}
                    </td>
                    <td className="px-4 py-3 font-bold">{r.pct}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
