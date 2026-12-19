import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getPublicEnvConfig, requirePublicSupabaseEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Authenticated, cookie-aware Supabase server client for Server Components,
 * Route Handlers, and Server Actions. Always enforces PostgreSQL RLS for the current user.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient<Database>> {
  await io();
  const { supabaseUrl, supabaseAnonKey } = requirePublicSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate cookies during render; route handlers/middleware handle refresh.
        }
      },
    },
  });
}

/**
 * Read-only anonymous server client for public discovery pages under Next.js Cache Components.
 * Does not read request cookies, ensuring public queries operate strictly under the `anon` RLS role.
 * Returns null cleanly when Supabase environment variables are not configured.
 */
export function createSupabasePublicServerClient(): SupabaseClient<Database> | null {
  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
