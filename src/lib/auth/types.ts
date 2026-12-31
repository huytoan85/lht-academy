export type UserRole = "admin" | "instructor" | "student";
export type UserStatus = "active" | "inactive" | "suspended";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export interface AuditLogItem {
  id: string;
  actor_id: string | null;
  target_user_id: string | null;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export function getDefaultDashboardPath(role: UserRole): string {
  if (role === "admin") return "/admin";
  if (role === "instructor") return "/instructor";
  return "/dashboard";
}

export function getRoleLabel(role: UserRole): string {
  if (role === "admin") return "Quản trị viên (ADMIN)";
  if (role === "instructor") return "Giảng viên (INSTRUCTOR)";
  return "Học viên (STUDENT)";
}

export function getStatusLabel(status: UserStatus): string {
  if (status === "active") return "Đang hoạt động";
  if (status === "inactive") return "Chưa kích hoạt";
  return "Tạm khóa";
}
