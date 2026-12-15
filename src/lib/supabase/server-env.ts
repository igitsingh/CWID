import { getPublicEnvConfig } from "@/lib/env";

export interface ServerSupabaseEnv {
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
  readonly serviceRoleKey: string | null;
}

/**
 * Server-only environment accessor.
 * Never import this file from Client Components.
 */
export function getServerSupabaseEnv(): ServerSupabaseEnv | null {
  if (typeof window !== "undefined") {
    throw new Error("getServerSupabaseEnv() must never be executed in the browser.");
  }

  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;

  return {
    supabaseUrl,
    supabaseAnonKey,
    serviceRoleKey,
  };
}
