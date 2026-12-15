"use server";

import { revalidatePath } from "next/cache";
import { getPublicEnvConfig } from "@/lib/env";
import type { AvailabilityStatus } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const VALID_AVAILABILITIES: ReadonlySet<AvailabilityStatus> = new Set([
  "open_to_work",
  "selective",
  "booked",
  "unspecified",
]);

export interface UpdateProfileState {
  readonly error: string | null;
  readonly saved: boolean;
}

export async function updateProfileAction(
  _prevState: UpdateProfileState,
  formData: FormData,
): Promise<UpdateProfileState> {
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
    return { error: "Please sign in to save profile changes.", saved: false };
  }

  const displayName = String(formData.get("displayName") ?? "").trim();
  const headline = String(formData.get("headline") ?? "").trim();
  const statement = String(formData.get("statement") ?? "").trim();
  const rawAvailability = String(formData.get("availability") ?? "open_to_work") as AvailabilityStatus;
  const availability: AvailabilityStatus = VALID_AVAILABILITIES.has(rawAvailability)
    ? rawAvailability
    : "open_to_work";

  if (displayName.length < 2) {
    return { error: "Display name must be at least 2 characters.", saved: false };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      headline,
      statement,
      availability,
    })
    .eq("id", user.id);

  if (updateError) {
    return { error: updateError.message, saved: false };
  }

  revalidatePath("/profile");
  revalidatePath("/people");
  revalidatePath("/", "layout");

  return { error: null, saved: true };
}
