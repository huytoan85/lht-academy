"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth/server";
import type { ActionResult } from "@/lib/auth/actions";
import { sanitizeLessonHtml } from "./sanitize";
import { slugifyVietnamese } from "./types";
import { parseVideoUrl } from "./video-provider";

const courseSchema = z.object({
  title: z.string().trim().min(3, "Tên khóa học tối thiểu 3 ký tự."),
  slug: z.string().trim().min(3, "Slug tối thiểu 3 ký tự."),
  shortDescription: z.string().trim().max(500).default(""),
  description: z.string().trim().default(""),
  thumbnailUrl: z.string().trim().optional().or(z.literal("")),
  categoryId: z.string().uuid("Danh mục không hợp lệ.").optional().or(z.literal("")),
  instructorId: z.string().uuid("Giảng viên không hợp lệ.").optional().or(z.literal("")),
  level: z.enum(["basic", "intermediate", "advanced"]).default("basic"),
  durationMinutes: z.coerce.number().int().min(0).default(0),
  priceVnd: z.coerce.number().int().min(0).default(0),
  salePriceVnd: z.coerce.number().int().min(0).nullable().optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  courseType: z.enum(["free", "paid"]).default("free"),
});

const sectionSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().trim().min(2, "Tên chương tối thiểu 2 ký tự."),
  description: z.string().trim().optional().or(z.literal("")),
});

const lessonSchema = z.object({
  courseId: z.string().uuid(),
  sectionId: z.string().uuid(),
  title: z.string().trim().min(2, "Tên bài học tối thiểu 2 ký tự."),
  description: z.string().trim().optional().or(z.literal("")),
  lessonType: z.enum([
    "video",
    "text",
    "pdf",
    "slide",
    "attachment",
    "assignment",
    "external_link",
  ]),
  contentHtml: z.string().optional().or(z.literal("")),
  videoProvider: z
    .enum([
      "youtube",
      "google_drive",
      "mux",
      "bunny_stream",
      "cloudflare_stream",
      "direct",
    ])
    .nullable()
    .optional(),
  videoUrl: z.string().trim().optional().or(z.literal("")),
  thumbnailUrl: z.string().trim().optional().or(z.literal("")),
  videoAssetId: z.string().trim().optional().or(z.literal("")),
  videoPlaybackId: z.string().trim().optional().or(z.literal("")),
  attachmentPath: z.string().trim().optional().or(z.literal("")),
  attachmentName: z.string().trim().optional().or(z.literal("")),
  externalUrl: z.string().trim().optional().or(z.literal("")),
  durationSeconds: z.coerce.number().int().min(0).default(0),
  isPreview: z.boolean().default(false),
  requirePreviousComplete: z.boolean().default(false),
  isPublished: z.boolean().default(false),
});

async function assertCanManageCourse(courseId: string) {
  const profile = await requireRole(["admin", "instructor"]);
  const supabase = await createClient();

  if (profile.role === "admin") {
    return { profile, supabase };
  }

  const [{ data: course }, { data: assigned }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, instructor_id")
      .eq("id", courseId)
      .maybeSingle(),
    supabase
      .from("course_instructors")
      .select("id")
      .eq("course_id", courseId)
      .eq("instructor_id", profile.id)
      .maybeSingle(),
  ]);

  if (!course || (course.instructor_id !== profile.id && !assigned)) {
    throw new Error("Bạn không được phân công quản lý khóa học này.");
  }

  return { profile, supabase };
}

export async function createCategoryAction(input: {
  name: string;
  description?: string;
}): Promise<ActionResult> {
  await requireRole(["admin"]);
  const name = input.name.trim();
  if (name.length < 2) {
    return { ok: false, message: "Tên danh mục tối thiểu 2 ký tự." };
  }

  const supabase = await createClient();
  const slug = slugifyVietnamese(name) || `category-${Date.now()}`;

  const { error } = await supabase.from("course_categories").insert({
    name,
    slug,
    description: input.description?.trim() || null,
  });

  if (error) {
    return { ok: false, message: "Không thể tạo danh mục: " + error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true, message: "Đã thêm danh mục mới." };
}

export async function createCourseAction(
  input: z.infer<typeof courseSchema>
): Promise<ActionResult & { courseId?: string }> {
  const profile = await requireRole(["admin"]);
  const parsed = courseSchema.safeParse({
    ...input,
    slug: input.slug || slugifyVietnamese(input.title),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dữ liệu khóa học không hợp lệ.",
    };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("courses")
    .insert({
      title: d.title,
      slug: d.slug,
      short_description: d.shortDescription,
      description: d.description,
      thumbnail_url: d.thumbnailUrl || null,
      category_id: d.categoryId || null,
      instructor_id: d.instructorId || profile.id,
      level: d.level,
      duration_minutes: d.durationMinutes,
      price_vnd: d.courseType === "free" ? 0 : d.priceVnd,
      sale_price_vnd: d.courseType === "free" ? null : d.salePriceVnd ?? null,
      status: d.status,
      course_type: d.courseType,
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, message: "Không thể tạo khóa học: " + error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true, message: "Đã tạo khóa học mới.", courseId: data.id };
}

export async function updateCourseAction(
  courseId: string,
  input: z.infer<typeof courseSchema>
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    const parsed = courseSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
      };
    }

    const d = parsed.data;
    const { error } = await supabase
      .from("courses")
      .update({
        title: d.title,
        slug: d.slug,
        short_description: d.shortDescription,
        description: d.description,
        thumbnail_url: d.thumbnailUrl || null,
        category_id: d.categoryId || null,
        instructor_id: d.instructorId || null,
        level: d.level,
        duration_minutes: d.durationMinutes,
        price_vnd: d.courseType === "free" ? 0 : d.priceVnd,
        sale_price_vnd: d.courseType === "free" ? null : d.salePriceVnd ?? null,
        status: d.status,
        course_type: d.courseType,
      })
      .eq("id", courseId);

    if (error) {
      return { ok: false, message: "Lỗi cập nhật khóa học: " + error.message };
    }

    revalidatePath("/admin/courses");
    revalidatePath(`/admin/courses/${courseId}`);
    revalidatePath("/courses");
    revalidatePath(`/courses/${d.slug}`);
    return { ok: true, message: "Đã lưu thông tin khóa học." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Không có quyền thực hiện.",
    };
  }
}

export async function updateCourseStatusAction(
  courseId: string,
  status: "draft" | "published" | "archived"
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    const { error } = await supabase
      .from("courses")
      .update({ status })
      .eq("id", courseId);

    if (error) {
      return { ok: false, message: error.message };
    }

    revalidatePath("/admin/courses");
    revalidatePath("/courses");
    return { ok: true, message: "Đã cập nhật trạng thái khóa học." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi phân quyền.",
    };
  }
}

export async function deleteCourseAction(
  courseId: string
): Promise<ActionResult> {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", courseId);

  if (error) {
    return { ok: false, message: "Không thể xóa khóa học: " + error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true, message: "Đã xóa khóa học." };
}

export async function assignInstructorAction(
  courseId: string,
  instructorId: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase.from("course_instructors").upsert(
    {
      course_id: courseId,
      instructor_id: instructorId,
      assigned_by: admin.id,
    },
    { onConflict: "course_id,instructor_id" }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, message: "Đã phân công giảng viên cho khóa học." };
}

export async function removeInstructorAction(
  courseId: string,
  instructorId: string
): Promise<ActionResult> {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("course_instructors")
    .delete()
    .eq("course_id", courseId)
    .eq("instructor_id", instructorId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, message: "Đã gỡ quyền giảng viên." };
}

export async function createSectionAction(
  input: z.infer<typeof sectionSchema>
): Promise<ActionResult> {
  try {
    const parsed = sectionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
      };
    }

    const { supabase } = await assertCanManageCourse(parsed.data.courseId);
    const { data: last } = await supabase
      .from("course_sections")
      .select("sort_order")
      .eq("course_id", parsed.data.courseId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextOrder = (last?.sort_order ?? 0) + 1;

    const { error } = await supabase.from("course_sections").insert({
      course_id: parsed.data.courseId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      sort_order: nextOrder,
    });

    if (error) return { ok: false, message: error.message };

    revalidatePath(`/admin/courses/${parsed.data.courseId}`);
    return { ok: true, message: "Đã thêm chương mới." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Không thể tạo chương.",
    };
  }
}

export async function updateSectionAction(
  courseId: string,
  sectionId: string,
  title: string
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    const { error } = await supabase
      .from("course_sections")
      .update({ title: title.trim() })
      .eq("id", sectionId)
      .eq("course_id", courseId);

    if (error) return { ok: false, message: error.message };
    revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: "Đã đổi tên chương." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi cập nhật chương.",
    };
  }
}

export async function deleteSectionAction(
  courseId: string,
  sectionId: string
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    const { error } = await supabase
      .from("course_sections")
      .delete()
      .eq("id", sectionId)
      .eq("course_id", courseId);

    if (error) return { ok: false, message: error.message };
    revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: "Đã xóa chương." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi xóa chương.",
    };
  }
}

export async function reorderSectionsAction(
  courseId: string,
  orderedSectionIds: string[]
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    await Promise.all(
      orderedSectionIds.map((id, idx) =>
        supabase
          .from("course_sections")
          .update({ sort_order: idx + 1 })
          .eq("id", id)
          .eq("course_id", courseId)
      )
    );
    revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: "Đã cập nhật thứ tự chương." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi sắp xếp chương.",
    };
  }
}

export async function createLessonAction(
  input: z.infer<typeof lessonSchema>
): Promise<ActionResult> {
  try {
    const parsed = lessonSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu bài học không hợp lệ.",
      };
    }

    const d = parsed.data;
    const { supabase } = await assertCanManageCourse(d.courseId);

    const { data: last } = await supabase
      .from("lessons")
      .select("sort_order")
      .eq("section_id", d.sectionId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextOrder = (last?.sort_order ?? 0) + 1;
    const slug = `${slugifyVietnamese(d.title) || "bai-hoc"}-${Date.now().toString(36)}`;

    const rawVideoInput = d.videoUrl || d.videoPlaybackId || "";
    const parsedVideo =
      d.lessonType === "video" && rawVideoInput
        ? parseVideoUrl(rawVideoInput, d.videoProvider ?? null)
        : null;

    if (parsedVideo && !parsedVideo.isValid) {
      return {
        ok: false,
        message: parsedVideo.notice || "URL video không hợp lệ.",
      };
    }

    const { error } = await supabase.from("lessons").insert({
      course_id: d.courseId,
      section_id: d.sectionId,
      title: d.title,
      slug,
      description: d.description || null,
      lesson_type: d.lessonType,
      content_html: sanitizeLessonHtml(d.contentHtml),
      video_provider: parsedVideo ? parsedVideo.provider : d.videoProvider ?? null,
      video_url: d.videoUrl || null,
      thumbnail_url: d.thumbnailUrl || parsedVideo?.thumbnailUrl || null,
      video_asset_id: parsedVideo?.assetId || d.videoAssetId || null,
      video_playback_id: d.videoPlaybackId || parsedVideo?.assetId || null,
      attachment_path: d.attachmentPath || null,
      attachment_name: d.attachmentName || null,
      external_url: d.externalUrl || null,
      duration_seconds: d.durationSeconds,
      is_preview: d.isPreview,
      require_previous_complete: d.requirePreviousComplete,
      is_published: d.isPublished,
      sort_order: nextOrder,
    });

    if (error) return { ok: false, message: error.message };

    revalidatePath(`/admin/courses/${d.courseId}`);
    revalidatePath(`/admin/courses/${d.courseId}/content`);
    revalidatePath(`/learn/${d.courseId}`);
    return { ok: true, message: "Đã thêm bài học mới." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi tạo bài học.",
    };
  }
}

export async function updateLessonAction(
  lessonId: string,
  input: z.infer<typeof lessonSchema>
): Promise<ActionResult> {
  try {
    const parsed = lessonSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu bài học không hợp lệ.",
      };
    }

    const d = parsed.data;
    const { supabase } = await assertCanManageCourse(d.courseId);

    const rawVideoInput = d.videoUrl || d.videoPlaybackId || "";
    const parsedVideo =
      d.lessonType === "video" && rawVideoInput
        ? parseVideoUrl(rawVideoInput, d.videoProvider ?? null)
        : null;

    if (parsedVideo && !parsedVideo.isValid) {
      return {
        ok: false,
        message: parsedVideo.notice || "URL video không hợp lệ.",
      };
    }

    const { error } = await supabase
      .from("lessons")
      .update({
        section_id: d.sectionId,
        title: d.title,
        description: d.description || null,
        lesson_type: d.lessonType,
        content_html: sanitizeLessonHtml(d.contentHtml),
        video_provider: parsedVideo ? parsedVideo.provider : d.videoProvider ?? null,
        video_url: d.videoUrl || null,
        thumbnail_url: d.thumbnailUrl || parsedVideo?.thumbnailUrl || null,
        video_asset_id: parsedVideo?.assetId || d.videoAssetId || null,
        video_playback_id: d.videoPlaybackId || parsedVideo?.assetId || null,
        attachment_path: d.attachmentPath || null,
        attachment_name: d.attachmentName || null,
        external_url: d.externalUrl || null,
        duration_seconds: d.durationSeconds,
        is_preview: d.isPreview,
        require_previous_complete: d.requirePreviousComplete,
        is_published: d.isPublished,
      })
      .eq("id", lessonId)
      .eq("course_id", d.courseId);

    if (error) return { ok: false, message: error.message };

    revalidatePath(`/admin/courses/${d.courseId}`);
    revalidatePath(`/admin/courses/${d.courseId}/content`);
    revalidatePath(`/learn/${d.courseId}`);
    return { ok: true, message: "Đã cập nhật bài học." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi cập nhật bài học.",
    };
  }
}

export async function deleteLessonAction(
  courseId: string,
  lessonId: string
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    const { error } = await supabase
      .from("lessons")
      .delete()
      .eq("id", lessonId)
      .eq("course_id", courseId);

    if (error) return { ok: false, message: error.message };

    revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: "Đã xóa bài học." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi xóa bài học.",
    };
  }
}

export async function reorderLessonsAction(
  courseId: string,
  sectionId: string,
  orderedLessonIds: string[]
): Promise<ActionResult> {
  try {
    const { supabase } = await assertCanManageCourse(courseId);
    await Promise.all(
      orderedLessonIds.map((id, idx) =>
        supabase
          .from("lessons")
          .update({ section_id: sectionId, sort_order: idx + 1 })
          .eq("id", id)
          .eq("course_id", courseId)
      )
    );
    revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: "Đã cập nhật thứ tự bài học." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Lỗi sắp xếp bài học.",
    };
  }
}

export async function enrollFreeCourseAction(
  courseId: string
): Promise<ActionResult> {
  const profile = await requireAuth();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, course_type, status")
    .eq("id", courseId)
    .single();

  if (!course || course.status !== "published" || course.course_type !== "free") {
    return {
      ok: false,
      message: "Khóa học này yêu cầu xác nhận thanh toán hoặc cấp quyền từ quản trị viên.",
    };
  }

  const { error } = await supabase.from("enrollments").upsert(
    {
      user_id: profile.id,
      course_id: courseId,
      source: "free_signup",
      status: "active",
      granted_by: null,
    },
    { onConflict: "user_id,course_id" }
  );

  if (error) {
    return { ok: false, message: "Không thể đăng ký khóa học: " + error.message };
  }

  revalidatePath("/my-learning");
  revalidatePath("/dashboard");
  return { ok: true, message: "Đăng ký khóa học thành công!" };
}

export async function adminGrantEnrollmentAction(
  courseId: string,
  studentEmail: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const email = studentEmail.trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) {
    return { ok: false, message: "Email học viên không hợp lệ." };
  }

  const supabase = await createClient();
  const { data: targetUser } = await supabase
    .from("profiles")
    .select("id, email")
    .ilike("email", email)
    .maybeSingle();

  if (!targetUser) {
    return {
      ok: false,
      message: "Không tìm thấy tài khoản học viên với email này.",
    };
  }

  const { error } = await supabase.from("enrollments").upsert(
    {
      user_id: targetUser.id,
      course_id: courseId,
      source: "admin_grant",
      status: "active",
      granted_by: admin.id,
    },
    { onConflict: "user_id,course_id" }
  );

  if (error) {
    return { ok: false, message: "Không thể cấp quyền: " + error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    target_user_id: targetUser.id,
    action: "GRANT_COURSE_ENROLLMENT",
    details: { course_id: courseId },
  });

  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, message: `Đã cấp quyền học cho ${targetUser.email}.` };
}

export async function adminRevokeEnrollmentAction(
  courseId: string,
  enrollmentId: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("enrollments")
    .update({ status: "revoked" })
    .eq("id", enrollmentId)
    .eq("course_id", courseId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "REVOKE_COURSE_ENROLLMENT",
    details: { course_id: courseId, enrollment_id: enrollmentId },
  });

  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, message: "Đã thu hồi quyền truy cập khóa học." };
}

export async function confirmLessonCompleteAction(
  courseId: string,
  lessonId: string
): Promise<ActionResult> {
  const profile = await requireAuth();
  const supabase = await createClient();

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, lesson_type, video_provider, duration_seconds")
    .eq("id", lessonId)
    .eq("course_id", courseId)
    .single();

  if (!lesson) {
    return { ok: false, message: "Không có quyền truy cập bài học này." };
  }

  const isIframeVideo =
    lesson.video_provider === "youtube" ||
    lesson.video_provider === "google_drive";

  if (lesson.lesson_type === "video" && !isIframeVideo) {
    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("watched_seconds")
      .eq("user_id", profile.id)
      .eq("lesson_id", lessonId)
      .maybeSingle();

    const watched = progress?.watched_seconds ?? 0;
    const minRequired =
      lesson.duration_seconds > 0
        ? Math.floor(lesson.duration_seconds * 0.8)
        : 10;

    if (watched < minRequired) {
      return {
        ok: false,
        message:
          "Bạn cần xem ít nhất 80% thời lượng video để hệ thống ghi nhận hoàn thành bài học này.",
      };
    }
  }

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: profile.id,
      course_id: courseId,
      lesson_id: lessonId,
      is_completed: true,
      completed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" }
  );

  if (error) {
    return { ok: false, message: "Không thể cập nhật tiến độ: " + error.message };
  }

  revalidatePath(`/learn/${courseId}`);
  revalidatePath(`/learn/${courseId}/${lessonId}`);
  revalidatePath("/my-learning");
  return { ok: true, message: "Đã ghi nhận hoàn thành bài học!" };
}
