import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  return { url, key };
}

export function isSupabaseServerConfigured(): boolean {
  const { url, key } = getSupabasePublicEnv();
  return Boolean(url && key && !url.includes("your-project-ref"));
}

export async function createClient() {
  const { url, key } = getSupabasePublicEnv();

  if (!url || !key || url.includes("your-project-ref")) {
    throw new Error(
      "Supabase chưa được cấu hình trên server. Kiểm tra .env.local."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component context cannot always set cookies directly.
        }
      },
    },
  });
}
