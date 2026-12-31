import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import type { CouponRecord } from "@/lib/payments/types";
import { CouponsManagerClient } from "@/components/admin/coupons-manager-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Quản lý mã giảm giá",
};

export default async function AdminCouponsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="gold">KHUYẾN MÃI &amp; COUPONS</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
          Quản lý mã giảm giá
        </h1>
      </div>

      <CouponsManagerClient coupons={(data ?? []) as CouponRecord[]} />
    </div>
  );
}
