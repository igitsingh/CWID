import type { WipPlan } from "@/components/auth/AuthSessionProvider";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  BillingDetails,
  UserSettingsSnapshot,
  WipInvoiceRecord,
} from "./types";

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseBillingDetails(raw: unknown): BillingDetails | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const billingName =
    asNonEmptyString(obj.billingName) ??
    asNonEmptyString(obj.companyName) ??
    asNonEmptyString(obj.fullName) ??
    "";
  const addressLine1 = asNonEmptyString(obj.addressLine1) ?? "";
  const addressLine2 = asNonEmptyString(obj.addressLine2) ?? "";
  const city = asNonEmptyString(obj.city) ?? "";
  const country = asNonEmptyString(obj.country) ?? "";

  if (!billingName && !addressLine1 && !city && !country) {
    return null;
  }

  return {
    billingName,
    country: country || "India",
    state: asNonEmptyString(obj.state) ?? "",
    addressLine1,
    addressLine2,
    city,
    postalCode: asNonEmptyString(obj.postalCode) ?? "",
    taxId: asNonEmptyString(obj.taxId) ?? "",
  };
}

function parseInvoices(raw: unknown): readonly WipInvoiceRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): WipInvoiceRecord | null => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
      const obj = entry as Record<string, unknown>;
      const id = asNonEmptyString(obj.id);
      const invoiceNumber = asNonEmptyString(obj.invoiceNumber);
      const planLabel = asNonEmptyString(obj.planLabel);
      const issuedAt = asNonEmptyString(obj.issuedAt);
      const cycle = obj.cycle === "yearly" ? "yearly" : "monthly";
      const amountInr = typeof obj.amountInr === "number" ? obj.amountInr : 799;
      if (!id || !invoiceNumber || !planLabel || !issuedAt) return null;
      return {
        id,
        invoiceNumber,
        planLabel,
        cycle,
        amountInr,
        issuedAt,
        status: "paid",
      };
    })
    .filter((item): item is WipInvoiceRecord => item !== null);
}

export function buildGuestSettingsSnapshot(isConfigured: boolean): UserSettingsSnapshot {
  return {
    isConfigured,
    isAuthenticated: false,
    hasProfile: false,
    userId: null,
    handle: "isachinsingh",
    displayName: "Sachin Singh",
    availability: "selective",
    visibility: "public",
    email: null,
    contactEmail: null,
    emailVerified: false,
    phoneNumber: null,
    phoneVerified: false,
    locationLabel: "Noida, Mumbai, Gurugram",
    plan: "free",
    billingDetails: null,
    invoices: [],
    usage: {
      slatesCount: 1,
      portfolioEntriesCount: 3,
      activeCreditsCount: 4,
      storedAssetsCount: 4,
      storageBytesUsed: 0,
    },
  };
}

/**
 * Loads the authenticated user's profile, contact, billing, and usage snapshot.
 * Returns a clean guest preview snapshot when unauthenticated so the settings UI
 * renders safely without leaking another user's private fields.
 */
export async function getCurrentUserSettingsSnapshot(): Promise<UserSettingsSnapshot> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return buildGuestSettingsSnapshot(false);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return buildGuestSettingsSnapshot(true);
    }

    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;

    const [profileRes, locationsRes, slatesCountRes, portfolioCountRes, creditsCountRes, assetsRes] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id, handle, display_name, availability, visibility")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("profile_locations")
          .select("label, is_primary")
          .eq("profile_id", user.id)
          .order("is_primary", { ascending: false })
          .order("created_at", { ascending: true }),
        supabase
          .from("profile_slates")
          .select("id", { count: "exact", head: true })
          .eq("owner_id", user.id)
          .eq("is_active", true),
        supabase
          .from("portfolio_entries")
          .select("id", { count: "exact", head: true })
          .eq("owner_id", user.id)
          .eq("is_visible", true),
        supabase
          .from("project_credits")
          .select("id", { count: "exact", head: true })
          .eq("contributor_id", user.id)
          .neq("status", "withdrawn"),
        supabase
          .from("project_assets")
          .select("id, byte_size")
          .eq("uploaded_by", user.id),
      ]);

    const profile = profileRes.data ?? null;
    const locations = (locationsRes.data ?? [])
      .map((loc) => loc.label.trim())
      .filter(Boolean);

    const metaLocation = asNonEmptyString(meta.location_label);
    const locationLabel = locations.length > 0 ? locations.join(", ") : metaLocation;

    const metaPlan = meta.wip_plan === "pro" || meta.wip_plan === "free" ? (meta.wip_plan as WipPlan) : null;
    const plan: WipPlan = metaPlan ?? (profile?.handle === "isachinsingh" ? "pro" : "free");

    const assetsRows = assetsRes.data ?? [];
    const storageBytesUsed = assetsRows.reduce(
      (sum, row) => sum + (typeof row.byte_size === "number" ? row.byte_size : 0),
      0,
    );

    const activeCreditsCount = creditsCountRes.count ?? 0;
    const storedAssetsCount = assetsRows.length + activeCreditsCount;

    const metaEmail = asNonEmptyString(meta.contact_email);
    const authEmail = asNonEmptyString(user.email);
    const phoneFromAuth = asNonEmptyString(user.phone);
    const phoneFromMeta = asNonEmptyString(meta.phone_number);

    return {
      isConfigured: true,
      isAuthenticated: true,
      hasProfile: Boolean(profile),
      userId: user.id,
      handle: profile?.handle ?? null,
      displayName:
        profile?.display_name ??
        asNonEmptyString(meta.full_name) ??
        authEmail?.split("@")[0] ??
        "WIP Member",
      availability: profile?.availability ?? "unspecified",
      visibility: profile?.visibility ?? "public",
      email: authEmail,
      contactEmail: metaEmail ?? authEmail,
      emailVerified: Boolean(user.email_confirmed_at),
      phoneNumber: phoneFromAuth ?? phoneFromMeta,
      phoneVerified: Boolean(user.phone_confirmed_at || meta.phone_verified === true),
      locationLabel,
      plan,
      billingDetails: parseBillingDetails(meta.billing_details),
      invoices: parseInvoices(meta.wip_invoices),
      usage: {
        slatesCount: slatesCountRes.error ? 0 : (slatesCountRes.count ?? 0),
        portfolioEntriesCount: portfolioCountRes.error ? 0 : (portfolioCountRes.count ?? 0),
        activeCreditsCount,
        storedAssetsCount,
        storageBytesUsed,
      },
    };
  } catch {
    return buildGuestSettingsSnapshot(true);
  }
}
