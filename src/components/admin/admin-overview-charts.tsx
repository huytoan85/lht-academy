"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";

interface AdminOverviewChartsProps {
  revenueSeries: { date: string; revenue: number }[];
  studentGrowthSeries: { date: string; students: number }[];
  planDistribution: { name: string; value: number }[];
  orderStatusDistribution: { name: string; count: number }[];
}

const COLORS = ["#102B50", "#43C8F5", "#D6B15E", "#64748b", "#ef4444"];

export function AdminOverviewCharts({
  revenueSeries,
  studentGrowthSeries,
  planDistribution,
  orderStatusDistribution,
}: AdminOverviewChartsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Doanh thu thực nhận theo ngày (VNĐ)
        </h3>
        <div className="mt-4 h-64 w-full">
          {revenueSeries.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có giao dịch đã thanh toán trong khoảng thời gian này.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#102B50"
                  fill="#43C8F5"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Tăng trưởng học viên mới theo ngày
        </h3>
        <div className="mt-4 h-64 w-full">
          {studentGrowthSeries.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có học viên mới trong khoảng thời gian này.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentGrowthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="students" fill="#102B50" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Phân bổ thành viên theo gói
        </h3>
        <div className="mt-4 h-64 w-full">
          {planDistribution.every((p) => p.value === 0) ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có thành viên đăng ký gói.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={planDistribution}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={85}
                  label
                >
                  {planDistribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Số lượng đơn hàng theo trạng thái
        </h3>
        <div className="mt-4 h-64 w-full">
          {orderStatusDistribution.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có đơn hàng trong khoảng thời gian này.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderStatusDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#D6B15E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
