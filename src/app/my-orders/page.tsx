import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth/server";
import {
  getOrderStatusLabel,
  getPaymentMethodLabel,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/payments/types";
import { getActiveVietQRBankConfig } from "@/lib/payments/bank-config";
import { buildVietQRImageUrl } from "@/lib/payments/providers";
import { formatVND } from "@/lib/utils";
import { CancelOrderButton } from "@/components/payments/cancel-order-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi",
  description: "Theo dõi lịch sử đơn hàng và trạng thái thanh toán tại LHT ACADEMY.",
};

export default async function MyOrdersPage() {
  const profile = await requireAuth();
  const supabase = await createClient();

  const [{ data: ordersData }, { data: subsData }, bankConfig] =
    await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(item_name, item_type, plan_id, course_id)")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("subscriptions")
        .select("order_id, expires_at, status")
        .eq("user_id", profile.id),
      getActiveVietQRBankConfig(),
    ]);

  const subByOrder = new Map(
    (subsData ?? []).filter((s) => s.order_id).map((s) => [s.order_id!, s])
  );

  const orders = ordersData ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="cyan">LỊCH SỬ GIAO DỊCH</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Đơn hàng của tôi
          </h1>
        </div>
        <Link
          href="/pricing"
          className="rounded-xl bg-[#102B50] px-4 py-2.5 text-xs font-bold text-white"
        >
          Xem Bảng giá gói thành viên
        </Link>
      </div>

      {orders.length === 0 ? (
        <Card className="p-12 text-center">
          <Receipt className="mx-auto h-10 w-10 text-[#102B50]/30" />
          <p className="mt-3 text-base font-bold text-[#07172B]">
            Bạn chưa có đơn hàng nào
          </p>
          <p className="mt-1 text-sm text-[#102B50]/70">
            Các đơn hàng mua khóa học hoặc đăng ký gói thành viên sẽ hiển thị
            tại đây.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const items = (order.order_items ?? []) as {
              item_name: string;
              item_type: string;
            }[];
            const sub = subByOrder.get(order.id);
            const status = order.status as OrderStatus;
            const badgeVariant =
              status === "paid"
                ? "success"
                : status === "pending"
                ? "gold"
                : "neutral";

            return (
              <Card key={order.id} className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-extrabold text-[#07172B]">
                        {order.order_code}
                      </span>
                      <Badge variant={badgeVariant}>
                        {getOrderStatusLabel(status)}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-[#102B50]">
                      {items.map((i) => i.item_name).join(", ") || "Đơn hàng"}
                    </p>
                    <p className="text-xs text-[#102B50]/65">
                      Ngày tạo:{" "}
                      {new Date(order.created_at).toLocaleString("vi-VN")} •{" "}
                      {getPaymentMethodLabel(order.payment_method as PaymentMethod)}
                    </p>
                    {sub && (
                      <p className="text-xs text-emerald-700 font-semibold">
                        Thời hạn quyền truy cập:{" "}
                        {sub.expires_at
                          ? `Đến ${new Date(sub.expires_at).toLocaleDateString("vi-VN")}`
                          : "Trọn đời"}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className="text-lg font-extrabold text-[#07172B]">
                      {formatVND(order.total_vnd)}
                    </span>
                    {status === "pending" && (
                      <CancelOrderButton orderId={order.id} />
                    )}
                  </div>
                </div>

                {status === "pending" &&
                  order.payment_method === "vietqr" &&
                  (() => {
                    const qrUrl = buildVietQRImageUrl({
                      amountVnd: order.total_vnd,
                      orderCode: order.order_code,
                      bankConfig,
                    });
                    if (!qrUrl && !bankConfig.accountNumber) return null;
                    return (
                      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#102B50]/10 bg-[#F4F7FB] p-4 text-xs">
                        {qrUrl && (
                          <div className="flex flex-col items-center gap-1.5">
                            <img
                              src={qrUrl}
                              alt={`VietQR ${order.order_code}`}
                              className="h-44 w-44 rounded-xl border border-[#102B50]/10 bg-white p-2 object-contain"
                            />
                            <a
                              href={qrUrl}
                              download={`VietQR-${order.order_code}.png`}
                              className="text-[11px] font-bold text-[#102B50] underline hover:text-[#43C8F5]"
                            >
                              Tải ảnh QR
                            </a>
                          </div>
                        )}
                        <div className="space-y-1 text-[#102B50]/80">
                          <p className="font-bold text-[#07172B]">
                            Thông tin chuyển khoản VietQR
                          </p>
                          {bankConfig.bankName && (
                            <p>
                              Ngân hàng: <strong>{bankConfig.bankName}</strong>
                            </p>
                          )}
                          {bankConfig.accountNumber && (
                            <p>
                              Số tài khoản:{" "}
                              <strong className="font-mono">
                                {bankConfig.accountNumber}
                              </strong>
                            </p>
                          )}
                          {bankConfig.accountName && (
                            <p>
                              Chủ tài khoản:{" "}
                              <strong>{bankConfig.accountName}</strong>
                            </p>
                          )}
                          <p>
                            Nội dung CK:{" "}
                            <strong className="font-mono text-[#07172B]">
                              {order.order_code}
                            </strong>
                          </p>
                        </div>
                      </div>
                    );
                  })()}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
