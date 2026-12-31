import { redirect } from "next/navigation";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  getDefaultDashboardPath,
  type UserProfile,
  type UserRole,
} from "./types";

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return null;
  }

  return profile as UserProfile;
}

export async function requireAuth(): Promise<UserProfile> {
  const profile = await getCurrentUserProfile();

  if (!profile) {
    redirect("/login");
  }

  if (profile.status !== "active") {
    redirect("/login?error=account_disabled");
  }

  return profile;
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<UserProfile> {
  const profile = await requireAuth();

  if (!allowedRoles.includes(profile.role)) {
    redirect(`${getDefaultDashboardPath(profile.role)}?error=forbidden`);
  }

  return profile;
}
