import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Sparkles } from "lucide-react";
import type { CourseItem } from "@/lib/data/catalog";
import { formatDuration, formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface CourseCardProps {
  course: CourseItem;
}

export function CourseCard({ course }: CourseCardProps) {
  const tierLabel =
    course.requiredTier === "free"
      ? "MIỄN PHÍ"
      : course.requiredTier === "basic"
      ? "GÓI BASIC"
      : "GÓI PREMIUM";

  const tierVariant =
    course.requiredTier === "free"
      ? "success"
      : course.requiredTier === "basic"
      ? "cyan"
      : "gold";

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-[#43C8F5]/40">
      {/* Thumbnail Banner */}
      <div className="relative h-44 bg-gradient-to-br from-[#07172B] via-[#102B50] to-[#1a3e72] p-5 text-white">
        <div className="bg-academy-grid absolute inset-0 opacity-60" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#43C8F5] backdrop-blur-sm">
              {course.academyName}
            </span>
            <Badge variant={tierVariant}>{tierLabel}</Badge>
          </div>
          <div>
            <p className="text-xs font-medium text-white/75 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#D6B15E]" />
              Trình độ: {course.level}
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Link href={`/khoa-hoc/${course.slug}`}>
          <h3 className="text-lg font-bold leading-snug text-[#07172B] transition-colors group-hover:text-[#102B50] line-clamp-2">
            {course.title}
          </h3>
        </Link>
        <p className="mt-2 text-sm leading-relaxed text-[#102B50]/75 line-clamp-2">
          {course.subtitle}
        </p>

        <div className="mt-4 flex items-center gap-4 text-xs font-medium text-[#102B50]/70">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#43C8F5]" />
            {course.lessonCount} bài học
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#D6B15E]" />
            {formatDuration(course.durationMinutes)}
          </span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between border-t border-[#102B50]/10 pt-4">
            <div>
              {course.isFree ? (
                <span className="text-base font-extrabold text-emerald-700">
                  Miễn phí
                </span>
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-extrabold text-[#102B50]">
                    {formatVND(course.priceVnd)}
                  </span>
                  {course.originalPriceVnd && (
                    <span className="text-xs text-[#102B50]/45 line-through">
                      {formatVND(course.originalPriceVnd)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <Link
              href={`/khoa-hoc/${course.slug}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B50] transition-colors hover:text-[#43C8F5]"
            >
              Chi tiết
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
