"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth/server";
import type { ActionResult } from "@/lib/auth/actions";
import { buildVietQRImageUrl } from "./providers";
import { getActiveVietQRBankConfig } from "./bank-config";
import { sendTransactionalEmail } from "./email";

const checkoutSchema = z.object({
  orderType: z.enum(["course", "membership"]),
  targetId: z.string().uuid(),
  paymentMethod: z.enum(["vietqr", "payos", "vnpay"]),
  couponCode: z.string().trim().optional().or(z.literal("")),
  buyerName: z.string().trim().min(2, "Vui lòng nhập họ tên người mua."),
  buyerEmail: z.string().trim().email("Email không hợp lệ."),
  buyerPhone: z.string().trim().optional().or(z.literal("")),
  idempotencyKey: z.string().trim().min(8),
  acceptTerms: z.boolean().refine((v) => v === true, {
    message: "Bạn cần đồng ý điều khoản thanh toán.",
  }),
});

export async function activateFreePlanAction(): Promise<ActionResult> {
  const profile = await requireAuth();
  const supabase = await createClient();

  const { data: freePlan } = await supabase
    .from("membership_plans")
    .select("id, name, price_vnd, is_active")
    .eq("code", "FREE")
    .single();

  if (!freePlan || !freePlan.is_active || freePlan.price_vnd !== 0) {
    return { ok: false, message: "Gói FREE hiện không khả dụng." };
  }

  const { data: existing } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", profile.id)
    .eq("plan_id", freePlan.id)
    .eq("status", "active")
    .maybeSingle();

  if (existing) {
    return { ok: true, message: "Bạn đang sử dụng gói FREE." };
  }

  const { error } = await supabase.from("subscriptions").insert({
    user_id: profile.id,
    plan_id: freePlan.id,
    status: "active",
    expires_at: null,
  });

  if (error) {
    return { ok: false, message: "Không thể kích hoạt gói FREE: " + error.message };
  }

  revalidatePath("/pricing");
  revalidatePath("/dashboard");
  return { ok: true, message: "Đã kích hoạt gói FREE thành công!" };
}

export async function validateCouponAction(
  code: string,
  orderType: "course" | "membership",
  subtotalVnd: number
): Promise<{
  ok: boolean;
  message: string;
  discountVnd: number;
  couponId?: string;
}> {
  await requireAuth();
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) {
    return { ok: false, message: "Vui lòng nhập mã giảm giá.", discountVnd: 0 };
  }

  const supabase = await createClient();
  const { data: coupon } = await supabase
    .from("coupons")
    .select("*")
    .eq("code", cleanCode)
    .eq("is_active", true)
    .maybeSingle();

  if (!coupon) {
    return { ok: false, message: "Mã giảm giá không tồn tại hoặc đã ngừng áp dụng.", discountVnd: 0 };
  }

  if (coupon.applies_to !== "all" && coupon.applies_to !== orderType) {
    return { ok: false, message: "Mã giảm giá không áp dụng cho sản phẩm này.", discountVnd: 0 };
  }

  if (coupon.expires_at && new Date(coupon.expires_at) <= new Date()) {
    return { ok: false, message: "Mã giảm giá đã hết hạn.", discountVnd: 0 };
  }

  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return { ok: false, message: "Mã giảm giá đã hết lượt sử dụng.", discountVnd: 0 };
  }

  if (subtotalVnd < coupon.min_order_vnd) {
    return {
      ok: false,
      message: `Đơn hàng cần tối thiểu ${coupon.min_order_vnd.toLocaleString("vi-VN")}₫ để dùng mã này.`,
      discountVnd: 0,
    };
  }

  const discountVnd =
    coupon.discount_type === "percent"
      ? Math.min(subtotalVnd, Math.round((subtotalVnd * coupon.discount_value) / 100))
      : Math.min(subtotalVnd, coupon.discount_value);

  return {
    ok: true,
    message: `Áp dụng mã ${cleanCode} thành công!`,
    discountVnd,
    couponId: coupon.id,
  };
}

export async function createCheckoutOrderAction(
  input: z.infer<typeof checkoutSchema>
): Promise<
  ActionResult & {
    orderId?: string;
    orderCode?: string;
    totalVnd?: number;
    qrUrl?: string | null;
  }
> {
  const profile = await requireAuth();
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Thông tin thanh toán không hợp lệ.",
    };
  }

  const d = parsed.data;
  const supabase = await createClient();
  const bankConfig =
    d.paymentMethod === "vietqr" ? await getActiveVietQRBankConfig() : undefined;

  // Idempotency guard: return existing order if double-clicked
  const { data: existingOrder } = await supabase
    .from("orders")
    .select("id, order_code, total_vnd")
    .eq("idempotency_key", d.idempotencyKey)
    .eq("user_id", profile.id)
    .maybeSingle();

  if (existingOrder) {
    return {
      ok: true,
      message: "Đơn hàng đã được tạo trước đó.",
      orderId: existingOrder.id,
      orderCode: existingOrder.order_code,
      totalVnd: existingOrder.total_vnd,
      qrUrl:
        d.paymentMethod === "vietqr"
          ? buildVietQRImageUrl({
              amountVnd: existingOrder.total_vnd,
              orderCode: existingOrder.order_code,
              bankConfig,
            })
          : null,
    };
  }

  // Strictly fetch price from database (NEVER trust client)
  let itemName = "";
  let subtotalVnd = 0;

  if (d.orderType === "course") {
    const { data: course } = await supabase
      .from("courses")
      .select("id, title, price_vnd, sale_price_vnd, course_type, status")
      .eq("id", d.targetId)
      .single();

    if (!course || course.status !== "published" || course.course_type !== "paid") {
      return { ok: false, message: "Khóa học không hợp lệ để thanh toán." };
    }
    itemName = course.title;
    subtotalVnd = course.sale_price_vnd ?? course.price_vnd;
  } else {
    const { data: plan } = await supabase
      .from("membership_plans")
      .select("id, code, name, price_vnd, is_active")
      .eq("id", d.targetId)
      .single();

    if (!plan || !plan.is_active || plan.code === "FREE") {
      return { ok: false, message: "Gói thành viên không hợp lệ để thanh toán." };
    }
    itemName = plan.name;
    subtotalVnd = plan.price_vnd;
  }

  let discountVnd = 0;
  let couponId: string | null = null;
  if (d.couponCode && d.couponCode.trim()) {
    const couponCheck = await validateCouponAction(
      d.couponCode,
      d.orderType,
      subtotalVnd
    );
    if (!couponCheck.ok) {
      return { ok: false, message: couponCheck.message };
    }
    discountVnd = couponCheck.discountVnd;
    couponId = couponCheck.couponId ?? null;
  }

  const totalVnd = Math.max(0, subtotalVnd - discountVnd);
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  const orderCode = `LHT-${datePart}-${randPart}`;
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      order_code: orderCode,
      user_id: profile.id,
      idempotency_key: d.idempotencyKey,
      order_type: d.orderType,
      coupon_id: couponId,
      subtotal_vnd: subtotalVnd,
      discount_vnd: discountVnd,
      total_vnd: totalVnd,
      payment_method: d.paymentMethod,
      status: "pending",
      expires_at: expiresAt,
      buyer_name: d.buyerName,
      buyer_email: d.buyerEmail,
      buyer_phone: d.buyerPhone || null,
    })
    .select("id, order_code, total_vnd")
    .single();

  if (orderError || !order) {
    return {
      ok: false,
      message: "Không thể tạo đơn hàng: " + (orderError?.message ?? "Lỗi hệ thống"),
    };
  }

  await supabase.from("order_items").insert({
    order_id: order.id,
    item_type: d.orderType,
    course_id: d.orderType === "course" ? d.targetId : null,
    plan_id: d.orderType === "membership" ? d.targetId : null,
    item_name: itemName,
    unit_price_vnd: subtotalVnd,
  });

  const qrUrl =
    d.paymentMethod === "vietqr"
      ? buildVietQRImageUrl({ amountVnd: totalVnd, orderCode, bankConfig })
      : null;

  await supabase.from("payments").insert({
    order_id: order.id,
    user_id: profile.id,
    provider: d.paymentMethod,
    amount_vnd: totalVnd,
    status: "pending",
    transfer_content: orderCode,
    qr_payload: qrUrl,
  });

  await sendTransactionalEmail({
    to: d.buyerEmail,
    event: "order_created",
    subject: `[LHT ACADEMY] Xác nhận đơn hàng ${orderCode}`,
    html: `<p>Xin chào ${d.buyerName},</p><p>Đơn hàng <strong>${orderCode}</strong> (${itemName}) trị giá <strong>${totalVnd.toLocaleString("vi-VN")}₫</strong> đã được tạo và đang chờ thanh toán.</p>`,
  });

  revalidatePath("/my-orders");
  return {
    ok: true,
    message: "Đã tạo đơn hàng thành công!",
    orderId: order.id,
    orderCode: order.order_code,
    totalVnd: order.total_vnd,
    qrUrl,
  };
}

export async function submitBankTransferNoticeAction(
  orderId: string,
  proofNote: string
): Promise<ActionResult> {
  const profile = await requireAuth();
  const supabase = await createClient();

  const { error } = await supabase
    .from("payments")
    .update({
      status: "submitted",
      proof_note: proofNote.trim() || "Học viên đã xác nhận chuyển khoản.",
    })
    .eq("order_id", orderId)
    .eq("user_id", profile.id)
    .in("status", ["pending", "submitted"]);

  if (error) {
    return { ok: false, message: "Không thể gửi thông báo chuyển khoản: " + error.message };
  }

  revalidatePath("/my-orders");
  revalidatePath("/admin/memberships");
  return {
    ok: true,
    message:
      "Đã gửi thông báo chuyển khoản. Quản trị viên sẽ đối soát giao dịch ngân hàng và kích hoạt quyền học cho bạn.",
  };
}

export async function cancelPendingOrderAction(
  orderId: string
): Promise<ActionResult> {
  const profile = await requireAuth();
  const supabase = await createClient();

  const { error } = await supabase
    .from("orders")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("user_id", profile.id)
    .eq("status", "pending");

  if (error) {
    return { ok: false, message: "Không thể hủy đơn hàng: " + error.message };
  }

  revalidatePath("/my-orders");
  revalidatePath("/pricing");
  return { ok: true, message: "Đã hủy đơn hàng." };
}

// ============================================================================
// ADMIN ACTIONS (Server-side RBAC + Audit Logs)
// ============================================================================

export async function adminUpdatePlanAction(
  planId: string,
  input: {
    name: string;
    description: string;
    priceVnd: number;
    billingCycle: "monthly" | "quarterly" | "yearly" | "lifetime";
    durationDays: number | null;
    features: string[];
    isActive: boolean;
  }
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("membership_plans")
    .update({
      name: input.name.trim(),
      description: input.description.trim(),
      price_vnd: Math.max(0, Math.floor(input.priceVnd)),
      billing_cycle: input.billingCycle,
      duration_days: input.durationDays,
      features: input.features,
      is_active: input.isActive,
    })
    .eq("id", planId);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "UPDATE_MEMBERSHIP_PLAN",
    details: { plan_id: planId, price_vnd: input.priceVnd },
  });

  revalidatePath("/pricing");
  revalidatePath("/admin/memberships");
  return { ok: true, message: "Đã cập nhật cấu hình gói thành viên." };
}

export async function adminTogglePlanCourseAction(
  planId: string,
  courseId: string,
  included: boolean
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  if (included) {
    const { error } = await supabase
      .from("plan_course_access")
      .upsert({ plan_id: planId, course_id: courseId }, { onConflict: "plan_id,course_id" });
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase
      .from("plan_course_access")
      .delete()
      .eq("plan_id", planId)
      .eq("course_id", courseId);
    if (error) return { ok: false, message: error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "TOGGLE_PLAN_COURSE_ACCESS",
    details: { plan_id: planId, course_id: courseId, included },
  });

  revalidatePath("/pricing");
  revalidatePath("/admin/memberships");
  return { ok: true, message: "Đã cập nhật danh sách khóa học thuộc gói." };
}

export async function adminConfirmOrderPaymentAction(
  orderId: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (!order) return { ok: false, message: "Không tìm thấy đơn hàng." };
  if (order.status === "paid") {
    return { ok: false, message: "Đơn hàng này đã được xác nhận thanh toán trước đó." };
  }
  if (order.status !== "pending") {
    return { ok: false, message: "Chỉ có thể xác nhận đơn hàng đang ở trạng thái chờ thanh toán." };
  }

  const nowIso = new Date().toISOString();

  const { error: updateOrderErr } = await supabase
    .from("orders")
    .update({ status: "paid", paid_at: nowIso })
    .eq("id", orderId);

  if (updateOrderErr) return { ok: false, message: updateOrderErr.message };

  await supabase
    .from("payments")
    .update({
      status: "succeeded",
      verified_by: admin.id,
      verified_at: nowIso,
    })
    .eq("order_id", orderId);

  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", orderId);

  for (const item of items ?? []) {
    if (item.item_type === "course" && item.course_id) {
      await supabase.from("enrollments").upsert(
        {
          user_id: order.user_id,
          course_id: item.course_id,
          source: "purchase",
          status: "active",
          granted_by: admin.id,
        },
        { onConflict: "user_id,course_id" }
      );
    } else if (item.item_type === "membership" && item.plan_id) {
      const { data: plan } = await supabase
        .from("membership_plans")
        .select("duration_days")
        .eq("id", item.plan_id)
        .single();

      const expiresAt = plan?.duration_days
        ? new Date(
            Date.now() + plan.duration_days * 24 * 60 * 60 * 1000
          ).toISOString()
        : null;

      await supabase.from("subscriptions").insert({
        user_id: order.user_id,
        plan_id: item.plan_id,
        order_id: order.id,
        status: "active",
        starts_at: nowIso,
        expires_at: expiresAt,
        granted_by: admin.id,
      });
    }
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    target_user_id: order.user_id,
    action: "ADMIN_CONFIRM_ORDER_PAYMENT",
    details: { order_id: orderId, order_code: order.order_code, total_vnd: order.total_vnd },
  });

  await sendTransactionalEmail({
    to: order.buyer_email,
    event: "payment_confirmed",
    subject: `[LHT ACADEMY] Thanh toán thành công đơn hàng ${order.order_code}`,
    html: `<p>Xin chào ${order.buyer_name},</p><p>Thanh toán cho đơn hàng <strong>${order.order_code}</strong> đã được xác nhận. Quyền truy cập khóa học/gói thành viên đã được kích hoạt.</p>`,
  });

  revalidatePath("/admin/memberships");
  revalidatePath("/my-orders");
  revalidatePath("/pricing");
  revalidatePath("/my-learning");
  return { ok: true, message: `Đã xác nhận thanh toán và cấp quyền cho đơn ${order.order_code}.` };
}

export async function adminUpdateOrderStatusAction(
  orderId: string,
  nextStatus: "failed" | "cancelled" | "expired"
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("orders")
    .update({ status: nextStatus })
    .eq("id", orderId)
    .eq("status", "pending");

  if (error) return { ok: false, message: error.message };

  if (nextStatus === "failed") {
    await supabase
      .from("payments")
      .update({ status: "failed" })
      .eq("order_id", orderId);
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "ADMIN_UPDATE_ORDER_STATUS",
    details: { order_id: orderId, next_status: nextStatus },
  });

  revalidatePath("/admin/memberships");
  revalidatePath("/my-orders");
  return { ok: true, message: `Đã chuyển đơn hàng sang trạng thái ${nextStatus}.` };
}

export async function adminRefundOrderAction(
  orderId: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (!order || order.status !== "paid") {
    return { ok: false, message: "Chỉ có thể hoàn tiền cho đơn hàng đã thanh toán." };
  }

  const nowIso = new Date().toISOString();
  await supabase
    .from("orders")
    .update({ status: "refunded", refunded_at: nowIso })
    .eq("id", orderId);

  await supabase
    .from("payments")
    .update({ status: "refunded" })
    .eq("order_id", orderId);

  // Revoke linked subscriptions or course enrollments
  await supabase
    .from("subscriptions")
    .update({ status: "revoked" })
    .eq("order_id", orderId);

  const { data: items } = await supabase
    .from("order_items")
    .select("item_type, course_id")
    .eq("order_id", orderId);

  for (const item of items ?? []) {
    if (item.item_type === "course" && item.course_id) {
      await supabase
        .from("enrollments")
        .update({ status: "revoked" })
        .eq("user_id", order.user_id)
        .eq("course_id", item.course_id)
        .eq("source", "purchase");
    }
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    target_user_id: order.user_id,
    action: "ADMIN_REFUND_ORDER",
    details: { order_id: orderId, order_code: order.order_code },
  });

  revalidatePath("/admin/memberships");
  revalidatePath("/my-orders");
  revalidatePath("/pricing");
  return { ok: true, message: "Đã hoàn tiền và thu hồi quyền truy cập." };
}

export async function adminManageSubscriptionAction(
  subscriptionId: string,
  action: "extend_30d" | "revoke"
): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("id", subscriptionId)
    .single();

  if (!sub) return { ok: false, message: "Không tìm thấy gói thành viên." };

  if (action === "revoke") {
    await supabase
      .from("subscriptions")
      .update({ status: "revoked" })
      .eq("id", subscriptionId);
  } else {
    const baseTime =
      sub.expires_at && new Date(sub.expires_at) > new Date()
        ? new Date(sub.expires_at).getTime()
        : Date.now();
    const nextExpires = new Date(
      baseTime + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    await supabase
      .from("subscriptions")
      .update({ status: "active", expires_at: nextExpires })
      .eq("id", subscriptionId);
  }

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    target_user_id: sub.user_id,
    action: `ADMIN_SUBSCRIPTION_${action.toUpperCase()}`,
    details: { subscription_id: subscriptionId },
  });

  revalidatePath("/admin/memberships");
  revalidatePath("/pricing");
  return { ok: true, message: "Đã cập nhật gói thành viên." };
}

export async function adminCreateCouponAction(input: {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "all" | "course" | "membership";
  maxUses: number | null;
}): Promise<ActionResult> {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();
  const cleanCode = input.code.trim().toUpperCase();

  if (cleanCode.length < 3) {
    return { ok: false, message: "Mã giảm giá tối thiểu 3 ký tự." };
  }

  const { error } = await supabase.from("coupons").insert({
    code: cleanCode,
    discount_type: input.discountType,
    discount_value: Math.max(1, Math.floor(input.discountValue)),
    applies_to: input.appliesTo,
    max_uses: input.maxUses,
    is_active: true,
  });

  if (error) return { ok: false, message: "Không thể tạo mã: " + error.message };

  await supabase.from("audit_logs").insert({
    actor_id: admin.id,
    action: "CREATE_COUPON",
    details: { code: cleanCode },
  });

  revalidatePath("/admin/memberships");
  return { ok: true, message: `Đã tạo mã giảm giá ${cleanCode}.` };
}

export async function adminToggleCouponAction(
  couponId: string,
  isActive: boolean
): Promise<ActionResult> {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("coupons")
    .update({ is_active: isActive })
    .eq("id", couponId);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/memberships");
  return { ok: true, message: "Đã cập nhật trạng thái mã giảm giá." };
}
