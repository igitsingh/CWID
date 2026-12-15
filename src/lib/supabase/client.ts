import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requirePublicSupabaseEnv } from "@/lib/env";
import type { Database } from "./database.types";

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Singleton browser Supabase client using the public anon key and cookie-backed SSR session.
 * Never exposes or handles service-role credentials.
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  if (typeof window === "undefined") {
    throw new Error("createSupabaseBrowserClient() can only be called in the browser.");
  }

  if (!browserClient) {
    const { supabaseUrl, supabaseAnonKey } = requirePublicSupabaseEnv();
    browserClient = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  }

  return browserClient;
}
