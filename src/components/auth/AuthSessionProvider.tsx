"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ProUpgradeModal } from "@/components/ui/ProUpgradeModal";
import { ThemeStudioDialog } from "@/components/ui/ThemeStudioDialog";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import {
  applyPalette,
  THEME_STORAGE_KEY,
  WIP_PALETTES,
} from "@/lib/wip-palettes";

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
  readonly setWorkspacePlan: (nextPlan: WipPlan, cycle?: "monthly" | "yearly") => Promise<void>;
  readonly activePaletteId: string;
  readonly selectPalette: (paletteId: string) => void;
  readonly openUpgradeModal: () => void;
  readonly closeUpgradeModal: () => void;
  readonly openThemeStudio: () => void;
  readonly closeThemeStudio: () => void;
  readonly refreshSession: () => Promise<void>;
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
  setWorkspacePlan: async () => {},
  activePaletteId: "buttercream",
  selectPalette: () => {},
  openUpgradeModal: () => {},
  closeUpgradeModal: () => {},
  openThemeStudio: () => {},
  closeThemeStudio: () => {},
  refreshSession: async () => {},
  signOut: async () => {},
});

export function AuthSessionProvider({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const { isSupabaseConfigured } = getPublicEnvConfig();

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ClientProfileSummary | null>(null);
  const [planOverride, setPlanOverride] = useState<{ handle: string; plan: WipPlan } | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [activePaletteId, setActivePaletteId] = useState<string>(() => {
    if (typeof window === "undefined") return "buttercream";
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved && WIP_PALETTES.some((p) => p.id === saved) ? saved : "buttercream";
  });

  useEffect(() => {
    const metaTheme = user?.user_metadata?.wip_theme;
    if (typeof metaTheme === "string" && WIP_PALETTES.some((p) => p.id === metaTheme)) {
      const palette = WIP_PALETTES.find((p) => p.id === metaTheme);
      if (palette) {
        applyPalette(palette);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(THEME_STORAGE_KEY, metaTheme);
        }
      }
    } else {
      const palette = WIP_PALETTES.find((p) => p.id === activePaletteId);
      if (palette) applyPalette(palette);
    }
  }, [activePaletteId, user?.user_metadata?.wip_theme]);

  const selectPalette = useCallback(
    (paletteId: string) => {
      const found = WIP_PALETTES.find((p) => p.id === paletteId);
      if (!found) return;
      setActivePaletteId(found.id);
      applyPalette(found);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, found.id);
      }
      if (isSupabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        const existingMeta = (user.user_metadata ?? {}) as Record<string, unknown>;
        void supabase.auth
          .updateUser({ data: { ...existingMeta, wip_theme: found.id } })
          .then(({ data }) => {
            if (data.user) setUser(data.user);
          });
      }
    },
    [isSupabaseConfigured, user],
  );

  const plan: WipPlan = useMemo(() => {
    const metaPlan =
      user?.user_metadata?.wip_plan === "pro" || user?.user_metadata?.wip_plan === "free"
        ? (user.user_metadata.wip_plan as WipPlan)
        : null;
    const handle = profile?.handle ?? (user ? user.id : "guest");

    if (planOverride && planOverride.handle === handle) {
      return planOverride.plan;
    }
    if (metaPlan) {
      return metaPlan;
    }
    if (handle === "isachinsingh") {
      return "pro";
    }
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(`wip_plan_${handle}`) === "pro" ? "pro" : "free";
    }
    return "free";
  }, [planOverride, profile?.handle, user]);

  const setWorkspacePlan = useCallback(
    async (nextPlan: WipPlan, cycle: "monthly" | "yearly" = "monthly") => {
      const handle = profile?.handle ?? (user ? user.id : "guest");
      if (typeof window !== "undefined") {
        window.localStorage.setItem(`wip_plan_${handle}`, nextPlan);
      }
      setPlanOverride({ handle, plan: nextPlan });

      if (isSupabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        const existingMeta = (user.user_metadata ?? {}) as Record<string, unknown>;
        const existingInvoices = Array.isArray(existingMeta.wip_invoices)
          ? existingMeta.wip_invoices
          : [];
        const nextInvoices =
          nextPlan === "pro"
            ? [
                {
                  id: `inv-${Date.now()}`,
                  invoiceNumber: `WIP-${String(existingInvoices.length + 1).padStart(4, "0")}`,
                  planLabel: `WIP Pro (${cycle === "yearly" ? "Yearly" : "Monthly"})`,
                  cycle,
                  amountInr: cycle === "yearly" ? 6999 : 799,
                  issuedAt: new Date().toISOString(),
                  status: "paid",
                },
                ...existingInvoices,
              ].slice(0, 20)
            : existingInvoices;

        const { data } = await supabase.auth.updateUser({
          data: {
            ...existingMeta,
            wip_plan: nextPlan,
            wip_plan_cycle: nextPlan === "pro" ? cycle : null,
            wip_invoices: nextInvoices,
          },
        });
        if (data.user) {
          setUser(data.user);
        }
        router.refresh();
      }
    },
    [isSupabaseConfigured, profile?.handle, router, user],
  );

  const upgradeToPro = useCallback(() => {
    void setWorkspacePlan("pro");
  }, [setWorkspacePlan]);

  const refreshSession = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const supabase = createSupabaseBrowserClient();
    const { data } = await supabase.auth.getUser();
    const nextUser = data.user ?? null;
    setUser(nextUser);
    if (!nextUser) {
      setProfile(null);
      return;
    }
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("id, handle, display_name, headline, availability, visibility, avatar_storage_path")
      .eq("id", nextUser.id)
      .maybeSingle();
    setProfile(profileRow ?? null);
  }, [isSupabaseConfigured]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let active = true;
    const supabase = createSupabaseBrowserClient();

    async function loadUserAndProfile(nextUser: User | null, refreshOnAuthChange = false) {
      if (!active) return;
      const previousUserId = currentUserIdRef.current;
      const nextUserId = nextUser?.id ?? null;
      currentUserIdRef.current = nextUserId;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setLoading(false);
        if (refreshOnAuthChange && previousUserId !== null) {
          router.refresh();
        }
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
      if (refreshOnAuthChange && previousUserId !== nextUserId) {
        router.refresh();
      }
    }

    void supabase.auth
      .getUser()
      .then(({ data }) => loadUserAndProfile(data.user ?? null, false))
      .catch(() => {
        if (!active) return;
        currentUserIdRef.current = null;
        setUser(null);
        setProfile(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const shouldRefresh = event === "SIGNED_IN" || event === "SIGNED_OUT";
      void loadUserAndProfile(session?.user ?? null, shouldRefresh);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isSupabaseConfigured, router]);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    currentUserIdRef.current = null;
    setUser(null);
    setProfile(null);
    setPlanOverride(null);
    router.push("/");
    router.refresh();
  }, [isSupabaseConfigured, router]);

  const openUpgradeModal = useCallback(() => setUpgradeModalOpen(true), []);
  const closeUpgradeModal = useCallback(() => setUpgradeModalOpen(false), []);
  const openThemeStudio = useCallback(() => setThemeStudioOpen(true), []);
  const closeThemeStudio = useCallback(() => setThemeStudioOpen(false), []);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      loading,
      user,
      profile,
      plan,
      isPro: plan === "pro",
      upgradeToPro,
      setWorkspacePlan,
      activePaletteId,
      selectPalette,
      openUpgradeModal,
      closeUpgradeModal,
      openThemeStudio,
      closeThemeStudio,
      refreshSession,
      signOut,
    }),
    [
      isSupabaseConfigured,
      loading,
      user,
      profile,
      plan,
      upgradeToPro,
      setWorkspacePlan,
      activePaletteId,
      selectPalette,
      openUpgradeModal,
      closeUpgradeModal,
      openThemeStudio,
      closeThemeStudio,
      refreshSession,
      signOut,
    ],
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
      <ProUpgradeModal
        open={upgradeModalOpen}
        isPro={plan === "pro"}
        onClose={closeUpgradeModal}
        onUpgradeToPro={(cycle) => setWorkspacePlan("pro", cycle)}
        onSwitchToFree={() => setWorkspacePlan("free")}
      />
      <ThemeStudioDialog
        open={themeStudioOpen}
        isPro={plan === "pro"}
        activePaletteId={activePaletteId}
        onSelectPalette={selectPalette}
        onClose={closeThemeStudio}
        onOpenUpgrade={openUpgradeModal}
      />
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
