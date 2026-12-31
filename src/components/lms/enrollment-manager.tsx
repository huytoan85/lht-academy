"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, UserPlus, UserX } from "lucide-react";
import {
  adminGrantEnrollmentAction,
  adminRevokeEnrollmentAction,
} from "@/lib/lms/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface EnrollmentRowView {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  source: string;
  status: string;
  enrolledAt: string;
}

interface EnrollmentManagerProps {
  courseId: string;
  enrollments: EnrollmentRowView[];
  isAdmin: boolean;
}

export function EnrollmentManager({
  courseId,
  enrollments,
  isAdmin,
}: EnrollmentManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [studentEmail, setStudentEmail] = useState("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  function handleGrant(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adminGrantEnrollmentAction(courseId, studentEmail);
      setFeedback(res);
      if (res.ok) {
        setStudentEmail("");
        router.refresh();
      }
    });
  }

  function handleRevoke(enrollmentId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminRevokeEnrollmentAction(courseId, enrollmentId);
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <Card className="p-6 space-y-5">
      <div>
        <h2 className="text-lg font-extrabold text-[#07172B]">
          Học viên đã đăng ký ({enrollments.length})
        </h2>
        <p className="text-xs text-[#102B50]/70">
          Danh sách học viên có bản ghi ghi danh vào khóa học này.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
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

      {isAdmin && (
        <form onSubmit={handleGrant} className="flex flex-wrap gap-3">
          <input
            type="email"
            required
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
            placeholder="Nhập email học viên cần cấp quyền..."
            className="h-10 flex-1 min-w-[240px] rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
          <Button type="submit" variant="primary" disabled={isPending}>
            <UserPlus className="h-4 w-4" />
            Cấp quyền học
          </Button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
            <tr>
              <th className="px-4 py-3">Học viên</th>
              <th className="px-4 py-3">Nguồn cấp</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ngày ghi danh</th>
              {isAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#102B50]/10">
            {enrollments.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 5 : 4} className="px-4 py-6 text-center text-[#102B50]/60">
                  Chưa có học viên nào đăng ký khóa học này.
                </td>
              </tr>
            ) : (
              enrollments.map((enr) => (
                <tr key={enr.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#07172B]">
                      {enr.fullName || "(Chưa đặt tên)"}
                    </p>
                    <p className="text-[#102B50]/65">{enr.email}</p>
                  </td>
                  <td className="px-4 py-3">{enr.source}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={enr.status === "active" ? "success" : "neutral"}
                    >
                      {enr.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {new Date(enr.enrolledAt).toLocaleDateString("vi-VN")}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      {enr.status === "active" && (
                        <button
                          type="button"
                          onClick={() => handleRevoke(enr.id)}
                          disabled={isPending}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Thu hồi
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
