import { requireRole } from "@/lib/auth/server";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRole(["admin", "instructor"]);

  return (
    <div className="flex min-h-[calc(100vh-4.5rem)] flex-col lg:flex-row bg-[#F4F7FB]">
      <AdminSidebar role={profile.role} />
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</div>
    </div>
  );
}
