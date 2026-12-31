"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const forgotSchema = z.object({
  email: z.string().trim().email("Vui lòng nhập email hợp lệ."),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  async function onSubmit(values: ForgotValues) {
    setServerError(null);
    setSuccessMessage(null);

    if (!configured) {
      setServerError("Hệ thống chưa cấu hình kết nối Supabase.");
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        values.email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (error) {
        setServerError(error.message);
        return;
      }

      setSuccessMessage(
        "Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục mật khẩu đã được gửi tới hộp thư của bạn. Vui lòng kiểm tra cả thư mục Spam."
      );
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Không thể gửi yêu cầu khôi phục."
      );
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-7 sm:p-8">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại đăng nhập
        </Link>

        <div className="mt-4">
          <h1 className="text-2xl font-extrabold text-[#07172B]">
            Quên mật khẩu
          </h1>
          <p className="mt-1.5 text-sm text-[#102B50]/70">
            Nhập email bạn đã đăng ký để nhận liên kết đặt lại mật khẩu mới.
          </p>
        </div>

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

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Email đã đăng ký
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="hocvien@example.com"
                {...register("email")}
                className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>

          <Button
            type="submit"
            variant="secondary"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang gửi yêu cầu..." : "Gửi liên kết khôi phục"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
