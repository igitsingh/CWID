import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerSupabaseEnv } from "./server-env";
import type { Database } from "./database.types";

/**
 * Privileged service-role client for audited server-side governance operations only.
 * Bypasses RLS — NEVER import this module into client components or expose its key.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseAdminClient() must never run in browser code.");
  }

  const env = getServerSupabaseEnv();
  if (!env || !env.serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is missing. Administrative Supabase client cannot be initialized.",
    );
  }

  return createClient<Database>(env.supabaseUrl, env.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
