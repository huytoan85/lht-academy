"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  QrCode,
  Tag,
} from "lucide-react";
import {
  createCheckoutOrderAction,
  submitBankTransferNoticeAction,
  validateCouponAction,
} from "@/lib/payments/actions";
import type { ProviderStatus, VietQRBankConfig } from "@/lib/payments/providers";
import type { PaymentProviderId } from "@/lib/payments/types";
import { formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CheckoutClientProps {
  orderType: "course" | "membership";
  targetId: string;
  itemName: string;
  itemSubtitle: string;
  subtotalVnd: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  providers: ProviderStatus[];
  bankConfig: VietQRBankConfig;
}

export function CheckoutClient({
  orderType,
  targetId,
  itemName,
  itemSubtitle,
  subtotalVnd,
  buyerName: initName,
  buyerEmail: initEmail,
  buyerPhone: initPhone,
  providers,
  bankConfig,
}: CheckoutClientProps) {
  const [isPending, startTransition] = useTransition();
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );

  const [buyerName, setBuyerName] = useState(initName);
  const [buyerEmail, setBuyerEmail] = useState(initEmail);
  const [buyerPhone, setBuyerPhone] = useState(initPhone);
  const [paymentMethod, setPaymentMethod] = useState<PaymentProviderId>("vietqr");
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [couponCode, setCouponCode] = useState("");
  const [discountVnd, setDiscountVnd] = useState(0);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [createdOrder, setCreatedOrder] = useState<{
    orderId: string;
    orderCode: string;
    totalVnd: number;
    qrUrl: string | null;
  } | null>(null);
  const [proofNote, setProofNote] = useState("");
  const [noticeSent, setNoticeSent] = useState(false);

  const totalVnd = Math.max(0, subtotalVnd - discountVnd);

  function handleApplyCoupon() {
    setCouponMessage(null);
    startTransition(async () => {
      const res = await validateCouponAction(couponCode, orderType, subtotalVnd);
      setCouponMessage(res.message);
      setDiscountVnd(res.ok ? res.discountVnd : 0);
    });
  }

  function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await createCheckoutOrderAction({
        orderType,
        targetId,
        paymentMethod,
        couponCode: discountVnd > 0 ? couponCode : "",
        buyerName,
        buyerEmail,
        buyerPhone,
        idempotencyKey,
        acceptTerms,
      });

      if (!res.ok || !res.orderId || !res.orderCode) {
        setFeedback({ ok: false, message: res.message });
        return;
      }

      setCreatedOrder({
        orderId: res.orderId,
        orderCode: res.orderCode,
        totalVnd: res.totalVnd ?? totalVnd,
        qrUrl: res.qrUrl ?? null,
      });
    });
  }

  function handleNotifyTransfer() {
    if (!createdOrder) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await submitBankTransferNoticeAction(
        createdOrder.orderId,
        proofNote
      );
      setFeedback(res);
      if (res.ok) setNoticeSent(true);
    });
  }

  if (createdOrder) {
    return (
      <Card className="mx-auto max-w-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="gold">CHỜ THANH TOÁN</Badge>
          <h2 className="text-2xl font-extrabold text-[#07172B]">
            Đơn hàng {createdOrder.orderCode}
          </h2>
          <p className="text-sm text-[#102B50]/75">
            Vui lòng chuyển khoản đúng số tiền và nội dung để hệ thống đối soát
            nhanh nhất.
          </p>
        </div>

        <div className="rounded-2xl border border-[#102B50]/15 bg-[#F4F7FB] p-5 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-[#102B50]/70">Sản phẩm:</span>
            <strong className="text-[#07172B]">{itemName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#102B50]/70">Số tiền thanh toán:</span>
            <strong className="text-lg text-[#102B50]">
              {formatVND(createdOrder.totalVnd)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#102B50]/70">Nội dung chuyển khoản:</span>
            <strong className="font-mono text-[#07172B]">
              {createdOrder.orderCode}
            </strong>
          </div>
          {bankConfig.accountNumber && (
            <>
              <div className="flex justify-between">
                <span className="text-[#102B50]/70">Ngân hàng:</span>
                <strong>{bankConfig.bankName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#102B50]/70">Số tài khoản:</span>
                <strong className="font-mono">{bankConfig.accountNumber}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#102B50]/70">Chủ tài khoản:</span>
                <strong>{bankConfig.accountName}</strong>
              </div>
              {bankConfig.bankBranch && (
                <div className="flex justify-between">
                  <span className="text-[#102B50]/70">Chi nhánh:</span>
                  <strong>{bankConfig.bankBranch}</strong>
                </div>
              )}
            </>
          )}
        </div>

        {createdOrder.qrUrl ? (
          <div className="flex flex-col items-center gap-2.5">
            <img
              src={createdOrder.qrUrl}
              alt={`VietQR ${createdOrder.orderCode}`}
              className="h-64 w-64 rounded-2xl border border-[#102B50]/15 bg-white p-3 object-contain"
            />
            <p className="text-xs text-[#102B50]/65">
              Quét mã VietQR bằng ứng dụng ngân hàng của bạn
            </p>
            <a
              href={createdOrder.qrUrl}
              download={`VietQR-${createdOrder.orderCode}.png`}
              className="text-xs font-bold text-[#102B50] underline hover:text-[#43C8F5]"
            >
              Tải ảnh QR về máy
            </a>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            Học viện chưa cập nhật đầy đủ thông tin tài khoản ngân hàng để tạo
            mã QR tự động. Vui lòng liên hệ Hotline/Zalo{" "}
            <strong className="font-semibold">0933750577</strong> hoặc xem lại
            đơn hàng tại{" "}
            <Link href="/my-orders" className="font-bold underline">
              Đơn hàng của tôi
            </Link>
            .
          </div>
        )}

        {feedback && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
              feedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {!noticeSent ? (
          <div className="space-y-3 border-t border-[#102B50]/10 pt-5">
            <label className="block text-xs font-semibold text-[#07172B]">
              Ghi chú giao dịch / Mã tham chiếu ngân hàng (không bắt buộc)
            </label>
            <input
              type="text"
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="Ví dụ: Đã chuyển từ VCB lúc 10:15..."
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
            <Button
              type="button"
              variant="primary"
              className="w-full"
              onClick={handleNotifyTransfer}
              disabled={isPending}
            >
              {isPending
                ? "Đang gửi..."
                : "Tôi đã chuyển khoản — Gửi xác nhận đối soát"}
            </Button>
          </div>
        ) : (
          <div className="text-center">
            <Link
              href="/my-orders"
              className="inline-flex h-11 items-center rounded-xl bg-[#102B50] px-6 text-sm font-bold text-white"
            >
              Theo dõi trạng thái tại Đơn hàng của tôi
            </Link>
          </div>
        )}
      </Card>
    );
  }

  return (
    <form onSubmit={handleCreateOrder} className="grid gap-8 lg:grid-cols-12">
      {/* Left: Buyer & Payment Method */}
      <div className="space-y-6 lg:col-span-7">
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#07172B]">
            1. Thông tin người mua
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Email nhận thông báo *
              </label>
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#07172B]">
            2. Phương thức thanh toán
          </h2>
          <div className="space-y-3">
            {providers.map((p) => {
              const disabled = p.id !== "vietqr" && !p.configured;
              return (
                <label
                  key={p.id}
                  className={`flex items-start gap-3 rounded-2xl border p-4 transition-colors ${
                    disabled
                      ? "border-[#102B50]/10 bg-[#F4F7FB]/50 opacity-60 cursor-not-allowed"
                      : paymentMethod === p.id
                      ? "border-[#43C8F5] bg-[#43C8F5]/5 cursor-pointer"
                      : "border-[#102B50]/15 bg-white cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={p.id}
                    disabled={disabled}
                    checked={paymentMethod === p.id}
                    onChange={() => setPaymentMethod(p.id)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {p.id === "vietqr" ? (
                        <QrCode className="h-4 w-4 text-[#102B50]" />
                      ) : (
                        <CreditCard className="h-4 w-4 text-[#102B50]" />
                      )}
                      <span className="text-sm font-bold text-[#07172B]">
                        {p.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#102B50]/70">
                      {p.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Right: Summary & Coupon */}
      <div className="lg:col-span-5">
        <Card className="p-6 space-y-5 sticky top-24">
          <h2 className="text-lg font-extrabold text-[#07172B]">
            Tóm tắt đơn hàng
          </h2>
          <div className="rounded-xl bg-[#F4F7FB] p-4">
            <p className="text-sm font-bold text-[#07172B]">{itemName}</p>
            <p className="mt-1 text-xs text-[#102B50]/70">{itemSubtitle}</p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#07172B]">
              Mã giảm giá (nếu có)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#102B50]/45" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Nhập mã..."
                  className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] pl-9 pr-3 text-xs uppercase"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleApplyCoupon}
                disabled={isPending}
              >
                Áp dụng
              </Button>
            </div>
            {couponMessage && (
              <p className="text-xs text-[#102B50]/80">{couponMessage}</p>
            )}
          </div>

          <div className="space-y-2 border-t border-[#102B50]/10 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#102B50]/70">Giá gốc</span>
              <span>{formatVND(subtotalVnd)}</span>
            </div>
            {discountVnd > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Giảm giá</span>
                <span>-{formatVND(discountVnd)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#102B50]/10 pt-3 text-base font-extrabold text-[#07172B]">
              <span>Tổng thanh toán</span>
              <span className="text-[#102B50]">{formatVND(totalVnd)}</span>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#102B50]/80 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Tôi đồng ý với điều khoản thanh toán và chính sách hoàn học phí của
              LHT ACADEMY.
            </span>
          </label>

          {feedback && !feedback.ok && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{feedback.message}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            className="w-full h-12"
            disabled={isPending}
          >
            {isPending ? "Đang tạo đơn hàng..." : "Tạo đơn hàng thanh toán"}
          </Button>
        </Card>
      </div>
    </form>
  );
}
