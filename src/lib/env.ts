/**
 * Safe public environment accessor for WIP.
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

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;

  return "http://localhost:3000";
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
