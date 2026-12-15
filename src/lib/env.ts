/**
 * Safe public environment accessor for CWID.
 * Never reads or exposes private/server-only credentials to client bundles.
 */
export interface PublicEnvConfig {
  readonly supabaseUrl: string | null;
  readonly supabaseAnonKey: string | null;
  readonly isSupabaseConfigured: boolean;
}

export function getPublicEnvConfig(): PublicEnvConfig {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;

  return {
    supabaseUrl,
    supabaseAnonKey,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  };
}

export function requirePublicSupabaseEnv(): {
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
} {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnvConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase public environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured.",
    );
  }
  return { supabaseUrl, supabaseAnonKey };
}
