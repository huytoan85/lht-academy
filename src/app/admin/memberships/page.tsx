import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import type {
  CouponRecord,
  MembershipPlanRecord,
  OrderStatus,
} from "@/lib/payments/types";
import {
  AdminMembershipsClient,
  type AdminOrderView,
  type AdminSubscriptionView,
} from "@/components/payments/admin-memberships-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Quản lý thành viên & Thanh toán",
};

export default async function AdminMembershipsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [
    { data: plansData },
    { data: coursesData },
    { data: pairsData },
    { data: ordersData },
    { data: paymentsData },
    { data: subsData },
    { data: couponsData },
  ] = await Promise.all([
    supabase
      .from("membership_plans")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("courses")
      .select("id, title")
      .order("created_at", { ascending: false }),
    supabase.from("plan_course_access").select("plan_id, course_id"),
    supabase
      .from("orders")
      .select("*, order_items(item_name)")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("payments").select("order_id, proof_note"),
    supabase
      .from("subscriptions")
      .select("id, user_id, plan_id, status, expires_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const userIds = Array.from(
    new Set((subsData ?? []).map((s) => s.user_id))
  );
  const { data: profilesData } =
    userIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, email, full_name")
          .in("id", userIds)
      : { data: [] };

  const profileMap = new Map(
    (profilesData ?? []).map((p) => [p.id, p])
  );
  const planMap = new Map(
    ((plansData ?? []) as MembershipPlanRecord[]).map((p) => [p.id, p.name])
  );
  const paymentNoteMap = new Map(
    (paymentsData ?? []).map((p) => [p.order_id, p.proof_note])
  );

  const orders: AdminOrderView[] = (ordersData ?? []).map((o) => {
    const items = (o.order_items ?? []) as { item_name: string }[];
    return {
      id: o.id,
      orderCode: o.order_code,
      buyerName: o.buyer_name,
      buyerEmail: o.buyer_email,
      itemName: items.map((i) => i.item_name).join(", ") || "Đơn hàng",
      totalVnd: o.total_vnd,
      paymentMethod: o.payment_method,
      status: o.status as OrderStatus,
      proofNote: paymentNoteMap.get(o.id) ?? null,
      createdAt: o.created_at,
    };
  });

  const subscriptions: AdminSubscriptionView[] = (subsData ?? []).map((s) => {
    const u = profileMap.get(s.user_id);
    return {
      id: s.id,
      userEmail: u?.email ?? s.user_id,
      userName: u?.full_name ?? "",
      planName: planMap.get(s.plan_id) ?? s.plan_id,
      status: s.status,
      expiresAt: s.expires_at,
    };
  });

  const nowMs = Date.now();
  const soonMs = nowMs + 14 * 24 * 60 * 60 * 1000;
  const planCodeById = new Map(
    ((plansData ?? []) as MembershipPlanRecord[]).map((p) => [p.id, p.code])
  );
  const activeSubsCount = (subsData ?? []).filter(
    (s) => s.status === "active" && (!s.expires_at || new Date(s.expires_at).getTime() > nowMs)
  ).length;
  const expiringSoonCount = (subsData ?? []).filter(
    (s) =>
      s.status === "active" &&
      s.expires_at &&
      new Date(s.expires_at).getTime() > nowMs &&
      new Date(s.expires_at).getTime() <= soonMs
  ).length;
  const expiredSubsCount = (subsData ?? []).filter(
    (s) =>
      s.status === "expired" ||
      (s.status === "active" && s.expires_at && new Date(s.expires_at).getTime() <= nowMs)
  ).length;
  const freeSubCount = (subsData ?? []).filter(
    (s) => s.status === "active" && planCodeById.get(s.plan_id) === "FREE"
  ).length;
  const basicSubCount = (subsData ?? []).filter(
    (s) => s.status === "active" && planCodeById.get(s.plan_id) === "BASIC"
  ).length;
  const premiumSubCount = (subsData ?? []).filter(
    (s) => s.status === "active" && planCodeById.get(s.plan_id) === "PREMIUM"
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Admin Dashboard
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Badge variant="gold">ADMIN BILLING &amp; MEMBERSHIPS</Badge>
          <h1 className="text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Quản lý gói thành viên &amp; Thanh toán
          </h1>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-[#102B50]/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">FREE</p>
          <p className="mt-1 text-xl font-extrabold text-[#07172B]">{freeSubCount}</p>
        </div>
        <div className="rounded-2xl border border-[#102B50]/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">BASIC</p>
          <p className="mt-1 text-xl font-extrabold text-[#43C8F5]">{basicSubCount}</p>
        </div>
        <div className="rounded-2xl border border-[#102B50]/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">PREMIUM</p>
          <p className="mt-1 text-xl font-extrabold text-[#D6B15E]">{premiumSubCount}</p>
        </div>
        <div className="rounded-2xl border border-[#102B50]/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">Đang hoạt động</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-700">{activeSubsCount}</p>
        </div>
        <div className="rounded-2xl border border-[#102B50]/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">Sắp hết hạn (≤14d)</p>
          <p className="mt-1 text-xl font-extrabold text-amber-600">{expiringSoonCount}</p>
        </div>
        <div className="rounded-2xl border border-[#102B50]/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">Đã hết hạn</p>
          <p className="mt-1 text-xl font-extrabold text-[#102B50]/60">{expiredSubsCount}</p>
        </div>
      </div>

      <AdminMembershipsClient
        plans={(plansData ?? []) as MembershipPlanRecord[]}
        courses={coursesData ?? []}
        planCoursePairs={pairsData ?? []}
        orders={orders}
        subscriptions={subscriptions}
        coupons={(couponsData ?? []) as CouponRecord[]}
      />
    </div>
  );
}
