import { getPublicEnvConfig } from "@/lib/env";

export interface SupabaseReadiness {
  readonly status: "unconfigured" | "configured";
  readonly message: string;
}

/**
 * Runtime readiness state for Supabase integration (Milestone 3+).
 */
export function getSupabaseReadiness(): SupabaseReadiness {
  const { isSupabaseConfigured } = getPublicEnvConfig();

  if (!isSupabaseConfigured) {
    return {
      status: "unconfigured",
      message:
        "Supabase environment variables are not configured in this environment. Public discovery routes serve demonstration records cleanly until connected.",
    };
  }

  return {
    status: "configured",
    message:
      "Supabase public environment keys are configured and database-backed queries are active.",
  };
}
