import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  verifyPayOSSignature,
  verifyVNPaySignature,
} from "@/lib/payments/providers";
import { sendTransactionalEmail } from "@/lib/payments/email";

export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (provider !== "payos" && provider !== "vnpay") {
    return NextResponse.json(
      { error: "Provider không được hỗ trợ." },
      { status: 400 }
    );
  }

  // Ensure provider and service role credentials exist before processing
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Webhook chưa được kích hoạt (thiếu SUPABASE_SERVICE_ROLE_KEY)." },
      { status: 503 }
    );
  }

  if (provider === "payos" && !process.env.PAYOS_CHECKSUM_KEY) {
    return NextResponse.json(
      { error: "PayOS webhook chưa được cấu hình credentials." },
      { status: 503 }
    );
  }

  if (provider === "vnpay" && !process.env.VNPAY_HASH_SECRET) {
    return NextResponse.json(
      { error: "VNPay webhook chưa được cấu hình credentials." },
      { status: 503 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json({ error: "Payload không hợp lệ." }, { status: 400 });
  }

  const adminSupabase = createAdminClient();
  let signatureValid = false;
  let eventId = "";
  let orderCode = "";
  let amountVnd = 0;
  let providerTxId = "";
  let isPaidSuccess = false;

  if (provider === "payos") {
    const data = (rawBody.data ?? {}) as Record<string, unknown>;
    signatureValid = verifyPayOSSignature(data, rawBody.signature);
    orderCode = String(data.orderCode ?? "");
    amountVnd = Number(data.amount ?? 0);
    providerTxId = String(data.reference ?? data.paymentLinkId ?? "");
    eventId = `payos:${providerTxId || orderCode}:${String(rawBody.code ?? "")}`;
    isPaidSuccess = rawBody.code === "00" && rawBody.success === true;
  } else {
    const params = rawBody as Record<string, string>;
    signatureValid = verifyVNPaySignature(params, params.vnp_SecureHash);
    orderCode = String(params.vnp_TxnRef ?? "");
    amountVnd = Math.round(Number(params.vnp_Amount ?? 0) / 100);
    providerTxId = String(params.vnp_TransactionNo ?? "");
    eventId = `vnpay:${providerTxId || orderCode}:${String(params.vnp_ResponseCode ?? "")}`;
    isPaidSuccess = params.vnp_ResponseCode === "00";
  }

  if (!signatureValid) {
    await adminSupabase.from("payment_events").insert({
      provider,
      event_id: `invalid:${provider}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
      event_type: "invalid_signature",
      signature_valid: false,
      processed: false,
      payload: rawBody,
      error_message: "Chữ ký webhook không hợp lệ.",
    });
    return NextResponse.json(
      { error: "Chữ ký webhook không hợp lệ." },
      { status: 401 }
    );
  }

  // Idempotency / Replay protection
  const { data: existingEvent } = await adminSupabase
    .from("payment_events")
    .select("id")
    .eq("event_id", eventId)
    .maybeSingle();

  if (existingEvent) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const { data: order } = await adminSupabase
    .from("orders")
    .select("*")
    .eq("order_code", orderCode)
    .maybeSingle();

  if (!order) {
    await adminSupabase.from("payment_events").insert({
      provider,
      event_id: eventId,
      event_type: "order_not_found",
      signature_valid: true,
      processed: false,
      payload: rawBody,
      error_message: `Không tìm thấy đơn hàng ${orderCode}`,
    });
    return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  if (order.status === "paid") {
    await adminSupabase.from("payment_events").insert({
      provider,
      event_id: eventId,
      order_id: order.id,
      event_type: "already_paid",
      signature_valid: true,
      processed: true,
      payload: rawBody,
    });
    return NextResponse.json({ ok: true, alreadyPaid: true });
  }

  if (order.status !== "pending" || amountVnd !== order.total_vnd || !isPaidSuccess) {
    await adminSupabase.from("payment_events").insert({
      provider,
      event_id: eventId,
      order_id: order.id,
      event_type: "payment_rejected_or_mismatch",
      signature_valid: true,
      processed: false,
      payload: rawBody,
      error_message: `Status=${order.status}, Amount=${amountVnd}/${order.total_vnd}, Success=${isPaidSuccess}`,
    });
    return NextResponse.json(
      { error: "Giao dịch không khớp số tiền hoặc trạng thái đơn hàng." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  await adminSupabase
    .from("orders")
    .update({ status: "paid", paid_at: nowIso })
    .eq("id", order.id);

  await adminSupabase
    .from("payments")
    .update({
      status: "succeeded",
      provider_transaction_id: providerTxId || null,
      verified_at: nowIso,
    })
    .eq("order_id", order.id);

  const { data: items } = await adminSupabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  for (const item of items ?? []) {
    if (item.item_type === "course" && item.course_id) {
      await adminSupabase.from("enrollments").upsert(
        {
          user_id: order.user_id,
          course_id: item.course_id,
          source: "purchase",
          status: "active",
        },
        { onConflict: "user_id,course_id" }
      );
    } else if (item.item_type === "membership" && item.plan_id) {
      const { data: plan } = await adminSupabase
        .from("membership_plans")
        .select("duration_days")
        .eq("id", item.plan_id)
        .single();

      const expiresAt = plan?.duration_days
        ? new Date(
            Date.now() + plan.duration_days * 24 * 60 * 60 * 1000
          ).toISOString()
        : null;

      await adminSupabase.from("subscriptions").insert({
        user_id: order.user_id,
        plan_id: item.plan_id,
        order_id: order.id,
        status: "active",
        starts_at: nowIso,
        expires_at: expiresAt,
      });
    }
  }

  await adminSupabase.from("payment_events").insert({
    provider,
    event_id: eventId,
    order_id: order.id,
    event_type: "payment_succeeded",
    signature_valid: true,
    processed: true,
    payload: rawBody,
  });

  await sendTransactionalEmail({
    to: order.buyer_email,
    event: "payment_confirmed",
    subject: `[LHT ACADEMY] Xác nhận thanh toán đơn hàng ${order.order_code}`,
    html: `<p>Xin chào ${order.buyer_name},</p><p>Đơn hàng <strong>${order.order_code}</strong> đã được thanh toán thành công. Quyền truy cập đã được tự động kích hoạt.</p>`,
  });

  return NextResponse.json({ ok: true });
}
