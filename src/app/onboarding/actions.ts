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

  const { error: insertProfileError } = await supabase.from("profiles").insert({
    id: user.id,
    handle,
    display_name: displayName,
    headline,
    availability,
    visibility: "public",
  });

  if (insertProfileError) {
    if (insertProfileError.code === "23505") {
      return { error: `@${handle} is already taken. Try a different handle.` };
    }
    return { error: insertProfileError.message };
  }

  const { error: roleInsertError } = await supabase.from("profile_roles").insert({
    profile_id: user.id,
    role_id: roleId,
    is_primary: true,
    display_order: 0,
  });

  if (roleInsertError) {
    return {
      error: `Profile created, but saving primary discipline failed: ${roleInsertError.message}`,
    };
  }

  if (locationLabel.length > 0) {
    const cityPart = locationLabel.split(/[,·/]/)[0]?.trim() ?? "";
    await supabase.from("profile_locations").insert({
      profile_id: user.id,
      city: cityPart,
      label: locationLabel,
      is_primary: true,
    });
  }

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  redirect("/profile");
}
