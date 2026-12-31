import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import {
  NotificationsManagerClient,
  type NotificationRowView,
} from "@/components/admin/notifications-manager-client";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Quản lý thông báo",
};

export default async function AdminNotificationsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: notifs }, { data: courses }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("courses").select("id, title"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="cyan">THÔNG BÁO HỆ THỐNG</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
          Quản lý thông báo
        </h1>
      </div>

      <NotificationsManagerClient
        notifications={(notifs ?? []) as NotificationRowView[]}
        courses={courses ?? []}
      />
    </div>
  );
}
