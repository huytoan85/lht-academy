import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  // RLS on `lessons` ensures only entitled/managing/preview users can read the row
  const { data: lesson, error } = await supabase
    .from("lessons")
    .select("id, attachment_path, attachment_name")
    .eq("id", lessonId)
    .single();

  if (error || !lesson || !lesson.attachment_path) {
    return NextResponse.json(
      { error: "Không tìm thấy tài liệu hoặc bạn không có quyền truy cập." },
      { status: 403 }
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("course-materials")
    .createSignedUrl(lesson.attachment_path, 60, {
      download: lesson.attachment_name || true,
    });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Không thể tạo liên kết tải tài liệu." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
