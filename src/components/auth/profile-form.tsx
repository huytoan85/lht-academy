"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  LogOut,
  Mail,
  Phone,
  Shield,
  Upload,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signOutAction, updateProfileAction } from "@/lib/auth/actions";
import { getRoleLabel, type UserProfile } from "@/lib/auth/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Họ và tên cần tối thiểu 2 ký tự."),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[0-9+\s()-]{8,15}$/.test(val),
      "Số điện thoại không hợp lệ."
    ),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ProfileFormProps {
  profile: UserProfile;
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const [avatarUrl, setAvatarUrl] = useState<string>(profile.avatar_url ?? "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile.full_name,
      phone: profile.phone ?? "",
    },
  });

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setFeedback({
        ok: false,
        message: "Ảnh đại diện không được vượt quá 2MB.",
      });
      return;
    }

    setUploadingAvatar(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${profile.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        setFeedback({
          ok: false,
          message: "Lỗi tải ảnh đại diện: " + uploadError.message,
        });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      setAvatarUrl(publicUrl);
      const result = await updateProfileAction({
        fullName: profile.full_name || "Học viên",
        phone: profile.phone ?? "",
        avatarUrl: publicUrl,
      });
      setFeedback(result);
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Không thể tải ảnh đại diện.",
      });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function onSubmit(values: ProfileFormValues) {
    setFeedback(null);
    const result = await updateProfileAction({
      fullName: values.fullName,
      phone: values.phone,
      avatarUrl,
    });
    setFeedback(result);
  }

  const initials = (profile.full_name || profile.email)
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left summary card */}
      <Card className="p-6 lg:col-span-4 h-fit">
        <div className="flex flex-col items-center text-center">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={profile.full_name || "Avatar"}
              className="h-24 w-24 rounded-2xl object-cover border border-[#102B50]/15"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#102B50] text-2xl font-extrabold text-[#43C8F5]">
              {initials}
            </div>
          )}

          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3.5 py-2 text-xs font-semibold text-[#102B50] hover:bg-white">
            <Upload className="h-3.5 w-3.5" />
            {uploadingAvatar ? "Đang tải ảnh..." : "Đổi ảnh đại diện"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarUpload}
              disabled={uploadingAvatar}
              className="hidden"
            />
          </label>

          <h2 className="mt-4 text-lg font-extrabold text-[#07172B]">
            {profile.full_name || "Chưa cập nhật tên"}
          </h2>
          <p className="text-xs text-[#102B50]/70">{profile.email}</p>

          <div className="mt-3">
            <Badge variant={profile.role === "admin" ? "gold" : "cyan"}>
              <Shield className="h-3 w-3" />
              {getRoleLabel(profile.role)}
            </Badge>
          </div>

          <div className="mt-6 w-full border-t border-[#102B50]/10 pt-4 text-left text-xs text-[#102B50]/75 space-y-2">
            <p className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-[#43C8F5]" />
              Ngày đăng ký:{" "}
              <strong>
                {new Date(profile.created_at).toLocaleDateString("vi-VN")}
              </strong>
            </p>
          </div>

          <form action={signOutAction} className="mt-6 w-full">
            <Button type="submit" variant="outline" className="w-full">
              <LogOut className="h-4 w-4" />
              Đăng xuất tài khoản
            </Button>
          </form>
        </div>
      </Card>

      {/* Right edit form */}
      <Card className="p-6 sm:p-8 lg:col-span-8">
        <h2 className="text-xl font-extrabold text-[#07172B]">
          Thông tin hồ sơ cá nhân
        </h2>
        <p className="mt-1 text-sm text-[#102B50]/70">
          Cập nhật họ tên và số điện thoại liên hệ của bạn. Email đăng nhập được
          bảo vệ và không thể tự thay đổi tại đây.
        </p>

        {feedback && (
          <div
            className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
              feedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Email đăng nhập (cố định)
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="email"
                type="email"
                value={profile.email}
                disabled
                readOnly
                className="h-11 w-full rounded-xl border border-[#102B50]/10 bg-[#F4F7FB]/70 pl-10 pr-4 text-sm text-[#102B50]/60 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Họ và tên
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="fullName"
                type="text"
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
              htmlFor="phone"
              className="block text-xs font-semibold text-[#07172B] mb-1.5"
            >
              Số điện thoại
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B50]/45" />
              <input
                id="phone"
                type="tel"
                placeholder="0901234567"
                {...register("phone")}
                className="h-11 w-full rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] pl-10 pr-4 text-sm text-[#07172B] focus:border-[#43C8F5] focus:bg-white focus:outline-none"
              />
            </div>
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
            )}
          </div>

          <div className="pt-2">
            <Button type="submit" variant="secondary" disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu thay đổi..." : "Lưu thông tin hồ sơ"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
