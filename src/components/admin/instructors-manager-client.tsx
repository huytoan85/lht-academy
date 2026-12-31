"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, UserPlus } from "lucide-react";
import {
  adminPromoteToInstructorAction,
  adminUpdateInstructorProfileAction,
} from "@/lib/admin/actions";
import { assignInstructorAction } from "@/lib/lms/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface InstructorRowView {
  id: string;
  fullName: string;
  email: string;
  role: string;
  instructorTitle: string;
  instructorBio: string;
  courseTitles: string[];
  totalStudents: number;
}

interface InstructorsManagerClientProps {
  instructors: InstructorRowView[];
  courses: { id: string; title: string }[];
}

export function InstructorsManagerClient({
  instructors,
  courses,
}: InstructorsManagerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [promoteEmail, setPromoteEmail] = useState("");
  const [assignCourseId, setAssignCourseId] = useState(courses[0]?.id ?? "");
  const [assignInstId, setAssignInstId] = useState(instructors[0]?.id ?? "");

  function runAction(fn: () => Promise<{ ok: boolean; message: string }>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      router.refresh();
    });
  }

  function handlePromote(e: React.FormEvent) {
    e.preventDefault();
    runAction(() => adminPromoteToInstructorAction(promoteEmail));
    setPromoteEmail("");
  }

  function handleAssignCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!assignCourseId || !assignInstId) return;
    runAction(() => assignInstructorAction(assignCourseId, assignInstId));
  }

  function handleSaveBio(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    runAction(() =>
      adminUpdateInstructorProfileAction(id, {
        fullName: String(fd.get("fullName") || ""),
        instructorTitle: String(fd.get("instructorTitle") || ""),
        instructorBio: String(fd.get("instructorBio") || ""),
      })
    );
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

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-[#07172B]">
            Cấp quyền Giảng viên (INSTRUCTOR)
          </h2>
          <form onSubmit={handlePromote} className="flex gap-2">
            <input
              type="email"
              required
              value={promoteEmail}
              onChange={(e) => setPromoteEmail(e.target.value)}
              placeholder="Nhập email tài khoản đã đăng ký..."
              className="h-10 flex-1 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            />
            <Button type="submit" size="sm" variant="primary" disabled={isPending}>
              <UserPlus className="h-3.5 w-3.5" />
              Phân quyền
            </Button>
          </form>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-[#07172B]">
            Gán giảng viên cho khóa học
          </h2>
          <form onSubmit={handleAssignCourse} className="flex flex-wrap gap-2">
            <select
              value={assignInstId}
              onChange={(e) => setAssignInstId(e.target.value)}
              className="h-10 flex-1 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-2 text-xs"
            >
              {instructors.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.fullName || i.email}
                </option>
              ))}
            </select>
            <select
              value={assignCourseId}
              onChange={(e) => setAssignCourseId(e.target.value)}
              className="h-10 flex-1 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-2 text-xs"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" variant="secondary" disabled={isPending}>
              Gán khóa
            </Button>
          </form>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {instructors.map((inst) => (
          <Card key={inst.id} className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#07172B]">
                  {inst.fullName || inst.email}
                </h3>
                <p className="text-xs text-[#102B50]/65">{inst.email}</p>
              </div>
              <Badge variant={inst.role === "admin" ? "gold" : "cyan"}>
                {inst.role.toUpperCase()}
              </Badge>
            </div>

            <div className="rounded-xl bg-[#F4F7FB] p-3 text-xs space-y-1">
              <p>
                Khóa học phụ trách: <strong>{inst.courseTitles.length}</strong>{" "}
                • Học viên ghi danh: <strong>{inst.totalStudents}</strong>
              </p>
              {inst.courseTitles.length > 0 && (
                <p className="text-[#102B50]/75">
                  {inst.courseTitles.join(" • ")}
                </p>
              )}
            </div>

            <form
              onSubmit={(e) => handleSaveBio(e, inst.id)}
              className="space-y-3 border-t border-[#102B50]/10 pt-4"
            >
              <input
                name="fullName"
                defaultValue={inst.fullName}
                placeholder="Họ và tên giảng viên"
                className="h-9 w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs font-semibold"
              />
              <input
                name="instructorTitle"
                defaultValue={inst.instructorTitle}
                placeholder="Chức danh (VD: Chuyên gia AI & Tự động hóa)"
                className="h-9 w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
              />
              <textarea
                name="instructorBio"
                rows={2}
                defaultValue={inst.instructorBio}
                placeholder="Tiểu sử giảng viên..."
                className="w-full rounded-lg border border-[#102B50]/20 bg-[#F4F7FB] p-2.5 text-xs"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={isPending}
              >
                Lưu hồ sơ giảng viên
              </Button>
            </form>
          </Card>
        ))}
      </div>
    </div>
  );
}
