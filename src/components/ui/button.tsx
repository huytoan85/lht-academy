import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "gold";
  size?: "sm" | "md" | "lg";
}

export const buttonVariants = {
  primary:
    "bg-[#43C8F5] text-[#07172B] hover:bg-[#5cd2fa] shadow-sm font-semibold",
  secondary:
    "bg-[#102B50] text-white hover:bg-[#173a6b] shadow-sm font-semibold",
  outline:
    "border border-[#102B50]/20 bg-white text-[#102B50] hover:bg-[#F4F7FB] font-medium",
  ghost: "text-[#102B50] hover:bg-[#102B50]/5 font-medium",
  gold: "bg-[#D6B15E] text-[#07172B] hover:bg-[#e1bf72] shadow-sm font-semibold",
};

export const buttonSizes = {
  sm: "h-9 px-3.5 text-sm rounded-lg",
  md: "h-11 px-5 text-sm rounded-xl",
  lg: "h-12 px-6 text-base rounded-xl",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#43C8F5] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          buttonVariants[variant],
          buttonSizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
