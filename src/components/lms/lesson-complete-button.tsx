"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { confirmLessonCompleteAction } from "@/lib/lms/actions";
import { Button } from "@/components/ui/button";

interface LessonCompleteButtonProps {
  courseId: string;
  lessonId: string;
  isCompleted: boolean;
}

export function LessonCompleteButton({
  courseId,
  lessonId,
  isCompleted: initialCompleted,
}: LessonCompleteButtonProps) {
  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await confirmLessonCompleteAction(courseId, lessonId);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      setIsCompleted(true);
    });
  }

  if (isCompleted) {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
        <CheckCircle2 className="h-4 w-4" />
        Đã hoàn thành bài học này
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="primary"
        onClick={handleConfirm}
        disabled={isPending}
      >
        <CheckCircle2 className="h-4 w-4" />
        {isPending ? "Đang ghi nhận..." : "Xác nhận hoàn thành bài học"}
      </Button>
      {errorMsg && (
        <p className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  );
}
