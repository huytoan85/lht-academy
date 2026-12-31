import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getDefaultDashboardPath, type UserRole } from "@/lib/auth/types";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/profile",
  "/instructor",
  "/admin",
  "/my-learning",
  "/learn",
  "/checkout",
  "/my-orders",
];
const AUTH_PAGES = ["/login", "/register"];

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key || url.includes("your-project-ref")) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthPage = AUTH_PAGES.some((page) => pathname.startsWith(page));

  if (isProtected && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (isProtected || isAuthPage)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .single();

    const role = (profile?.role as UserRole | undefined) ?? "student";
    const status = profile?.status ?? "active";

    if (isProtected && status !== "active") {
      await supabase.auth.signOut();
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "account_disabled");
      return NextResponse.redirect(loginUrl);
    }

    const isAdminCourses = pathname.startsWith("/admin/courses");

    if (isAdminCourses) {
      if (role !== "admin" && role !== "instructor") {
        const target = new URL(getDefaultDashboardPath(role), request.url);
        target.searchParams.set("error", "forbidden");
        return NextResponse.redirect(target);
      }
    } else if (pathname.startsWith("/admin") && role !== "admin") {
      const target = new URL(getDefaultDashboardPath(role), request.url);
      target.searchParams.set("error", "forbidden");
      return NextResponse.redirect(target);
    }

    if (
      pathname.startsWith("/instructor") &&
      role !== "instructor" &&
      role !== "admin"
    ) {
      const target = new URL(getDefaultDashboardPath(role), request.url);
      target.searchParams.set("error", "forbidden");
      return NextResponse.redirect(target);
    }

    if (isAuthPage && status === "active") {
      return NextResponse.redirect(
        new URL(getDefaultDashboardPath(role), request.url)
      );
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
