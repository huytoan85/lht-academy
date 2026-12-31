import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth/server";
import { getDefaultDashboardPath } from "@/lib/auth/types";
import { ProfileForm } from "@/components/auth/profile-form";

export const metadata: Metadata = {
  title: "Hồ sơ cá nhân",
  description: "Quản lý thông tin tài khoản tại LHT ACADEMY.",
};

export default async function ProfilePage() {
  const profile = await requireAuth();
  const dashboardPath = getDefaultDashboardPath(profile.role);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href={dashboardPath}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]/70 hover:text-[#43C8F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
            Hồ sơ cá nhân
          </h1>
        </div>
      </div>

      <ProfileForm profile={profile} />
    </div>
  );
}
