"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { resetPasswordAction } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Mật khẩu cần tối thiểu 8 ký tự.")
      .regex(/[A-Z]/, "Mật khẩu cần ít nhất 1 chữ cái viết hoa.")
      .regex(/[a-z]/, "Mật khẩu cần ít nhất 1 chữ cái viết thường.")
      .regex(/[0-9]/, "Mật khẩu cần ít nhất 1 chữ số."),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  });

type ResetValues = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
  });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { user?: { id: string } | null }) => {
        if (active) setHasSession(Boolean(data?.user));
      })
      .catch(() => {
        if (active) setHasSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(values: ResetValues) {
    setServerError(null);
    setSuccessMessage(null);

    try {
      const result = await resetPasswordAction({ password: values.password });

      if (!result.ok) {
        setServerError(result.error);
        return;
      }

      setSuccessMessage(
        "Đặt lại mật khẩu thành công! Đang chuyển hướng về trang đăng nhập..."
      );
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Không thể cập nhật mật khẩu."
      );
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-7 sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#43C8F5]">
            LHT ACADEMY
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B]">
            Đặt lại mật khẩu mới
          </h1>
          <p className="mt-1.5 text-sm text-[#102B50]/70">
            Nhập mật khẩu mới đủ mạnh để bảo vệ tài khoản của bạn.
          </p>
        </div>

        {hasSession === false && (
          <div className="mt-5 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <p className="font-semibold">
              Chưa phát hiện phiên khôi phục mật khẩu hợp lệ.
            </p>
            <p>
              Vui lòng mở trang này từ liên kết trong email khôi phục mật khẩu,
              hoặc yêu cầu gửi lại liên kết mới.
            </p>
            <Link
              href="/forgot-password"
              className="inline-block font-bold text-[#102B50] underline"
            >
              Yêu cầu liên kết mới
            </Link>
          </div>
        )}

        {serverError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {successMessage && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {hasSession !== false && (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-[#07172B] mb-1.5"
              >
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Tối thiểu 8 ký tự (Hoa, thường, số)"
                  {...register("password")}
                  className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-10 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#102B50]/50 hover:text-[#102B50] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-semibold text-[#07172B] mb-1.5"
              >
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu mới"
                  {...register("confirmPassword")}
                  className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isSubmitting || hasSession === null}
            >
              {isSubmitting ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
