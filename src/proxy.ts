import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnvConfig } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/profile";
  }
  return value;
}

/**
 * Next.js 16 request proxy for Supabase SSR cookie refresh and auth route guards.
 * Safely passes through in unconfigured demo environments so public browsing works without env keys.
 */
export async function proxy(request: NextRequest) {
  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, searchParams } = request.nextUrl;
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isOnboardingPage = pathname === "/onboarding" || pathname.startsWith("/onboarding/");

  if (!user && isOnboardingPage) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (isAuthPage || isOnboardingPage)) {
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (isAuthPage) {
      const destination = request.nextUrl.clone();
      destination.pathname = existingProfile ? safeNextPath(searchParams.get("next")) : "/onboarding";
      destination.search = "";
      return NextResponse.redirect(destination);
    }

    if (isOnboardingPage && existingProfile) {
      const destination = request.nextUrl.clone();
      destination.pathname = "/profile";
      destination.search = "";
      return NextResponse.redirect(destination);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon\\.svg|apple-icon|opengraph-image|media/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
