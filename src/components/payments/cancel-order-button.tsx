"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cancelPendingOrderAction } from "@/lib/payments/actions";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleCancel() {
    if (!confirm("Bạn có chắc muốn hủy đơn hàng đang chờ này?")) return;
    startTransition(async () => {
      await cancelPendingOrderAction(orderId);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleCancel}
      disabled={isPending}
      className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
    >
      {isPending ? "Đang hủy..." : "Hủy đơn"}
    </button>
  );
}
