"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Search,
  UserPlus,
  UserX,
} from "lucide-react";
import { adminUpdateUserStatusAction } from "@/lib/auth/actions";
import {
  adminGrantEnrollmentAction,
  adminRevokeEnrollmentAction,
} from "@/lib/lms/actions";
import type { UserStatus } from "@/lib/auth/types";
import { formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface StudentRowView {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  createdAt: string;
  planCode: string;
  enrollments: {
    enrollmentId: string;
    courseId: string;
    courseTitle: string;
    status: string;
    completedLessons: number;
    totalLessons: number;
  }[];
  orders: {
    orderCode: string;
    totalVnd: number;
    status: string;
    createdAt: string;
  }[];
}

interface StudentsManagerClientProps {
  students: StudentRowView[];
  courses: { id: string; title: string }[];
}

const PAGE_SIZE = 15;

export function StudentsManagerClient({
  students,
  courses,
}: StudentsManagerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "name">("newest");
  const [page, setPage] = useState(1);

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [grantCourseId, setGrantCourseId] = useState(courses[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = students.filter((s) => {
      if (
        q &&
        !s.fullName.toLowerCase().includes(q) &&
        !s.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (planFilter !== "all" && s.planCode !== planFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.fullName.localeCompare(b.fullName, "vi");
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [students, query, statusFilter, planFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) ?? null;

  function runAction(fn: () => Promise<{ ok: boolean; message: string }>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm học viên theo tên hoặc email..."
              className="h-10 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-9 pr-3 text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-xs"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="active">active</option>
            <option value="inactive">inactive</option>
            <option value="suspended">suspended</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 text-xs"
          >
            <option value="all">Mọi gói thành viên</option>
            <option value="FREE">FREE</option>
            <option value="BASIC">BASIC</option>
            <option value="PREMIUM">PREMIUM</option>
            <option value="NONE">Chưa có gói</option>
          </select>

          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "name")}
              className="h-10 flex-1 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-2 text-xs"
            >
              <option value="newest">Mới nhất</option>
              <option value="name">Theo tên A-Z</option>
            </select>
            <a
              href="/api/admin/export?type=students"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#102B50] px-3 text-xs font-bold text-white hover:bg-[#173a6b]"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </a>
          </div>
        </div>
      </Card>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#102B50]/10 bg-white">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
            <tr>
              <th className="px-4 py-3.5">Học viên</th>
              <th className="px-4 py-3.5">Gói</th>
              <th className="px-4 py-3.5">Khóa học</th>
              <th className="px-4 py-3.5">Trạng thái</th>
              <th className="px-4 py-3.5">Ngày tham gia</th>
              <th className="px-4 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#102B50]/10">
            {paged.map((s) => (
              <tr key={s.id} className="hover:bg-[#F4F7FB]/50">
                <td className="px-4 py-3.5">
                  <p className="font-bold text-[#07172B]">
                    {s.fullName || "(Chưa đặt tên)"}
                  </p>
                  <p className="text-[#102B50]/65">{s.email}</p>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={s.planCode === "PREMIUM" ? "gold" : "cyan"}>
                    {s.planCode}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 font-semibold">
                  {s.enrollments.filter((e) => e.status === "active").length} khóa
                </td>
                <td className="px-4 py-3.5">
                  <select
                    value={s.status}
                    disabled={isPending}
                    onChange={(e) =>
                      runAction(() =>
                        adminUpdateUserStatusAction(
                          s.id,
                          e.target.value as UserStatus
                        )
                      )
                    }
                    className="h-8 rounded-lg border border-[#102B50]/20 bg-white px-2 text-xs font-semibold"
                  >
                    <option value="active">active</option>
                    <option value="inactive">inactive</option>
                    <option value="suspended">suspended</option>
                  </select>
                </td>
                <td className="px-4 py-3.5">
                  {new Date(s.createdAt).toLocaleDateString("vi-VN")}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStudentId(
                        selectedStudentId === s.id ? null : s.id
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#102B50]/20 px-2.5 py-1 font-semibold text-[#102B50] hover:bg-[#F4F7FB] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Chi tiết
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`h-8 w-8 rounded-lg text-xs font-bold cursor-pointer ${
                p === page
                  ? "bg-[#102B50] text-white"
                  : "border border-[#102B50]/15 bg-white"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Selected Student Detail Drawer/Card */}
      {selectedStudent && (
        <Card className="p-6 space-y-5 border-2 border-[#43C8F5]/40">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#102B50]/10 pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-[#07172B]">
                Hồ sơ học viên: {selectedStudent.fullName || selectedStudent.email}
              </h3>
              <p className="text-xs text-[#102B50]/70">
                {selectedStudent.email} • SĐT:{" "}
                {selectedStudent.phone || "Chưa cập nhật"}
              </p>
            </div>
            <Badge variant="navy">Gói: {selectedStudent.planCode}</Badge>
          </div>

          {/* Grant course access */}
          {courses.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={grantCourseId}
                onChange={(e) => setGrantCourseId(e.target.value)}
                className="h-9 flex-1 min-w-[220px] rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isPending}
                onClick={() =>
                  runAction(() =>
                    adminGrantEnrollmentAction(
                      grantCourseId,
                      selectedStudent.email
                    )
                  )
                }
              >
                <UserPlus className="h-3.5 w-3.5" />
                Cấp quyền khóa học
              </Button>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h4 className="text-xs font-bold uppercase text-[#102B50]/70 mb-2">
                Khóa học &amp; Tiến độ
              </h4>
              {selectedStudent.enrollments.length === 0 ? (
                <p className="text-xs text-[#102B50]/60">
                  Chưa đăng ký khóa học nào.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {selectedStudent.enrollments.map((enr) => (
                    <li
                      key={enr.enrollmentId}
                      className="flex items-center justify-between rounded-xl bg-[#F4F7FB] p-3"
                    >
                      <div>
                        <p className="font-bold">{enr.courseTitle}</p>
                        <p className="text-[#102B50]/70">
                          Tiến độ: {enr.completedLessons}/{enr.totalLessons} bài •{" "}
                          {enr.status}
                        </p>
                      </div>
                      {enr.status === "active" && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(() =>
                              adminRevokeEnrollmentAction(
                                enr.courseId,
                                enr.enrollmentId
                              )
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <UserX className="h-3 w-3" />
                          Thu hồi
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-[#102B50]/70 mb-2">
                Lịch sử đơn hàng
              </h4>
              {selectedStudent.orders.length === 0 ? (
                <p className="text-xs text-[#102B50]/60">Chưa có đơn hàng nào.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {selectedStudent.orders.map((o) => (
                    <li
                      key={o.orderCode}
                      className="flex items-center justify-between rounded-xl bg-[#F4F7FB] p-3"
                    >
                      <div>
                        <p className="font-mono font-bold">{o.orderCode}</p>
                        <p className="text-[#102B50]/65">
                          {new Date(o.createdAt).toLocaleDateString("vi-VN")} •{" "}
                          {o.status}
                        </p>
                      </div>
                      <span className="font-bold">{formatVND(o.totalVnd)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
