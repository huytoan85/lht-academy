"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getDefaultDashboardPath, type UserRole } from "@/lib/auth/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập email hoặc tên đăng nhập."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const urlError = searchParams.get("error");

  const [serverError, setServerError] = useState<string | null>(
    urlError === "account_disabled"
      ? "Tài khoản của bạn hiện đang bị tạm khóa hoặc chưa được kích hoạt."
      : urlError === "auth_callback_failed"
      ? "Liên kết xác thực không hợp lệ hoặc đã hết hạn."
      : null
  );
  const [showPassword, setShowPassword] = useState(false);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);

    if (!configured) {
      setServerError("Hệ thống chưa cấu hình kết nối Supabase.");
      return;
    }

    try {
      const supabase = createClient();
      const rawIdentifier = values.email.trim();
      const resolvedEmail = rawIdentifier.includes("@")
        ? rawIdentifier
        : `${rawIdentifier.toLowerCase()}@lhtacademy.vn`;

      const { data, error } = await supabase.auth.signInWithPassword({
        email: resolvedEmail,
        password: values.password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          setServerError("Email hoặc mật khẩu không chính xác.");
          return;
        }
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setServerError(
            "Tài khoản chưa xác minh email. Vui lòng kiểm tra hộp thư để xác nhận trước khi đăng nhập."
          );
          return;
        }
        setServerError(error.message);
        return;
      }

      if (!data.user) {
        setServerError("Không thể xác thực phiên đăng nhập.");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, status")
        .eq("id", data.user.id)
        .single();

      if (profile && profile.status !== "active") {
        await supabase.auth.signOut();
        setServerError("Tài khoản của bạn đã bị tạm khóa hoặc ngừng hoạt động.");
        return;
      }

      const role = (profile?.role as UserRole | undefined) ?? "student";
      const safeNext =
        nextPath && nextPath.startsWith("/") ? nextPath : getDefaultDashboardPath(role);

      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi đăng nhập."
      );
    }
  }

  return (
    <Card className="w-full p-7 sm:p-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#43C8F5]">
          LHT ACADEMY
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B]">
          Đăng nhập tài khoản
        </h1>
        <p className="mt-1.5 text-sm text-[#102B50]/70">
          Tiếp tục lộ trình học tập và quản lý tài khoản của bạn.
        </p>
      </div>

      {serverError && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold text-[#07172B] mb-1.5"
          >
            Email hoặc Tên đăng nhập
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
            <input
              id="email"
              type="text"
              autoComplete="username"
              placeholder="huytoan85 hoặc hocvien@example.com"
              {...register("email")}
              className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#07172B]"
            >
              Mật khẩu
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#102B50] hover:text-[#43C8F5]"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              {...register("password")}
              className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-10 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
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

        <Button
          type="submit"
          variant="secondary"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Đang xác thực..." : "Đăng nhập"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-[#102B50]/75">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-bold text-[#102B50] hover:text-[#43C8F5]"
        >
          Đăng ký học ngay
        </Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center px-4 py-12">
      <Suspense fallback={<Card className="w-full p-8 text-center text-sm">Đang tải...</Card>}>
        <LoginFormContent />
      </Suspense>
    </div>
  );
}
