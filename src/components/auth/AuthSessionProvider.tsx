"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

export type ClientProfileSummary = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  | "id"
  | "handle"
  | "display_name"
  | "headline"
  | "availability"
  | "visibility"
  | "avatar_storage_path"
>;

export type WipPlan = "free" | "pro";

export interface AuthSessionContextValue {
  readonly isConfigured: boolean;
  readonly loading: boolean;
  readonly user: User | null;
  readonly profile: ClientProfileSummary | null;
  readonly plan: WipPlan;
  readonly isPro: boolean;
  readonly upgradeToPro: () => void;
  readonly signOut: () => Promise<void>;
}

const AuthSessionContext = createContext<AuthSessionContextValue>({
  isConfigured: false,
  loading: false,
  user: null,
  profile: null,
  plan: "free",
  isPro: false,
  upgradeToPro: () => {},
  signOut: async () => {},
});

export function AuthSessionProvider({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const { isSupabaseConfigured } = getPublicEnvConfig();

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ClientProfileSummary | null>(null);
  const [upgradedHandle, setUpgradedHandle] = useState<string | null>(null);

  const plan: WipPlan = useMemo(() => {
    const handle = profile?.handle ?? null;
    if (!handle) return "free";
    if (handle === "isachinsingh" || upgradedHandle === handle) return "pro";
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(`wip_plan_${handle}`) === "pro" ? "pro" : "free";
    }
    return "free";
  }, [profile?.handle, upgradedHandle]);

  const upgradeToPro = useCallback(() => {
    const handle = profile?.handle ?? "guest";
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`wip_plan_${handle}`, "pro");
    }
    setUpgradedHandle(handle);
  }, [profile?.handle]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let active = true;
    const supabase = createSupabaseBrowserClient();

    async function loadUserAndProfile(nextUser: User | null) {
      if (!active) return;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("id, handle, display_name, headline, availability, visibility, avatar_storage_path")
        .eq("id", nextUser.id)
        .maybeSingle();

      if (!active) return;
      setProfile(profileRow ?? null);
      setLoading(false);
    }

    void supabase.auth
      .getUser()
      .then(({ data }) => loadUserAndProfile(data.user ?? null))
      .catch(() => {
        if (!active) return;
        setUser(null);
        setProfile(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadUserAndProfile(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isSupabaseConfigured]);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    router.refresh();
  }, [isSupabaseConfigured, router]);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      loading,
      user,
      profile,
      plan,
      isPro: plan === "pro",
      upgradeToPro,
      signOut,
    }),
    [isSupabaseConfigured, loading, user, profile, plan, upgradeToPro, signOut],
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSession(): AuthSessionContextValue {
  return useContext(AuthSessionContext);
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "W";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1];
  return `${first.charAt(0)}${last?.charAt(0) ?? ""}`.toUpperCase();
}
