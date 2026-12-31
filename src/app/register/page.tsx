"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự)."),
    email: z.string().trim().email("Định dạng email không hợp lệ."),
    phone: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || /^[0-9+\s()-]{8,15}$/.test(val),
        "Số điện thoại không hợp lệ."
      ),
    password: z
      .string()
      .min(8, "Mật khẩu cần tối thiểu 8 ký tự.")
      .regex(/[A-Z]/, "Mật khẩu cần ít nhất 1 chữ cái viết hoa.")
      .regex(/[a-z]/, "Mật khẩu cần ít nhất 1 chữ cái viết thường.")
      .regex(/[0-9]/, "Mật khẩu cần ít nhất 1 chữ số."),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu."),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "Bạn cần đồng ý với Điều khoản sử dụng và Chính sách bảo mật.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    setSuccessMessage(null);

    if (!configured) {
      setServerError("Hệ thống chưa cấu hình kết nối Supabase.");
      return;
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            full_name: values.fullName,
            phone: values.phone || null,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          setServerError("Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.");
          return;
        }
        setServerError(error.message);
        return;
      }

      // Supabase returns an empty identities array when email already exists (with confirmation enabled)
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setServerError("Email này đã tồn tại trong hệ thống. Vui lòng đăng nhập.");
        return;
      }

      setSuccessMessage(
        "Đăng ký thành công! Chúng tôi đã gửi email xác minh tài khoản tới hộp thư của bạn. Vui lòng xác minh email trước khi đăng nhập."
      );
      reset();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi đăng ký."
      );
    }
  }

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-7 sm:p-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#43C8F5]">
            LHT ACADEMY
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B]">
            Đăng ký tài khoản học viên
          </h1>
          <p className="mt-1.5 text-sm text-[#102B50]/70">
            Tạo tài khoản miễn phí để tham gia học tập và theo dõi tiến độ.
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
              htmlFor="fullName"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Họ và tên <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                {...register("fullName")}
                className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
              />
            </div>
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Email <span className="text-red-500">*</span>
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

          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Số điện thoại <span className="text-[#102B50]/50">(không bắt buộc)</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                placeholder="0901234567"
                {...register("phone")}
                className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
              />
            </div>
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Mật khẩu <span className="text-red-500">*</span>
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

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Xác nhận mật khẩu <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                {...register("confirmPassword")}
                className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-10 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#102B50]/50 hover:text-[#102B50] cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 text-xs text-[#102B50]/80 cursor-pointer">
              <input
                type="checkbox"
                {...register("acceptTerms")}
                className="mt-0.5 h-4 w-4 rounded border-[#102B50]/30 text-[#102B50] focus:ring-[#43C8F5]"
              />
              <span>
                Tôi đồng ý với <strong>Điều khoản sử dụng</strong> và{" "}
                <strong>Chính sách bảo mật</strong> của LHT ACADEMY.
              </span>
            </label>
            {errors.acceptTerms && (
              <p className="mt-1 text-xs text-red-600">
                {errors.acceptTerms.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản miễn phí"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#102B50]/75">
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="font-bold text-[#102B50] hover:text-[#43C8F5]"
          >
            Đăng nhập ngay
          </Link>
        </p>
      </Card>
    </div>
  );
}
