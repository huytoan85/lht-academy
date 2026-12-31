import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/server";
import {
  SettingsForm,
  type SystemSettingsRecord,
} from "@/components/admin/settings-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Cấu hình hệ thống & Audit Log",
};

export default async function AdminSettingsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: settingsData }, { data: logsData }, { data: profilesData }] =
    await Promise.all([
      supabase.from("system_settings").select("*").eq("id", 1).single(),
      supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("profiles").select("id, email, full_name"),
    ]);

  const userMap = new Map((profilesData ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-8">
      <div>
        <Badge variant="gold">SYSTEM SETTINGS &amp; AUDIT LOG</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[#07172B] sm:text-3xl">
          Cấu hình hệ thống &amp; Nhật ký quản trị
        </h1>
      </div>

      {settingsData && (
        <SettingsForm settings={settingsData as SystemSettingsRecord} />
      )}

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#D6B15E]" />
          <h2 className="text-lg font-extrabold text-[#07172B]">
            Nhật ký hành động quản trị (Immutable Audit Log)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] uppercase text-[#102B50]/70">
              <tr>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Người thực hiện</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Đối tượng / Chi tiết</th>
                <th className="px-4 py-3">Kết quả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#102B50]/10">
              {(logsData ?? []).map((log) => {
                const actor = log.actor_id ? userMap.get(log.actor_id) : null;
                return (
                  <tr key={log.id}>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {actor?.email || log.actor_id || "System"}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-[#102B50]/75">
                      {JSON.stringify(log.details)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="success">
                        {(log as { result?: string }).result ?? "success"}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
