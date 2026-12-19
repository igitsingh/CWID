"use server";

import { revalidatePath } from "next/cache";
import { getPublicEnvConfig } from "@/lib/env";
import type { AvailabilityStatus, VisibilityLevel } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BillingDetails } from "@/modules/settings/types";

export interface SettingsActionState {
  readonly error: string | null;
  readonly saved: boolean;
  readonly message?: string;
}

const VALID_AVAILABILITIES: ReadonlySet<AvailabilityStatus> = new Set([
  "open_to_work",
  "selective",
  "booked",
  "unspecified",
]);

const VALID_VISIBILITIES: ReadonlySet<VisibilityLevel> = new Set([
  "public",
  "network_only",
  "private",
]);

function revalidateSettingsPaths(handle?: string | null) {
  revalidatePath("/settings");
  revalidatePath("/settings/profile");
  revalidatePath("/settings/billing");
  revalidatePath("/settings/usage");
  revalidatePath("/profile");
  revalidatePath("/people");
  revalidatePath("/pro");
  if (handle) {
    revalidatePath(`/people/${handle}`);
  }
  revalidatePath("/", "layout");
}

export async function updateSettingsContactAction(
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured.", saved: false };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in to update your personal information.", saved: false };
  }

  const contactEmail = String(formData.get("contactEmail") ?? "").trim();
  const phoneNumber = String(formData.get("phoneNumber") ?? "").trim();
  const locationLabel = String(formData.get("locationLabel") ?? "").trim();

  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return { error: "Enter a valid email address.", saved: false };
  }
  if (phoneNumber && !/^\+?[0-9\s()-]{7,20}$/.test(phoneNumber)) {
    return { error: "Enter a valid mobile number (7–20 digits, optional country code).", saved: false };
  }
  if (locationLabel.length === 1 || locationLabel.length > 120) {
    return { error: "Location must be between 2 and 120 characters (or leave blank).", saved: false };
  }

  const existingMeta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const { error: metaError } = await supabase.auth.updateUser({
    data: {
      ...existingMeta,
      contact_email: contactEmail || null,
      phone_number: phoneNumber || null,
      location_label: locationLabel || null,
    },
  });

  if (metaError) {
    return { error: metaError.message, saved: false };
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("id, handle")
    .eq("id", user.id)
    .maybeSingle();

  if (profileRow) {
    const { data: existingPrimary } = await supabase
      .from("profile_locations")
      .select("id")
      .eq("profile_id", user.id)
      .eq("is_primary", true)
      .maybeSingle();

    if (locationLabel.length >= 2) {
      const cityPart = locationLabel.split(/[,·/]/)[0]?.trim() ?? "";
      if (existingPrimary) {
        const { error: locErr } = await supabase
          .from("profile_locations")
          .update({
            label: locationLabel,
            city: cityPart,
          })
          .eq("id", existingPrimary.id)
          .eq("profile_id", user.id);
        if (locErr) {
          return { error: locErr.message, saved: false };
        }
      } else {
        const { error: locErr } = await supabase.from("profile_locations").insert({
          profile_id: user.id,
          city: cityPart,
          label: locationLabel,
          is_primary: true,
        });
        if (locErr) {
          return { error: locErr.message, saved: false };
        }
      }
    } else if (existingPrimary) {
      await supabase
        .from("profile_locations")
        .delete()
        .eq("id", existingPrimary.id)
        .eq("profile_id", user.id);
    }
  }

  revalidateSettingsPaths(profileRow?.handle ?? null);
  return {
    error: null,
    saved: true,
    message: "Personal information updated.",
  };
}

export async function updateIdentityPrivacyAction(
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured.", saved: false };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in to update identity and privacy settings.", saved: false };
  }

  const displayName = String(formData.get("displayName") ?? "").trim();
  const rawAvailability = String(formData.get("availability") ?? "unspecified") as AvailabilityStatus;
  const rawVisibility = String(formData.get("visibility") ?? "public") as VisibilityLevel;

  const availability: AvailabilityStatus = VALID_AVAILABILITIES.has(rawAvailability)
    ? rawAvailability
    : "unspecified";
  const visibility: VisibilityLevel = VALID_VISIBILITIES.has(rawVisibility)
    ? rawVisibility
    : "public";

  if (displayName.length < 2 || displayName.length > 120) {
    return { error: "Display name must be between 2 and 120 characters.", saved: false };
  }

  const { data: updated, error: updateErr } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      availability,
      visibility,
    })
    .eq("id", user.id)
    .select("handle")
    .maybeSingle();

  if (updateErr) {
    return { error: updateErr.message, saved: false };
  }

  if (!updated) {
    return { error: "Complete onboarding first to create your WIP profile.", saved: false };
  }

  revalidateSettingsPaths(updated.handle);
  return {
    error: null,
    saved: true,
    message: "Identity and privacy preferences saved.",
  };
}

export async function updateBillingDetailsAction(
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured.", saved: false };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in to save billing details.", saved: false };
  }

  const billingDetails: BillingDetails = {
    billingName: String(formData.get("billingName") ?? "").trim().slice(0, 140),
    country: String(formData.get("country") ?? "India").trim().slice(0, 80),
    state: String(formData.get("state") ?? "").trim().slice(0, 80),
    addressLine1: String(formData.get("addressLine1") ?? "").trim().slice(0, 200),
    addressLine2: String(formData.get("addressLine2") ?? "").trim().slice(0, 200),
    city: String(formData.get("city") ?? "").trim().slice(0, 80),
    postalCode: String(formData.get("postalCode") ?? "").trim().slice(0, 24),
    taxId: String(formData.get("taxId") ?? "").trim().toUpperCase().slice(0, 40),
  };

  if (billingDetails.billingName.length < 2) {
    return { error: "Billing name must be at least 2 characters.", saved: false };
  }
  if (billingDetails.addressLine1.length < 3 || billingDetails.city.length < 2 || billingDetails.country.length < 2) {
    return { error: "Street address, city, and country are required.", saved: false };
  }

  const existingMeta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const { error: metaError } = await supabase.auth.updateUser({
    data: {
      ...existingMeta,
      billing_details: billingDetails,
    },
  });

  if (metaError) {
    return { error: metaError.message, saved: false };
  }

  revalidateSettingsPaths();
  return {
    error: null,
    saved: true,
    message: "Billing details saved.",
  };
}

export async function updatePlanAction(
  nextPlan: "free" | "pro",
): Promise<SettingsActionState> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured.", saved: false };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in to change your plan.", saved: false };
  }

  const existingMeta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const { error: metaError } = await supabase.auth.updateUser({
    data: {
      ...existingMeta,
      wip_plan: nextPlan,
    },
  });

  if (metaError) {
    return { error: metaError.message, saved: false };
  }

  revalidateSettingsPaths();
  return {
    error: null,
    saved: true,
    message: nextPlan === "pro" ? "WIP Pro enabled for your account." : "Switched to Free Plan.",
  };
}
