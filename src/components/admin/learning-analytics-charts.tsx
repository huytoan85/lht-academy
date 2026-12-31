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

interface LearningAnalyticsChartsProps {
  completionByCourse: { course: string; completionRate: number }[];
  activityByDay: { date: string; actions: number }[];
}

export function LearningAnalyticsCharts({
  completionByCourse,
  activityByDay,
}: LearningAnalyticsChartsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Tỷ lệ hoàn thành theo khóa học (%)
        </h3>
        <div className="mt-4 h-64 w-full">
          {completionByCourse.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có dữ liệu hoàn thành khóa học.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={completionByCourse}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="course" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="completionRate"
                  fill="#43C8F5"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-extrabold text-[#07172B]">
          Hoạt động học tập theo ngày (lượt cập nhật tiến độ)
        </h3>
        <div className="mt-4 h-64 w-full">
          {activityByDay.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#102B50]/60">
              Chưa có hoạt động học tập được ghi nhận.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="actions" fill="#102B50" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
