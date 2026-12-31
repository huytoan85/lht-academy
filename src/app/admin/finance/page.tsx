import type { Metadata } from "next";
import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import { parseDateRangeParams } from "@/lib/admin/date-range";
import {
  getOrderStatusLabel,
  getPaymentMethodLabel,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/payments/types";
import { formatVND } from "@/lib/utils";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { FinanceCharts } from "@/components/admin/finance-charts";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Doanh thu & Giao dịch",
};

interface AdminFinanceProps {
  searchParams: Promise<{
    range?: string;
    from?: string;
    to?: string;
    q?: string;
    status?: string;
  }>;
}

export default async function AdminFinancePage({
  searchParams,
}: AdminFinanceProps) {
  await requireRole(["admin"]);
  const params = await searchParams;
  const dateRange = parseDateRangeParams(params);
  const q = (params.q ?? "").trim().toLowerCase();
  const statusFilter = params.status ?? "all";
  const supabase = await createClient();

  const [{ data: ordersData }, { data: coursesData }, { data: categoriesData }] =
    await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, order_code, buyer_name, buyer_email, order_type, total_vnd, payment_method, status, created_at, paid_at, order_items(item_name, item_type, course_id, unit_price_vnd)"
        )
        .gte("created_at", dateRange.startIso)
        .lte("created_at", dateRange.endIso)
        .order("created_at", { ascending: false }),
      supabase.from("courses").select("id, category_id"),
      supabase.from("course_categories").select("id, name"),
    ]);

  const orders = ordersData ?? [];
  const paidOrders = orders.filter((o) => o.status === "paid");
  const refundedOrders = orders.filter((o) => o.status === "refunded");
  const pendingOrders = orders.filter((o) => o.status === "pending");
  const failedOrders = orders.filter((o) => o.status === "failed");

  // Gross = paid + refunded; Refunds = refunded; Net Realized = paid only
  const grossRevenue =
    paidOrders.reduce((s, o) => s + o.total_vnd, 0) +
    refundedOrders.reduce((s, o) => s + o.total_vnd, 0);
  const refundTotal = refundedOrders.reduce((s, o) => s + o.total_vnd, 0);
  const netRevenue = paidOrders.reduce((s, o) => s + o.total_vnd, 0);

  const courseRevenue = paidOrders
    .filter((o) => o.order_type === "course")
    .reduce((s, o) => s + o.total_vnd, 0);
  const membershipRevenue = paidOrders
    .filter((o) => o.order_type === "membership")
    .reduce((s, o) => s + o.total_vnd, 0);

  // Payment method breakdown (paid only)
  const methodTotals = new Map<string, number>();
  for (const o of paidOrders) {
    methodTotals.set(
      o.payment_method,
      (methodTotals.get(o.payment_method) ?? 0) + o.total_vnd
    );
  }

  // Monthly revenue (paid only)
  const monthMap = new Map<string, number>();
  for (const o of paidOrders) {
    const m = (o.paid_at || o.created_at).slice(0, 7);
    monthMap.set(m, (monthMap.get(m) ?? 0) + o.total_vnd);
  }
  const monthlyRevenue = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, revenue]) => ({ month, revenue }));

  // Category revenue (paid course orders)
  const courseCatMap = new Map(
    (coursesData ?? []).map((c) => [c.id, c.category_id])
  );
  const catNameMap = new Map(
    (categoriesData ?? []).map((c) => [c.id, c.name])
  );
  const catTotals = new Map<string, number>();
  for (const o of paidOrders) {
    const items = (o.order_items ?? []) as {
      item_type: string;
      course_id: string | null;
    }[];
    for (const it of items) {
      if (it.item_type === "course" && it.course_id) {
        const cid = courseCatMap.get(it.course_id);
        const cname = (cid && catNameMap.get(cid)) || "Khác";
        catTotals.set(cname, (catTotals.get(cname) ?? 0) + o.total_vnd);
      }
    }
  }
  const categoryRevenue = Array.from(catTotals.entries()).map(
    ([category, revenue]) => ({ category, revenue })
  );

  // Filtered table rows
  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (
      q &&
      !o.order_code.toLowerCase().includes(q) &&
      !o.buyer_email.toLowerCase().includes(q) &&
      !o.buyer_name.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <Badge variant="gold">DOANH THU &amp; GIAO DỊCH</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Báo cáo tài chính ({dateRange.label})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter
            range={dateRange.range}
            fromInput={dateRange.fromInput}
            toInput={dateRange.toInput}
          />
          <a
            href={`/api/admin/export?type=revenue&range=${dateRange.range}&from=${dateRange.fromInput}&to=${dateRange.toInput}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#102B50] px-3 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Doanh thu CSV
          </a>
          <a
            href={`/api/admin/export?type=orders&range=${dateRange.range}&from=${dateRange.fromInput}&to=${dateRange.toInput}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#102B50]/20 bg-white px-3 text-xs font-bold text-[#102B50]"
          >
            <Download className="h-3.5 w-3.5" />
            Đơn hàng CSV
          </a>
        </div>
      </div>

      {/* Financial KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Doanh thu gộp
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#07172B]">
            {formatVND(grossRevenue)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Hoàn tiền (Refunds)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-red-600">
            -{formatVND(refundTotal)}
          </p>
        </Card>
        <Card className="p-5 border-2 border-[#43C8F5]/40">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Doanh thu thực nhận (Paid)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#102B50]">
            {formatVND(netRevenue)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-bold uppercase text-[#102B50]/60">
            Khóa học / Gói thành viên
          </p>
          <p className="mt-1.5 text-sm font-extrabold text-[#07172B]">
            {formatVND(courseRevenue)} / {formatVND(membershipRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-[#102B50]/65">
            Thành công: {paidOrders.length} • Chờ: {pendingOrders.length} • Lỗi:{" "}
            {failedOrders.length}
          </p>
        </Card>
      </div>

      {/* Payment method breakdown */}
      <Card className="p-5">
        <h3 className="text-xs font-bold uppercase text-[#102B50]/70 mb-3">
          Doanh thu theo phương thức thanh toán
        </h3>
        <div className="flex flex-wrap gap-4 text-sm">
          {Array.from(methodTotals.entries()).length === 0 ? (
            <span className="text-xs text-[#102B50]/60">Chưa có giao dịch.</span>
          ) : (
            Array.from(methodTotals.entries()).map(([m, total]) => (
              <div
                key={m}
                className="rounded-xl bg-[#F4F7FB] px-4 py-2.5 text-xs"
              >
                <span className="text-[#102B50]/70">
                  {getPaymentMethodLabel(m as PaymentMethod)}:
                </span>{" "}
                <strong className="text-[#07172B]">{formatVND(total)}</strong>
              </div>
            ))
          )}
        </div>
      </Card>

      <FinanceCharts
        monthlyRevenue={monthlyRevenue}
        categoryRevenue={categoryRevenue}
      />

      {/* Transaction History */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#07172B]">
            Lịch sử giao dịch ({filteredOrders.length})
          </h2>
          <form className="flex flex-wrap gap-2">
            <input
              type="search"
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Mã đơn / Email..."
              className="h-9 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-xs"
            />
            <select
              name="status"
              defaultValue={statusFilter}
              className="h-9 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-2 text-xs"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="paid">paid</option>
              <option value="pending">pending</option>
              <option value="failed">failed</option>
              <option value="cancelled">cancelled</option>
              <option value="refunded">refunded</option>
            </select>
            <button
              type="submit"
              className="h-9 rounded-xl bg-[#102B50] px-3 text-xs font-bold text-white cursor-pointer"
            >
              Lọc
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Giá trị</th>
                <th className="px-4 py-3">Phương thức</th>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#102B50]/10">
              {filteredOrders.map((o) => {
                const items = (o.order_items ?? []) as { item_name: string }[];
                return (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-bold">
                      {o.order_code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{o.buyer_name}</p>
                      <p className="text-[#102B50]/65">{o.buyer_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {items.map((i) => i.item_name).join(", ")}
                    </td>
                    <td className="px-4 py-3 font-bold">
                      {formatVND(o.total_vnd)}
                    </td>
                    <td className="px-4 py-3">
                      {getPaymentMethodLabel(o.payment_method as PaymentMethod)}
                    </td>
                    <td className="px-4 py-3">
                      {new Date(o.created_at).toLocaleString("vi-VN")}
                    </td>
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
                        {getOrderStatusLabel(o.status as OrderStatus)}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
