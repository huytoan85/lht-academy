"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  adminUpdateUserRoleAction,
  adminUpdateUserStatusAction,
} from "@/lib/auth/actions";
import type { UserProfile, UserRole, UserStatus } from "@/lib/auth/types";
import { Badge } from "@/components/ui/badge";

interface UserManagementTableProps {
  users: UserProfile[];
  currentAdminId: string;
}

export function UserManagementTable({
  users,
  currentAdminId,
}: UserManagementTableProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  function handleRoleChange(userId: string, newRole: UserRole) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminUpdateUserRoleAction(userId, newRole);
      setFeedback(res);
    });
  }

  function handleStatusChange(userId: string, newStatus: UserStatus) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminUpdateUserStatusAction(userId, newStatus);
      setFeedback(res);
    });
  }

  return (
    <div className="space-y-4">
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

      <div className="overflow-x-auto rounded-2xl border border-[#102B50]/10 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] text-xs font-bold uppercase tracking-wider text-[#102B50]/70">
            <tr>
              <th className="px-5 py-3.5">Người dùng</th>
              <th className="px-5 py-3.5">Số điện thoại</th>
              <th className="px-5 py-3.5">Ngày tạo</th>
              <th className="px-5 py-3.5">Phân quyền (Role)</th>
              <th className="px-5 py-3.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#102B50]/10">
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
              return (
                <tr key={u.id} className="hover:bg-[#F4F7FB]/50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#07172B]">
                        {u.full_name || "(Chưa đặt tên)"}
                      </span>
                      {isSelf && <Badge variant="gold">Bạn</Badge>}
                    </div>
                    <p className="text-xs text-[#102B50]/65">{u.email}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#102B50]/80">
                    {u.phone || "—"}
                  </td>
                  <td className="px-5 py-4 text-xs text-[#102B50]/75">
                    {new Date(u.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`Phân quyền cho ${u.email}`}
                      defaultValue={u.role}
                      disabled={isPending || isSelf}
                      onChange={(e) =>
                        handleRoleChange(u.id, e.target.value as UserRole)
                      }
                      className="h-9 rounded-lg border border-[#102B50]/20 bg-white px-2.5 text-xs font-semibold text-[#07172B] disabled:opacity-50"
                    >
                      <option value="student">student (Học viên)</option>
                      <option value="instructor">instructor (Giảng viên)</option>
                      <option value="admin">admin (Quản trị viên)</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`Trạng thái của ${u.email}`}
                      defaultValue={u.status}
                      disabled={isPending || isSelf}
                      onChange={(e) =>
                        handleStatusChange(u.id, e.target.value as UserStatus)
                      }
                      className="h-9 rounded-lg border border-[#102B50]/20 bg-white px-2.5 text-xs font-semibold text-[#07172B] disabled:opacity-50"
                    >
                      <option value="active">active (Hoạt động)</option>
                      <option value="inactive">inactive (Chưa kích hoạt)</option>
                      <option value="suspended">suspended (Tạm khóa)</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
