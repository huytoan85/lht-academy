"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";

interface FinanceChartsProps {
  monthlyRevenue: { month: string; revenue: number }[];
  categoryRevenue: { category: string; revenue: number }[];
}

export function FinanceCharts({
  monthlyRevenue,
  categoryRevenue,
}: FinanceChartsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Doanh thu thực nhận theo tháng (VNĐ)
        </h3>
        <div className="mt-4 h-64 w-full">
          {monthlyRevenue.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có dữ liệu doanh thu đã thanh toán.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#102B50" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Doanh thu theo danh mục khóa học (VNĐ)
        </h3>
        <div className="mt-4 h-64 w-full">
          {categoryRevenue.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có giao dịch mua khóa học theo danh mục.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#43C8F5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
