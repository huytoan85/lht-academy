"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, Bell, CheckCircle2, Trash2 } from "lucide-react";
import {
  adminCreateNotificationAction,
  adminDeleteNotificationAction,
} from "@/lib/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface NotificationRowView {
  id: string;
  title: string;
  body: string;
  target_scope: string;
  target_tier: string | null;
  status: string;
  scheduled_at: string | null;
  sent_at: string | null;
  created_at: string;
}

interface NotificationsManagerClientProps {
  notifications: NotificationRowView[];
  courses: { id: string; title: string }[];
}

export function NotificationsManagerClient({
  notifications,
  courses,
}: NotificationsManagerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetScope, setTargetScope] = useState<
    "all" | "membership_tier" | "course"
  >("all");
  const [targetTier, setTargetTier] = useState<"FREE" | "BASIC" | "PREMIUM">(
    "BASIC"
  );
  const [targetCourseId, setTargetCourseId] = useState(courses[0]?.id ?? "");
  const [linkUrl, setLinkUrl] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adminCreateNotificationAction({
        title,
        body,
        targetScope,
        targetTier: targetScope === "membership_tier" ? targetTier : null,
        targetCourseId: targetScope === "course" ? targetCourseId : null,
        linkUrl,
        scheduledAt: scheduledAt || null,
      });
      setFeedback(res);
      if (res.ok) {
        setTitle("");
        setBody("");
        setLinkUrl("");
        setScheduledAt("");
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await adminDeleteNotificationAction(id);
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

      <Card className="p-6">
        <h2 className="text-base font-extrabold text-[#07172B]">
          Tạo thông báo mới
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">Tiêu đề *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Ra mắt chuyên đề AI Agent mới..."
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">Nội dung *</label>
            <textarea
              rows={3}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Đối tượng nhận
            </label>
            <select
              value={targetScope}
              onChange={(e) =>
                setTargetScope(
                  e.target.value as "all" | "membership_tier" | "course"
                )
              }
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            >
              <option value="all">Toàn bộ học viên</option>
              <option value="membership_tier">Theo gói thành viên</option>
              <option value="course">Theo khóa học</option>
            </select>
          </div>

          {targetScope === "membership_tier" && (
            <div>
              <label className="block text-xs font-semibold mb-1">
                Chọn gói
              </label>
              <select
                value={targetTier}
                onChange={(e) =>
                  setTargetTier(e.target.value as "FREE" | "BASIC" | "PREMIUM")
                }
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
              >
                <option value="FREE">FREE</option>
                <option value="BASIC">BASIC</option>
                <option value="PREMIUM">PREMIUM</option>
              </select>
            </div>
          )}

          {targetScope === "course" && (
            <div>
              <label className="block text-xs font-semibold mb-1">
                Chọn khóa học
              </label>
              <select
                value={targetCourseId}
                onChange={(e) => setTargetCourseId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">
              Liên kết đính kèm (tùy chọn)
            </label>
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="/courses hoặc https://..."
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Lên lịch gửi (để trống = gửi ngay)
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" variant="primary" disabled={isPending}>
              <Bell className="h-4 w-4" />
              {scheduledAt ? "Lên lịch thông báo" : "Gửi thông báo ngay"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="text-base font-extrabold text-[#07172B]">
          Lịch sử thông báo ({notifications.length})
        </h2>
        <div className="divide-y divide-[#102B50]/10">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-4 py-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#07172B]">{n.title}</span>
                  <Badge variant={n.status === "sent" ? "success" : "gold"}>
                    {n.status}
                  </Badge>
                  <Badge variant="neutral">
                    {n.target_scope}
                    {n.target_tier ? ` (${n.target_tier})` : ""}
                  </Badge>
                </div>
                <p className="text-[#102B50]/75">{n.body}</p>
                <p className="text-[11px] text-[#102B50]/55">
                  {n.sent_at
                    ? `Đã gửi: ${new Date(n.sent_at).toLocaleString("vi-VN")}`
                    : n.scheduled_at
                    ? `Hẹn gửi: ${new Date(n.scheduled_at).toLocaleString("vi-VN")}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(n.id)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
