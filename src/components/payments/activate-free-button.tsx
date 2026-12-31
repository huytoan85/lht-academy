"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { activateFreePlanAction } from "@/lib/payments/actions";
import { Button } from "@/components/ui/button";

export function ActivateFreeButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function handleActivate() {
    setMsg(null);
    startTransition(async () => {
      const res = await activateFreePlanAction();
      setMsg(res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={handleActivate}
        disabled={isPending}
      >
        {isPending ? "Đang kích hoạt..." : "Kích hoạt gói FREE"}
      </Button>
      {msg && <p className="text-center text-xs text-[#102B50]">{msg}</p>}
    </div>
  );
}
