import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkCourseAccess } from "@/lib/lms/entitlements";
import { resolveVideoPlaybackSource } from "@/lib/lms/video-provider";
import type { VideoProvider } from "@/lib/lms/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await context.params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // RLS already blocks unauthorized reads; double-check entitlement on server
  const { data: lesson } = await supabase
    .from("lessons")
    .select(
      "id, course_id, title, video_provider, video_url, video_playback_id, duration_seconds, is_preview"
    )
    .eq("id", lessonId)
    .maybeSingle();

  if (!lesson) {
    return NextResponse.json(
      { error: "Bạn chưa có quyền truy cập video này." },
      { status: 403 }
    );
  }

  const access = await checkCourseAccess(user.id, lesson.course_id);
  if (!access.hasAccess && !lesson.is_preview) {
    return NextResponse.json(
      { error: "Bạn chưa có quyền truy cập video này." },
      { status: 403 }
    );
  }

  const resolved = resolveVideoPlaybackSource(
    lesson.video_provider as VideoProvider | null,
    lesson.video_url || lesson.video_playback_id
  );

  if (!resolved) {
    return NextResponse.json(
      { error: "Video chưa được cấu hình nguồn phát hợp lệ." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    id: lesson.id,
    title: lesson.title,
    provider: resolved.provider,
    playbackUrl: resolved.playbackUrl,
    mode: resolved.mode,
    durationSeconds: lesson.duration_seconds,
    notice: resolved.notice ?? null,
  });
}
