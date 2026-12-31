"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import type { ActionResult } from "@/lib/auth/actions";

export async function adminPromoteToInstructorAction(
  email: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const cleanEmail = email.trim().toLowerCase();
  if (!z.string().email().safeParse(cleanEmail).success) {
    return { ok: false, message: "Email không hợp lệ." };
  }

  const supabase = await createClient();
  const { data: user } = await supabase
    .from("profiles")
    .select("id, email, role")
    .ilike("email", cleanEmail)
    .maybeSingle();

  if (!user) {
    return { ok: false, message: "Không tìm thấy tài khoản với email này." };
  }

  if (user.role === "admin") {
    return { ok: false, message: "Tài khoản này đang là ADMIN." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: "instructor" })
    .eq("id", user.id);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    target_user_id: user.id,
    action: "PROMOTE_INSTRUCTOR",
    details: { email: user.email },
    result: "success",
  });

  revalidatePath("/admin/instructors");
  revalidatePath("/admin");
  return { ok: true, message: `Đã phân quyền Giảng viên cho ${user.email}.` };
}

export async function adminUpdateInstructorProfileAction(
  userId: string,
  input: { fullName: string; instructorTitle: string; instructorBio: string }
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName.trim(),
      instructor_title: input.instructorTitle.trim() || null,
      instructor_bio: input.instructorBio.trim() || null,
    })
    .eq("id", userId);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    target_user_id: userId,
    action: "UPDATE_INSTRUCTOR_PROFILE",
    details: { full_name: input.fullName },
    result: "success",
  });

  revalidatePath("/admin/instructors");
  return { ok: true, message: "Đã cập nhật hồ sơ giảng viên." };
}

export async function adminCreateDetailedCouponAction(input: {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "all" | "course" | "membership";
  maxUses: number | null;
  minOrderVnd: number;
  expiresAt: string | null;
}): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const cleanCode = input.code.trim().toUpperCase();
  if (cleanCode.length < 3) {
    return { ok: false, message: "Mã giảm giá tối thiểu 3 ký tự." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("coupons").insert({
    code: cleanCode,
    discount_type: input.discountType,
    discount_value: Math.max(1, Math.floor(input.discountValue)),
    applies_to: input.appliesTo,
    max_uses: input.maxUses,
    min_order_vnd: Math.max(0, Math.floor(input.minOrderVnd)),
    expires_at: input.expiresAt ? new Date(input.expiresAt).toISOString() : null,
    is_active: true,
  });

  if (error) return { ok: false, message: "Lỗi tạo mã: " + error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "CREATE_COUPON",
    details: { code: cleanCode, applies_to: input.appliesTo },
    result: "success",
  });

  revalidatePath("/admin/coupons");
  revalidatePath("/admin/memberships");
  return { ok: true, message: `Đã tạo mã giảm giá ${cleanCode}.` };
}

export async function adminCreateNotificationAction(input: {
  title: string;
  body: string;
  targetScope: "all" | "membership_tier" | "course";
  targetTier: "FREE" | "BASIC" | "PREMIUM" | null;
  targetCourseId: string | null;
  linkUrl: string;
  scheduledAt: string | null;
}): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  if (input.title.trim().length < 3 || input.body.trim().length < 3) {
    return { ok: false, message: "Tiêu đề và nội dung tối thiểu 3 ký tự." };
  }

  const isScheduled =
    Boolean(input.scheduledAt) &&
    new Date(input.scheduledAt!).getTime() > Date.now();

  const supabase = await createClient();
  const { error } = await supabase.from("notifications").insert({
    title: input.title.trim(),
    body: input.body.trim(),
    target_scope: input.targetScope,
    target_tier:
      input.targetScope === "membership_tier" ? input.targetTier : null,
    target_course_id:
      input.targetScope === "course" ? input.targetCourseId : null,
    link_url: input.linkUrl.trim() || null,
    status: isScheduled ? "scheduled" : "sent",
    scheduled_at: isScheduled
      ? new Date(input.scheduledAt!).toISOString()
      : null,
    sent_at: isScheduled ? null : new Date().toISOString(),
    created_by: admin.id,
  });

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "CREATE_NOTIFICATION",
    details: { title: input.title, scope: input.targetScope },
    result: "success",
  });

  revalidatePath("/admin/notifications");
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: isScheduled
      ? "Đã lên lịch gửi thông báo."
      : "Đã gửi thông báo thành công.",
  };
}

export async function adminDeleteNotificationAction(
  id: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "DELETE_NOTIFICATION",
    details: { notification_id: id },
    result: "success",
  });

  revalidatePath("/admin/notifications");
  return { ok: true, message: "Đã xóa thông báo." };
}

export async function adminUpdateSystemSettingsAction(input: {
  academyName: string;
  logoUrl: string;
  contactEmail: string;
  supportEmail: string;
  contactPhone: string;
  contactAddress: string;
  learningPolicy: string;
  refundPolicy: string;
  paymentDisplayNote: string;
  homepageBannerText: string;
  bankBin?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  bankBranch?: string;
}): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const bankBin = input.bankBin?.trim() ?? "";
  const bankName = input.bankName?.trim() ?? "";
  const bankAccountNumber = input.bankAccountNumber?.trim() ?? "";
  const bankAccountName = input.bankAccountName?.trim().toUpperCase() ?? "";
  const bankBranch = input.bankBranch?.trim() ?? "";

  const { error } = await supabase
    .from("system_settings")
    .update({
      academy_name: input.academyName.trim(),
      logo_url: input.logoUrl.trim() || null,
      contact_email: input.contactEmail.trim(),
      support_email: input.supportEmail.trim(),
      contact_phone: input.contactPhone.trim(),
      contact_address: input.contactAddress.trim(),
      learning_policy: input.learningPolicy.trim(),
      refund_policy: input.refundPolicy.trim(),
      payment_display_note: input.paymentDisplayNote.trim(),
      homepage_banner_text: input.homepageBannerText.trim(),
      bank_bin: bankBin,
      bank_name: bankName,
      bank_account_number: bankAccountNumber,
      bank_account_name: bankAccountName,
      bank_branch: bankBranch,
      updated_by: admin.id,
    })
    .eq("id", 1);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "UPDATE_SYSTEM_SETTINGS",
    details: {
      academy_name: input.academyName,
      bank_configured: Boolean(bankBin && bankAccountNumber && bankAccountName),
    },
    result: "success",
  });

  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
  revalidatePath("/my-orders");
  return { ok: true, message: "Đã lưu cấu hình hệ thống." };
}
