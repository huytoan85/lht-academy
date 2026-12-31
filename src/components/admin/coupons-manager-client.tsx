"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";
import { adminCreateDetailedCouponAction } from "@/lib/admin/actions";
import { adminToggleCouponAction } from "@/lib/payments/actions";
import type { CouponRecord } from "@/lib/payments/types";
import { formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CouponsManagerClientProps {
  coupons: CouponRecord[];
}

export function CouponsManagerClient({ coupons }: CouponsManagerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState(10);
  const [appliesTo, setAppliesTo] = useState<"all" | "course" | "membership">("all");
  const [maxUses, setMaxUses] = useState("");
  const [minOrderVnd, setMinOrderVnd] = useState(0);
  const [expiresAt, setExpiresAt] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adminCreateDetailedCouponAction({
        code,
        discountType,
        discountValue,
        appliesTo,
        maxUses: maxUses ? Number(maxUses) : null,
        minOrderVnd,
        expiresAt: expiresAt || null,
      });
      setFeedback(res);
      if (res.ok) {
        setCode("");
        router.refresh();
      }
    });
  }

  function handleToggle(id: string, nextActive: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminToggleCouponAction(id, nextActive);
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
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

      <Card className="p-6">
        <h2 className="text-base font-extrabold text-[#07172B]">
          Tạo mã giảm giá mới
        </h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Mã giảm giá *</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="TOANLE20"
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Loại giảm</label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percent" | "fixed")
              }
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            >
              <option value="percent">Phần trăm (%)</option>
              <option value="fixed">Số tiền cố định (VNĐ)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Giá trị *</label>
            <input
              type="number"
              min={1}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Áp dụng cho</label>
            <select
              value={appliesTo}
              onChange={(e) =>
                setAppliesTo(e.target.value as "all" | "course" | "membership")
              }
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            >
              <option value="all">Tất cả</option>
              <option value="course">Chỉ khóa học lẻ</option>
              <option value="membership">Chỉ gói thành viên</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Giới hạn lượt dùng
            </label>
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Không giới hạn"
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Đơn tối thiểu (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderVnd}
              onChange={(e) => setMinOrderVnd(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Hạn sử dụng</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              variant="primary"
              className="w-full h-10"
              disabled={isPending}
            >
              <Plus className="h-4 w-4" />
              Tạo mã
            </Button>
          </div>
        </form>
      </Card>

      <div className="overflow-x-auto rounded-2xl border border-[#102B50]/10 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
            <tr>
              <th className="px-4 py-3">Mã</th>
              <th className="px-4 py-3">Mức giảm</th>
              <th className="px-4 py-3">Phạm vi</th>
              <th className="px-4 py-3">Lượt dùng</th>
              <th className="px-4 py-3">Hết hạn</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#102B50]/10">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-mono font-bold text-[#07172B]">
                  {c.code}
                </td>
                <td className="px-4 py-3 font-semibold">
                  {c.discount_type === "percent"
                    ? `${c.discount_value}%`
                    : formatVND(c.discount_value)}
                </td>
                <td className="px-4 py-3">{c.applies_to}</td>
                <td className="px-4 py-3">
                  {c.used_count} / {c.max_uses ?? "∞"}
                </td>
                <td className="px-4 py-3">
                  {c.expires_at
                    ? new Date(c.expires_at).toLocaleDateString("vi-VN")
                    : "Không giới hạn"}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={c.is_active ? "success" : "neutral"}>
                    {c.is_active ? "Đang bật" : "Đã tắt"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggle(c.id, !c.is_active)}
                    className="rounded-lg border border-[#102B50]/20 px-3 py-1 font-semibold hover:bg-[#F4F7FB] cursor-pointer"
                  >
                    {c.is_active ? "Tắt mã" : "Bật mã"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
