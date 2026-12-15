import type { User } from "@supabase/supabase-js";
import { getPublicEnvConfig } from "@/lib/env";
import type { Database } from "./database.types";
import { createSupabaseServerClient } from "./server";

export type SessionProfileSummary = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  | "id"
  | "handle"
  | "display_name"
  | "headline"
  | "availability"
  | "visibility"
  | "avatar_storage_path"
>;

export interface CurrentUserSession {
  readonly isConfigured: boolean;
  readonly user: User | null;
  readonly profile: SessionProfileSummary | null;
}

/**
 * Safely resolves the verified Supabase user and matching WIP profile row
 * on the server without throwing when Supabase environment variables are absent.
 */
export async function getCurrentUserSession(): Promise<CurrentUserSession> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return {
      isConfigured: false,
      user: null,
      profile: null,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        isConfigured: true,
        user: null,
        profile: null,
      };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, handle, display_name, headline, availability, visibility, avatar_storage_path")
      .eq("id", user.id)
      .maybeSingle();

    return {
      isConfigured: true,
      user,
      profile: profile ?? null,
    };
  } catch {
    return {
      isConfigured: true,
      user: null,
      profile: null,
    };
  }
}
