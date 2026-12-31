import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const progressBodySchema = z.object({
  courseId: z.string().uuid(),
  lessonId: z.string().uuid(),
  lastPositionSeconds: z.number().int().min(0),
  watchedSeconds: z.number().int().min(0),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = progressBodySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const { courseId, lessonId, lastPositionSeconds, watchedSeconds } = parsed.data;

  // Verify lesson exists and user has RLS read access to it
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, duration_seconds, lesson_type")
    .eq("id", lessonId)
    .eq("course_id", courseId)
    .single();

  if (!lesson) {
    return NextResponse.json(
      { error: "Không có quyền truy cập bài học này." },
      { status: 403 }
    );
  }

  const { data: existing } = await supabase
    .from("lesson_progress")
    .select("watched_seconds, is_completed, completed_at")
    .eq("user_id", user.id)
    .eq("lesson_id", lessonId)
    .maybeSingle();

  const maxWatched = Math.max(existing?.watched_seconds ?? 0, watchedSeconds);
  const duration = lesson.duration_seconds || 0;

  // Completion rule: video requires >= 80% watched (or >= 10s if duration is 0)
  const meetsCompletionRule =
    duration > 0 ? maxWatched >= Math.floor(duration * 0.8) : maxWatched >= 10;

  const isCompleted = Boolean(existing?.is_completed || meetsCompletionRule);
  const completedAt =
    existing?.completed_at ?? (isCompleted ? new Date().toISOString() : null);

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      course_id: courseId,
      lesson_id: lessonId,
      last_position_seconds: lastPositionSeconds,
      watched_seconds: maxWatched,
      is_completed: isCompleted,
      completed_at: completedAt,
    },
    { onConflict: "user_id,lesson_id" }
  );

  if (error) {
    return NextResponse.json(
      { error: "Không thể lưu tiến độ: " + error.message },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    isCompleted,
    watchedSeconds: maxWatched,
  });
}
