import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth/server";
import { getPaymentProvidersStatus } from "@/lib/payments/providers";
import { getActiveVietQRBankConfig } from "@/lib/payments/bank-config";
import { getBillingCycleLabel, type BillingCycle } from "@/lib/payments/types";
import { CheckoutClient } from "@/components/payments/checkout-client";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Thanh toán",
  description: "Thanh toán khóa học hoặc gói thành viên LHT ACADEMY.",
};

interface CheckoutPageProps {
  searchParams: Promise<{
    type?: string;
    courseId?: string;
    planId?: string;
  }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const profile = await requireAuth();
  const params = await searchParams;
  const supabase = await createClient();

  const orderType = params.type === "course" ? "course" : "membership";
  const bankConfig = await getActiveVietQRBankConfig();
  let targetId = "";
  let itemName = "";
  let itemSubtitle = "";
  let subtotalVnd = 0;

  if (orderType === "course" && params.courseId) {
    const { data: course } = await supabase
      .from("courses")
      .select("id, title, short_description, price_vnd, sale_price_vnd, course_type, status")
      .eq("id", params.courseId)
      .maybeSingle();

    if (course && course.status === "published" && course.course_type === "paid") {
      targetId = course.id;
      itemName = course.title;
      itemSubtitle = course.short_description || "Mua lẻ khóa học trọn đời";
      subtotalVnd = course.sale_price_vnd ?? course.price_vnd;
    }
  } else if (orderType === "membership" && params.planId) {
    const { data: plan } = await supabase
      .from("membership_plans")
      .select("*")
      .eq("id", params.planId)
      .maybeSingle();

    if (plan && plan.is_active && plan.code !== "FREE") {
      targetId = plan.id;
      itemName = plan.name;
      itemSubtitle = `Chu kỳ: ${getBillingCycleLabel(plan.billing_cycle as BillingCycle)}`;
      subtotalVnd = plan.price_vnd;
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Link
          href={orderType === "course" ? "/courses" : "/pricing"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
          Thanh toán đơn hàng
        </h1>
      </div>

      {!targetId ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-base font-bold text-[#07172B]">
            Không tìm thấy sản phẩm hoặc gói thành viên hợp lệ để thanh toán.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/pricing"
              className="rounded-xl bg-[#102B50] px-5 py-2.5 text-xs font-bold text-white"
            >
              Xem Bảng giá
            </Link>
            <Link
              href="/courses"
              className="rounded-xl border border-[#102B50]/20 px-5 py-2.5 text-xs font-bold text-[#102B50]"
            >
              Xem Khóa học
            </Link>
          </div>
        </Card>
      ) : (
        <CheckoutClient
          orderType={orderType}
          targetId={targetId}
          itemName={itemName}
          itemSubtitle={itemSubtitle}
          subtotalVnd={subtotalVnd}
          buyerName={profile.full_name}
          buyerEmail={profile.email}
          buyerPhone={profile.phone ?? ""}
          providers={getPaymentProvidersStatus(bankConfig)}
          bankConfig={bankConfig}
        />
      )}
    </div>
  );
}
