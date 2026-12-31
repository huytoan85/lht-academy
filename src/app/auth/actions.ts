"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getDefaultDashboardPath, type UserRole } from "@/lib/auth/types";

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập email hoặc tên đăng nhập."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
  nextPath: z.string().nullable().optional(),
});

const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự)."),
  email: z.string().trim().email("Định dạng email không hợp lệ."),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || val === "" || /^[0-9+\s()-]{8,15}$/.test(val),
      "Số điện thoại không hợp lệ."
    ),
  password: z
    .string()
    .min(8, "Mật khẩu cần tối thiểu 8 ký tự.")
    .regex(/[A-Z]/, "Mật khẩu cần ít nhất 1 chữ cái viết hoa.")
    .regex(/[a-z]/, "Mật khẩu cần ít nhất 1 chữ cái viết thường.")
    .regex(/[0-9]/, "Mật khẩu cần ít nhất 1 chữ số."),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Vui lòng nhập email hợp lệ."),
});

const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Mật khẩu cần tối thiểu 8 ký tự.")
    .regex(/[A-Z]/, "Mật khẩu cần ít nhất 1 chữ cái viết hoa.")
    .regex(/[a-z]/, "Mật khẩu cần ít nhất 1 chữ cái viết thường.")
    .regex(/[0-9]/, "Mật khẩu cần ít nhất 1 chữ số."),
});

async function getRequestOrigin(): Promise<string> {
  const hdrs = await headers();
  const originHeader = hdrs.get("origin");
  if (originHeader) return originHeader;

  const forwardedHost = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const forwardedProto = hdrs.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return process.env.NEXT_PUBLIC_APP_URL || "https://lhtacademy.vercel.app";
}

export async function signInAction(input: {
  email: string;
  password: string;
  nextPath?: string | null;
}): Promise<{ ok: true; redirectTo: string } | { ok: false; error: string }> {
  if (!isSupabaseServerConfigured()) {
    return { ok: false, error: "Hệ thống chưa cấu hình kết nối Supabase." };
  }

  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Thông tin đăng nhập không hợp lệ.",
    };
  }

  try {
    const supabase = await createClient();
    const rawIdentifier = parsed.data.email.trim();
    const resolvedEmail = rawIdentifier.includes("@")
      ? rawIdentifier
      : `${rawIdentifier.toLowerCase()}@lhtacademy.vn`;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: parsed.data.password,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("invalid login credentials")) {
        return { ok: false, error: "Email hoặc mật khẩu không chính xác." };
      }
      if (msg.includes("email not confirmed")) {
        return {
          ok: false,
          error:
            "Tài khoản chưa xác minh email. Vui lòng kiểm tra hộp thư để xác nhận trước khi đăng nhập.",
        };
      }
      return { ok: false, error: error.message };
    }

    if (!data.user) {
      return { ok: false, error: "Không thể xác thực phiên đăng nhập." };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", data.user.id)
      .single();

    if (profile && profile.status !== "active") {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: "Tài khoản của bạn đã bị tạm khóa hoặc ngừng hoạt động.",
      };
    }

    const role = (profile?.role as UserRole | undefined) ?? "student";
    const nextPath = parsed.data.nextPath;
    const safeNext =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : getDefaultDashboardPath(role);

    return { ok: true, redirectTo: safeNext };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Đã xảy ra lỗi khi đăng nhập.",
    };
  }
}

export async function signUpAction(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (!isSupabaseServerConfigured()) {
    return { ok: false, error: "Hệ thống chưa cấu hình kết nối Supabase." };
  }

  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Thông tin đăng ký không hợp lệ.",
    };
  }

  try {
    const supabase = await createClient();
    const origin = await getRequestOrigin();

    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone || null,
        },
        emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        return {
          ok: false,
          error:
            "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.",
        };
      }
      return { ok: false, error: error.message };
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        ok: false,
        error: "Email này đã tồn tại trong hệ thống. Vui lòng đăng nhập.",
      };
    }

    return {
      ok: true,
      message:
        "Đăng ký thành công! Chúng tôi đã gửi email xác minh tài khoản tới hộp thư của bạn. Vui lòng xác minh email trước khi đăng nhập.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Đã xảy ra lỗi khi đăng ký.",
    };
  }
}

export async function forgotPasswordAction(input: {
  email: string;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (!isSupabaseServerConfigured()) {
    return { ok: false, error: "Hệ thống chưa cấu hình kết nối Supabase." };
  }

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Email không hợp lệ.",
    };
  }

  try {
    const supabase = await createClient();
    const origin = await getRequestOrigin();

    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      }
    );

    if (error) {
      return { ok: false, error: error.message };
    }

    return {
      ok: true,
      message:
        "Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục mật khẩu đã được gửi tới hộp thư của bạn. Vui lòng kiểm tra cả thư mục Spam.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể gửi yêu cầu khôi phục.",
    };
  }
}

export async function resetPasswordAction(input: {
  password: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseServerConfigured()) {
    return { ok: false, error: "Hệ thống chưa cấu hình kết nối Supabase." };
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Mật khẩu không hợp lệ.",
    };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật mật khẩu.",
    };
  }
}

export async function signOutAction(): Promise<{ ok: true }> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return { ok: true };
}
