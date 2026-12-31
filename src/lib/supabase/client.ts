import { createBrowserClient } from "@supabase/ssr";

function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabasePublicEnv();
  return Boolean(url && key && !url.includes("your-project-ref"));
}

export function createClient() {
  const { url, key } = getSupabasePublicEnv();

  if (!url || !key || url.includes("your-project-ref")) {
    throw new Error(
      "Supabase chưa được cấu hình. Vui lòng thiết lập NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local."
    );
  }

  return createBrowserClient(url, key);
}
