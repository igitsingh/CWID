import { getPublicEnvConfig } from "@/lib/env";

export interface SupabaseReadiness {
  readonly status: "unconfigured" | "configured-inactive";
  readonly message: string;
}

/**
 * Milestone 1 boundary for Supabase integration.
 * Database migrations, RLS policies, and Auth sessions are deferred to Milestone 2+.
 */
export function getSupabaseReadiness(): SupabaseReadiness {
  const { isSupabaseConfigured } = getPublicEnvConfig();

  if (!isSupabaseConfigured) {
    return {
      status: "unconfigured",
      message:
        "Supabase environment variables are not set yet. Milestone 1 runs as a structural application shell without active backend persistence.",
    };
  }

  return {
    status: "configured-inactive",
    message:
      "Supabase public environment keys are present, and auth/database integration is deferred to the next milestone.",
  };
}
