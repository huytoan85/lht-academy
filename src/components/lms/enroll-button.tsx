"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowRight, PlayCircle } from "lucide-react";
import { enrollFreeCourseAction } from "@/lib/lms/actions";
import { Button } from "@/components/ui/button";

interface EnrollButtonProps {
  courseId: string;
  courseType: "free" | "paid";
  isAuthenticated: boolean;
  isEnrolled: boolean;
  canManage: boolean;
  firstLessonId: string | null;
}

export function EnrollButton({
  courseId,
  courseType,
  isAuthenticated,
  isEnrolled,
  canManage,
  firstLessonId,
}: EnrollButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (isEnrolled || canManage) {
    const learnHref = firstLessonId
      ? `/learn/${courseId}/${firstLessonId}`
      : "/my-learning";

    return (
      <Link
        href={learnHref}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#43C8F5] text-sm font-bold text-[#07172B] hover:bg-[#5fd3f8]"
      >
        <PlayCircle className="h-4 w-4" />
        Vào học ngay
      </Link>
    );
  }

  if (!isAuthenticated) {
    return (
      <Link
        href={`/login?next=/courses`}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#43C8F5] text-sm font-bold text-[#07172B] hover:bg-[#5fd3f8]"
      >
        Đăng nhập để đăng ký học
        <ArrowRight className="h-4 w-4" />
      </Link>
    );
  }

  if (courseType === "free") {
    async function handleFreeEnroll() {
      setLoading(true);
      setErrorMsg(null);
      const res = await enrollFreeCourseAction(courseId);
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      if (firstLessonId) {
        router.push(`/learn/${courseId}/${firstLessonId}`);
      } else {
        router.push("/my-learning");
      }
      router.refresh();
    }

    return (
      <div className="space-y-3">
        <Button
          type="button"
          onClick={handleFreeEnroll}
          disabled={loading}
          className="w-full h-12"
        >
          {loading ? "Đang đăng ký..." : "Đăng ký học miễn phí"}
        </Button>
        {errorMsg && (
          <p className="flex items-start gap-1.5 text-xs text-red-600">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Link
        href={`/checkout?type=course&courseId=${courseId}`}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#D6B15E] text-sm font-bold text-[#07172B] hover:bg-[#e1bf72]"
      >
        Mua khóa học này
        <ArrowRight className="h-4 w-4" />
      </Link>
      <Link
        href="/pricing"
        className="flex h-10 w-full items-center justify-center rounded-xl border border-[#102B50]/20 text-xs font-semibold text-[#102B50] hover:bg-[#F4F7FB]"
      >
        Hoặc xem gói thành viên BASIC / PREMIUM
      </Link>
    </div>
  );
}
