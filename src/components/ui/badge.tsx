import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "navy" | "cyan" | "gold" | "neutral" | "success";
}

const badgeStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  navy: "bg-[#102B50] text-white",
  cyan: "bg-[#43C8F5]/15 text-[#0a6d91] border border-[#43C8F5]/30",
  gold: "bg-[#D6B15E]/20 text-[#8a681c] border border-[#D6B15E]/40",
  neutral: "bg-[#F4F7FB] text-[#102B50] border border-[#102B50]/10",
  success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-wide",
        badgeStyles[variant],
        className
      )}
      {...props}
    />
  );
}
