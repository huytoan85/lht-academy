"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  adminConfirmOrderPaymentAction,
  adminCreateCouponAction,
  adminManageSubscriptionAction,
  adminRefundOrderAction,
  adminToggleCouponAction,
  adminTogglePlanCourseAction,
  adminUpdateOrderStatusAction,
  adminUpdatePlanAction,
} from "@/lib/payments/actions";
import {
  getBillingCycleLabel,
  getOrderStatusLabel,
  type BillingCycle,
  type CouponRecord,
  type MembershipPlanRecord,
  type OrderStatus,
} from "@/lib/payments/types";
import { formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface AdminOrderView {
  id: string;
  orderCode: string;
  buyerName: string;
  buyerEmail: string;
  itemName: string;
  totalVnd: number;
  paymentMethod: string;
  status: OrderStatus;
  proofNote: string | null;
  createdAt: string;
}

export interface AdminSubscriptionView {
  id: string;
  userEmail: string;
  userName: string;
  planName: string;
  status: string;
  expiresAt: string | null;
}

interface AdminMembershipsClientProps {
  plans: MembershipPlanRecord[];
  courses: { id: string; title: string }[];
  planCoursePairs: { plan_id: string; course_id: string }[];
  orders: AdminOrderView[];
  subscriptions: AdminSubscriptionView[];
  coupons: CouponRecord[];
}

export function AdminMembershipsClient({
  plans,
  courses,
  planCoursePairs,
  orders,
  subscriptions,
  coupons,
}: AdminMembershipsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percent" | "fixed">("percent");
  const [newCouponVal, setNewCouponVal] = useState(10);

  function runAction(fn: () => Promise<{ ok: boolean; message: string }>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      router.refresh();
    });
  }

  function handlePlanSave(e: React.FormEvent<HTMLFormElement>, plan: MembershipPlanRecord) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = String(formData.get("name") || plan.name);
    const description = String(formData.get("description") || "");
    const priceVnd = Number(formData.get("priceVnd") || 0);
    const billingCycle = String(formData.get("billingCycle") || plan.billing_cycle) as BillingCycle;
    const durationRaw = String(formData.get("durationDays") || "");
    const durationDays = durationRaw ? Number(durationRaw) : null;
    const featuresText = String(formData.get("features") || "");
    const features = featuresText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const isActive = formData.get("isActive") === "on";

    runAction(() =>
      adminUpdatePlanAction(plan.id, {
        name,
        description,
        priceVnd,
        billingCycle,
        durationDays,
        features,
        isActive,
      })
    );
  }

  function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    runAction(() =>
      adminCreateCouponAction({
        code: newCouponCode,
        discountType: newCouponType,
        discountValue: newCouponVal,
        appliesTo: "all",
        maxUses: null,
      })
    );
    setNewCouponCode("");
  }

  return (
    <div className="space-y-10">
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

      {/* 1. ORDERS & BANK TRANSFER VERIFICATION */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#07172B]">
          Đơn hàng &amp; Xác nhận thanh toán ({orders.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#102B50]/10">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-bold text-[#07172B]">
                    {o.orderCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{o.buyerName}</p>
                    <p className="text-[#102B50]/65">{o.buyerEmail}</p>
                    {o.proofNote && (
                      <p className="mt-1 text-[11px] text-[#0a6d91]">
                        Ghi chú CK: {o.proofNote}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium">{o.itemName}</td>
                  <td className="px-4 py-3 font-bold">{formatVND(o.totalVnd)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        o.status === "paid"
                          ? "success"
                          : o.status === "pending"
                          ? "gold"
                          : "neutral"
                      }
                    >
                      {getOrderStatusLabel(o.status)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap gap-1.5 justify-end">
                      {o.status === "pending" && (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => adminConfirmOrderPaymentAction(o.id))
                            }
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Xác nhận đã thu tiền
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() =>
                                adminUpdateOrderStatusAction(o.id, "failed")
                              )
                            }
                            className="rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Thất bại
                          </button>
                        </>
                      )}
                      {o.status === "paid" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => adminRefundOrderAction(o.id))
                          }
                          className="rounded-lg border border-[#102B50]/20 px-2.5 py-1 font-semibold text-[#102B50] hover:bg-[#F4F7FB] cursor-pointer"
                        >
                          Hoàn tiền &amp; Thu hồi
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 2. MEMBERSHIP PLANS & INCLUDED COURSES */}
      <div className="space-y-4">
        <h2 className="text-xl font-extrabold text-[#07172B]">
          Cấu hình Gói thành viên &amp; Khóa học thuộc gói
        </h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => {
            const linkedIds = new Set(
              planCoursePairs
                .filter((p) => p.plan_id === plan.id)
                .map((p) => p.course_id)
            );
            return (
              <Card key={plan.id} className="p-6 space-y-5">
                <form
                  onSubmit={(e) => handlePlanSave(e, plan)}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="navy">{plan.code}</Badge>
                    <span className="text-xs text-[#102B50]/65">
                      {getBillingCycleLabel(plan.billing_cycle)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Tên gói
                    </label>
                    <input
                      name="name"
                      defaultValue={plan.name}
                      className="h-9 w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs font-bold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Giá (VNĐ)
                      </label>
                      <input
                        name="priceVnd"
                        type="number"
                        min={0}
                        defaultValue={plan.price_vnd}
                        className="h-9 w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Thời hạn (ngày)
                      </label>
                      <input
                        name="durationDays"
                        type="number"
                        min={1}
                        defaultValue={plan.duration_days ?? ""}
                        placeholder="Trọn đời"
                        className="h-9 w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Chu kỳ
                    </label>
                    <select
                      name="billingCycle"
                      defaultValue={plan.billing_cycle}
                      className="h-9 w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] px-2 text-xs"
                    >
                      <option value="monthly">monthly</option>
                      <option value="quarterly">quarterly</option>
                      <option value="yearly">yearly</option>
                      <option value="lifetime">lifetime</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Mô tả
                    </label>
                    <textarea
                      name="description"
                      rows={2}
                      defaultValue={plan.description}
                      className="w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] p-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Quyền lợi (mỗi dòng 1 ý)
                    </label>
                    <textarea
                      name="features"
                      rows={3}
                      defaultValue={(plan.features ?? []).join("\n")}
                      className="w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] p-2 text-xs"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      name="isActive"
                      defaultChecked={plan.is_active}
                    />
                    Đang mở bán
                  </label>

                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    disabled={isPending}
                  >
                    Lưu cấu hình {plan.code}
                  </Button>
                </form>

                {plan.code !== "FREE" && (
                  <div className="border-t border-[#102B50]/10 pt-4 space-y-2">
                    <p className="text-xs font-bold text-[#07172B]">
                      Khóa học thuộc gói {plan.code}:
                    </p>
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {courses.map((c) => {
                        const checked = linkedIds.has(c.id);
                        return (
                          <label
                            key={c.id}
                            className="flex items-center gap-2 text-xs cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isPending}
                              onChange={(e) =>
                                runAction(() =>
                                  adminTogglePlanCourseAction(
                                    plan.id,
                                    c.id,
                                    e.target.checked
                                  )
                                )
                              }
                            />
                            <span className="line-clamp-1">{c.title}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* 3. SUBSCRIPTIONS */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#07172B]">
          Danh sách thành viên đang đăng ký gói ({subscriptions.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
              <tr>
                <th className="px-4 py-3">Thành viên</th>
                <th className="px-4 py-3">Gói</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Hết hạn</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#102B50]/10">
              {subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold">{s.userName || "(Chưa đặt tên)"}</p>
                    <p className="text-[#102B50]/65">{s.userEmail}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">{s.planName}</td>
                  <td className="px-4 py-3">
                    <Badge variant={s.status === "active" ? "success" : "neutral"}>
                      {s.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {s.expiresAt
                      ? new Date(s.expiresAt).toLocaleDateString("vi-VN")
                      : "Trọn đời"}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() =>
                          adminManageSubscriptionAction(s.id, "extend_30d")
                        )
                      }
                      className="rounded-lg border border-[#102B50]/20 px-2.5 py-1 font-semibold hover:bg-[#F4F7FB] cursor-pointer"
                    >
                      +30 ngày
                    </button>
                    {s.status === "active" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          runAction(() =>
                            adminManageSubscriptionAction(s.id, "revoke")
                          )
                        }
                        className="rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        Ngừng gói
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 4. COUPONS */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#07172B]">
          Mã giảm giá (Coupons)
        </h2>
        <form onSubmit={handleCreateCoupon} className="flex flex-wrap gap-3">
          <input
            type="text"
            required
            value={newCouponCode}
            onChange={(e) => setNewCouponCode(e.target.value)}
            placeholder="Mã (VD: TOANLE10)"
            className="h-10 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs uppercase"
          />
          <select
            value={newCouponType}
            onChange={(e) =>
              setNewCouponType(e.target.value as "percent" | "fixed")
            }
            className="h-10 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
          >
            <option value="percent">Giảm %</option>
            <option value="fixed">Giảm VNĐ</option>
          </select>
          <input
            type="number"
            min={1}
            value={newCouponVal}
            onChange={(e) => setNewCouponVal(Number(e.target.value))}
            className="h-10 w-32 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
          />
          <Button type="submit" size="sm" variant="primary" disabled={isPending}>
            Tạo mã giảm giá
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-2 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 py-2 text-xs"
            >
              <span className="font-mono font-bold">{c.code}</span>
              <span>
                ({c.discount_type === "percent" ? `${c.discount_value}%` : formatVND(c.discount_value)})
              </span>
              <button
                type="button"
                onClick={() =>
                  runAction(() => adminToggleCouponAction(c.id, !c.is_active))
                }
                className="font-bold text-[#102B50] underline cursor-pointer"
              >
                {c.is_active ? "Tắt" : "Bật"}
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
