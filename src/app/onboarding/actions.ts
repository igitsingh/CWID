"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPublicEnvConfig } from "@/lib/env";
import type { AvailabilityStatus } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const HANDLE_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;
const VALID_AVAILABILITIES: ReadonlySet<AvailabilityStatus> = new Set([
  "open_to_work",
  "selective",
  "booked",
  "unspecified",
]);

export interface OnboardingActionState {
  readonly error: string | null;
}

function normalizeHandle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function completeOnboardingAction(
  _prevState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase environment variables are not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=/onboarding");
  }

  const displayName = String(formData.get("displayName") ?? "").trim();
  const rawHandle = String(formData.get("handle") ?? "");
  const handle = normalizeHandle(rawHandle);
  const roleId = String(formData.get("roleId") ?? "").trim();
  const headline = String(formData.get("headline") ?? "").trim();
  const locationLabel = String(formData.get("locationLabel") ?? "").trim();
  const rawAvailability = String(formData.get("availability") ?? "selective").trim() as AvailabilityStatus;
  const availability: AvailabilityStatus = VALID_AVAILABILITIES.has(rawAvailability)
    ? rawAvailability
    : "selective";

  if (displayName.length < 2) {
    return { error: "Display name must be at least 2 characters." };
  }

  if (!HANDLE_PATTERN.test(handle)) {
    return {
      error:
        "Handle must be 3–64 lowercase letters, numbers, or hyphens (starting and ending with a letter or digit).",
    };
  }

  if (!roleId) {
    return { error: "Please select your primary creative discipline." };
  }

  const { data: existingOwn } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (existingOwn) {
    redirect("/profile");
  }

  const cityPart = locationLabel.length > 0 ? locationLabel.split(/[,·/]/)[0]?.trim() ?? "" : "";

  const { error: onboardingRpcError } = await supabase.rpc("complete_wip_onboarding", {
    p_handle: handle,
    p_display_name: displayName,
    p_headline: headline,
    p_availability: availability,
    p_role_id: roleId,
    p_location_city: cityPart,
    p_location_label: locationLabel,
  });

  if (onboardingRpcError) {
    if (onboardingRpcError.code === "23505") {
      return { error: `@${handle} is already taken. Try a different handle.` };
    }
    return { error: onboardingRpcError.message };
  }

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  redirect("/profile");
}
