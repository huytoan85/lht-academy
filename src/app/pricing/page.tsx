import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserProfile } from "@/lib/auth/server";
import {
  getBillingCycleLabel,
  type MembershipPlanRecord,
} from "@/lib/payments/types";
import { formatVND } from "@/lib/utils";
import { ActivateFreeButton } from "@/components/payments/activate-free-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Bảng giá & Gói thành viên",
  description:
    "Lựa chọn gói thành viên FREE, BASIC hoặc PREMIUM tại LHT ACADEMY.",
};

export default async function PricingPage() {
  const supabase = await createClient();
  const profile = await getCurrentUserProfile();

  const [{ data: plansData }, { data: accessData }, { data: coursesData }] =
    await Promise.all([
      supabase
        .from("membership_plans")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase.from("plan_course_access").select("plan_id, course_id"),
      supabase
        .from("courses")
        .select("id, title, slug")
        .eq("status", "published"),
    ]);

  let userSubs: {
    plan_id: string;
    status: string;
    expires_at: string | null;
  }[] = [];
  let pendingPlanIds = new Set<string>();

  if (profile) {
    const [{ data: subs }, { data: pendingOrders }] = await Promise.all([
      supabase
        .from("subscriptions")
        .select("plan_id, status, expires_at")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("id, order_items(plan_id)")
        .eq("user_id", profile.id)
        .eq("status", "pending")
        .eq("order_type", "membership"),
    ]);

    userSubs = subs ?? [];
    for (const o of pendingOrders ?? []) {
      const items = (o.order_items ?? []) as { plan_id: string | null }[];
      for (const it of items) {
        if (it.plan_id) pendingPlanIds.add(it.plan_id);
      }
    }
  }

  const courseMap = new Map((coursesData ?? []).map((c) => [c.id, c]));
  const plans = (plansData ?? []) as MembershipPlanRecord[];
  const nowIso = new Date().toISOString();

  return (
    <div className="flex flex-col">
      <section className="bg-gradient-to-br from-[#07172B] to-[#102B50] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="cyan">BẢNG GIÁ THÀNH VIÊN</Badge>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Đầu tư đúng cách cho năng lực tương lai
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-white/80 sm:text-base">
            Chọn gói thành viên phù hợp hoặc mua lẻ từng khóa học riêng biệt
            trong thư viện khóa học.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {plans.map((plan) => {
            const isPremium = plan.code === "PREMIUM";
            const includedCourses = (accessData ?? [])
              .filter((a) => a.plan_id === plan.id)
              .map((a) => courseMap.get(a.course_id))
              .filter(Boolean) as { id: string; title: string; slug: string }[];

            const latestSub = userSubs.find((s) => s.plan_id === plan.id);
            const isSubActive =
              latestSub?.status === "active" &&
              (!latestSub.expires_at || latestSub.expires_at > nowIso);
            const isSubExpired =
              latestSub &&
              (latestSub.status === "expired" ||
                (latestSub.status === "active" &&
                  latestSub.expires_at &&
                  latestSub.expires_at <= nowIso));
            const isPending = pendingPlanIds.has(plan.id);

            return (
              <Card
                key={plan.id}
                className={
                  isPremium
                    ? "relative flex flex-col border-2 border-[#D6B15E] bg-[#07172B] p-8 text-white shadow-xl"
                    : "flex flex-col p-8"
                }
              >
                {isPremium && (
                  <span className="absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full bg-[#D6B15E] px-3.5 py-1 text-xs font-extrabold text-[#07172B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    TOÀN QUYỀN
                  </span>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      isPremium
                        ? "text-xs font-bold tracking-widest text-[#43C8F5]"
                        : "text-xs font-bold tracking-widest text-[#102B50]/60"
                    }
                  >
                    GÓI {plan.code}
                  </span>

                  {isSubActive && <Badge variant="success">Đang hoạt động</Badge>}
                  {!isSubActive && isPending && (
                    <Badge variant="gold">
                      <Clock className="h-3 w-3" />
                      Chờ thanh toán
                    </Badge>
                  )}
                  {!isSubActive && !isPending && isSubExpired && (
                    <Badge variant="neutral">Đã hết hạn</Badge>
                  )}
                </div>

                <h2 className="mt-2 text-2xl font-extrabold">{plan.name}</h2>
                <p
                  className={
                    isPremium
                      ? "mt-2 text-sm text-white/75"
                      : "mt-2 text-sm text-[#102B50]/75"
                  }
                >
                  {plan.description}
                </p>

                <div className="mt-6 border-y border-current/10 py-4">
                  <p className="text-3xl font-extrabold">
                    {formatVND(plan.price_vnd)}
                  </p>
                  <p
                    className={
                      isPremium
                        ? "mt-1 text-xs text-white/65"
                        : "mt-1 text-xs text-[#102B50]/60"
                    }
                  >
                    Chu kỳ: {getBillingCycleLabel(plan.billing_cycle)}
                    {plan.duration_days ? ` (${plan.duration_days} ngày)` : ""}
                  </p>
                </div>

                <ul className="mt-6 space-y-2.5 text-sm">
                  {(plan.features ?? []).map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={
                          isPremium
                            ? "h-4 w-4 text-[#43C8F5] mt-0.5 shrink-0"
                            : "h-4 w-4 text-[#102B50] mt-0.5 shrink-0"
                        }
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {includedCourses.length > 0 && (
                  <div className="mt-5 border-t border-current/10 pt-4">
                    <p
                      className={
                        isPremium
                          ? "text-xs font-bold text-[#D6B15E]"
                          : "text-xs font-bold text-[#102B50]"
                      }
                    >
                      Bao gồm {includedCourses.length} khóa học:
                    </p>
                    <ul className="mt-2 space-y-1 text-xs opacity-80">
                      {includedCourses.slice(0, 4).map((c) => (
                        <li key={c.id}>• {c.title}</li>
                      ))}
                      {includedCourses.length > 4 && (
                        <li>• và {includedCourses.length - 4} khóa học khác...</li>
                      )}
                    </ul>
                  </div>
                )}

                <div className="mt-auto pt-8">
                  {!profile ? (
                    <Link
                      href={`/login?next=/pricing`}
                      className={
                        isPremium
                          ? "flex h-11 w-full items-center justify-center rounded-xl bg-[#43C8F5] text-sm font-bold text-[#07172B]"
                          : "flex h-11 w-full items-center justify-center rounded-xl bg-[#102B50] text-sm font-semibold text-white"
                      }
                    >
                      Đăng nhập để đăng ký
                    </Link>
                  ) : isSubActive ? (
                    <Link
                      href="/my-learning"
                      className="flex h-11 w-full items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/15 text-sm font-bold text-emerald-700"
                    >
                      Đang sử dụng • Vào học ngay
                    </Link>
                  ) : isPending ? (
                    <Link
                      href="/my-orders"
                      className="flex h-11 w-full items-center justify-center rounded-xl bg-[#D6B15E] text-sm font-bold text-[#07172B]"
                    >
                      Xem đơn chờ thanh toán
                    </Link>
                  ) : plan.code === "FREE" ? (
                    <ActivateFreeButton />
                  ) : (
                    <Link
                      href={`/checkout?type=membership&planId=${plan.id}`}
                      className={
                        isPremium
                          ? "flex h-11 w-full items-center justify-center rounded-xl bg-[#43C8F5] text-sm font-bold text-[#07172B] hover:bg-[#5fd3f8]"
                          : "flex h-11 w-full items-center justify-center rounded-xl bg-[#102B50] text-sm font-semibold text-white hover:bg-[#173a6b]"
                      }
                    >
                      Đăng ký gói {plan.code}
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
