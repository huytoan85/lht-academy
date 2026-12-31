"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "./server";
import type { UserRole, UserStatus } from "./types";

const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Họ và tên phải có ít nhất 2 ký tự.")
    .max(100, "Họ và tên tối đa 100 ký tự."),
  phone: z
    .string()
    .trim()
    .max(20, "Số điện thoại tối đa 20 ký tự.")
    .optional()
    .or(z.literal("")),
  avatarUrl: z.string().url("URL ảnh đại diện không hợp lệ.").optional().or(z.literal("")),
});

const roleSchema = z.enum(["admin", "instructor", "student"]);
const statusSchema = z.enum(["active", "inactive", "suspended"]);

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfileAction(
  input: z.infer<typeof updateProfileSchema>
): Promise<ActionResult> {
  const profile = await requireAuth();
  const parsed = updateProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone ? parsed.data.phone : null,
      avatar_url: parsed.data.avatarUrl ? parsed.data.avatarUrl : profile.avatar_url,
    })
    .eq("id", profile.id);

  if (error) {
    return {
      ok: false,
      message: "Không thể cập nhật hồ sơ: " + error.message,
    };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/instructor");
  revalidatePath("/admin");

  return {
    ok: true,
    message: "Cập nhật hồ sơ cá nhân thành công.",
  };
}

export async function adminUpdateUserRoleAction(
  targetUserId: string,
  newRole: UserRole
): Promise<ActionResult> {
  const adminProfile = await requireRole(["admin"]);

  if (!z.string().uuid().safeParse(targetUserId).success) {
    return { ok: false, message: "ID người dùng không hợp lệ." };
  }

  const parsedRole = roleSchema.safeParse(newRole);
  if (!parsedRole.success) {
    return { ok: false, message: "Vai trò không hợp lệ." };
  }

  if (targetUserId === adminProfile.id && parsedRole.data !== "admin") {
    return {
      ok: false,
      message: "Không thể tự hạ quyền ADMIN của chính bạn.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsedRole.data })
    .eq("id", targetUserId);

  if (error) {
    return { ok: false, message: "Lỗi phân quyền: " + error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: adminProfile.id,
    target_user_id: targetUserId,
    action: "UPDATE_USER_ROLE",
    details: { new_role: parsedRole.data },
  });

  revalidatePath("/admin");
  return { ok: true, message: "Đã cập nhật vai trò người dùng." };
}

export async function adminUpdateUserStatusAction(
  targetUserId: string,
  newStatus: UserStatus
): Promise<ActionResult> {
  const adminProfile = await requireRole(["admin"]);

  if (!z.string().uuid().safeParse(targetUserId).success) {
    return { ok: false, message: "ID người dùng không hợp lệ." };
  }

  const parsedStatus = statusSchema.safeParse(newStatus);
  if (!parsedStatus.success) {
    return { ok: false, message: "Trạng thái không hợp lệ." };
  }

  if (targetUserId === adminProfile.id && parsedStatus.data !== "active") {
    return {
      ok: false,
      message: "Không thể tự vô hiệu hóa tài khoản ADMIN đang đăng nhập.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ status: parsedStatus.data })
    .eq("id", targetUserId);

  if (error) {
    return { ok: false, message: "Lỗi cập nhật trạng thái: " + error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: adminProfile.id,
    target_user_id: targetUserId,
    action: "UPDATE_USER_STATUS",
    details: { new_status: parsedStatus.data },
  });

  revalidatePath("/admin");
  return { ok: true, message: "Đã cập nhật trạng thái tài khoản." };
}
