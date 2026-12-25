"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  appendSlugSuffix,
  buildExperienceBaseSlug,
  isSafeExperienceCoverPath,
  isValidExperienceCategory,
  isValidExperienceFormat,
  isValidExperiencePricingKind,
  isValidExperienceReportReason,
  isValidExperienceStatusTransition,
  validateExperienceIncompleteDraftInput,
  validateExperiencePublishInput,
  type ExperienceStatus,
} from "@/modules/experiences";

export interface SaveExperienceActionState {
  readonly ok: boolean;
  readonly error: string | null;
  readonly message: string | null;
  readonly slug: string | null;
  readonly status: ExperienceStatus | null;
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseOptionalInt(raw: string): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) ? parsed : Number.NaN;
}

function combineDateAndTimeToIso(
  dateStr: string,
  timeStr: string,
): string | null {
  if (!dateStr) return null;
  const timePart = timeStr || "18:00";
  const combined = new Date(`${dateStr}T${timePart}:00`);
  if (Number.isNaN(combined.getTime())) return "invalid";
  return combined.toISOString();
}

export async function saveExperienceAction(
  _prevState: SaveExperienceActionState,
  formData: FormData,
): Promise<SaveExperienceActionState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "Please sign in to create or edit an experience.",
      message: null,
      slug: null,
      status: null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.id) {
    return {
      ok: false,
      error: "Complete your WIP profile before hosting an experience.",
      message: null,
      slug: null,
      status: null,
    };
  }

  const experienceId = readString(formData, "experienceId");
  const intent = readString(formData, "intent") === "publish" ? "published" : "draft";
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const category = readString(formData, "category");
  const format = readString(formData, "format");
  const startDate = readString(formData, "startDate");
  const startTime = readString(formData, "startTime");
  const timezone = readString(formData, "timezone") || "Asia/Kolkata";
  const durationMinutes = parseOptionalInt(readString(formData, "durationMinutes"));
  const capacity = parseOptionalInt(readString(formData, "capacity"));
  const cityLabel = readString(formData, "cityLabel");
  const publicLocationSummary = readString(formData, "publicLocationSummary");
  const pricingKind = readString(formData, "pricingKind") || "free";
  const priceDisplay = readString(formData, "priceDisplay");
  const requirements = readString(formData, "requirements");
  const cancellationPolicy = readString(formData, "cancellationPolicy");
  const venueAddress = readString(formData, "venueAddress");
  const onlineJoiningUrl = readString(formData, "onlineJoiningUrl");
  const accessNotes = readString(formData, "accessNotes");
  const coverStoragePath = readString(formData, "coverStoragePath");
  const rawCoverMode = readString(formData, "coverMode");
  const coverMode: "keep" | "remove" | "replace" =
    rawCoverMode === "remove" || rawCoverMode === "replace" ? rawCoverMode : "keep";
  const hostSelection = readString(formData, "hostSelection") || "person";

  if (!experienceId && !isSafeExperienceCoverPath(coverStoragePath, user.id)) {
    return {
      ok: false,
      error: "Invalid cover image path. Please re-upload your cover image.",
      message: null,
      slug: null,
      status: null,
    };
  }

  const startsAtIso = combineDateAndTimeToIso(startDate, startTime);
  if (startsAtIso === "invalid") {
    return {
      ok: false,
      error: "Start date and time is invalid.",
      message: null,
      slug: null,
      status: null,
    };
  }

  if (intent === "published") {
    if (!startsAtIso || durationMinutes === null || capacity === null) {
      return {
        ok: false,
        error: "Date, duration, and capacity are required before publishing.",
        message: null,
        slug: null,
        status: null,
      };
    }

    const publishCheck = validateExperiencePublishInput({
      title,
      description,
      category,
      format,
      startsAtIso,
      durationMinutes,
      capacity,
      cityLabel,
      publicLocationSummary,
      venueAddress,
      onlineJoiningUrl,
      pricingKind,
      priceDisplay,
    });
    if (!publishCheck.valid) {
      return {
        ok: false,
        error: publishCheck.error,
        message: null,
        slug: null,
        status: null,
      };
    }
  } else {
    const draftCheck = validateExperienceIncompleteDraftInput({
      title,
      description,
      category,
      format,
      startsAtIso,
      durationMinutes,
      capacity,
      onlineJoiningUrl,
      pricingKind,
    });
    if (!draftCheck.valid) {
      return {
        ok: false,
        error: draftCheck.error,
        message: null,
        slug: null,
        status: null,
      };
    }
  }

  if (
    !isValidExperienceCategory(category) ||
    !isValidExperienceFormat(format) ||
    !isValidExperiencePricingKind(pricingKind)
  ) {
    return {
      ok: false,
      error: "Invalid category, format, or pricing selection.",
      message: null,
      slug: null,
      status: null,
    };
  }

  // Edit existing experience (slug and host identity remain immutable)
  if (experienceId) {
    const { data: existing, error: existingErr } = await supabase
      .from("experiences")
      .select("id, slug, status, cover_storage_path")
      .eq("id", experienceId)
      .maybeSingle();

    if (existingErr || !existing) {
      return {
        ok: false,
        error: existingErr?.message || "Experience not found or you are not authorised to edit it.",
        message: null,
        slug: null,
        status: null,
      };
    }

    const currentStatus = existing.status as ExperienceStatus;
    if (!isValidExperienceStatusTransition(currentStatus, intent)) {
      return {
        ok: false,
        error: `A ${currentStatus} experience cannot transition to ${intent}.`,
        message: null,
        slug: existing.slug,
        status: currentStatus,
      };
    }

    let effectiveCover = existing.cover_storage_path;
    if (coverMode === "remove") {
      effectiveCover = "";
    } else if (coverMode === "replace") {
      if (!coverStoragePath || !isSafeExperienceCoverPath(coverStoragePath, user.id)) {
        return {
          ok: false,
          error: "Invalid replacement cover image path. Please re-upload your cover image.",
          message: null,
          slug: existing.slug,
          status: currentStatus,
        };
      }
      effectiveCover = coverStoragePath;
    }

    const { error: updateErr } = await supabase
      .from("experiences")
      .update({
        title,
        description,
        category,
        cover_storage_path: effectiveCover,
        starts_at: startsAtIso,
        duration_minutes: durationMinutes,
        timezone,
        format,
        city_label: cityLabel,
        public_location_summary: publicLocationSummary,
        capacity,
        pricing_kind: pricingKind,
        price_display: pricingKind === "host_managed" ? priceDisplay : "",
        requirements,
        cancellation_policy: cancellationPolicy,
        status: intent,
      })
      .eq("id", existing.id);

    if (updateErr) {
      return {
        ok: false,
        error: updateErr.message || "Unable to update experience.",
        message: null,
        slug: existing.slug,
        status: currentStatus,
      };
    }

    if (
      (coverMode === "remove" || coverMode === "replace") &&
      existing.cover_storage_path &&
      existing.cover_storage_path !== effectiveCover &&
      existing.cover_storage_path.startsWith(`${user.id}/`)
    ) {
      await supabase.storage
        .from("experience-covers")
        .remove([existing.cover_storage_path])
        .catch(() => null);
    }

    const { error: accessErr } = await supabase
      .from("experience_access_details")
      .upsert(
        {
          experience_id: existing.id,
          venue_address: venueAddress,
          online_joining_url: onlineJoiningUrl,
          access_notes: accessNotes,
        },
        { onConflict: "experience_id" },
      );

    if (accessErr) {
      return {
        ok: false,
        error: accessErr.message || "Experience updated, but private access details failed to save.",
        message: null,
        slug: existing.slug,
        status: intent,
      };
    }

    revalidatePath("/experiences");
    revalidatePath("/experiences/host");
    revalidatePath(`/experiences/${existing.slug}`);

    return {
      ok: true,
      error: null,
      message: intent === "published" ? "Experience published." : "Draft saved.",
      slug: existing.slug,
      status: intent,
    };
  }

  // Create new experience with collision-safe bounded slug retries
  const isOrgHost = hostSelection.startsWith("org:");
  const hostKind = isOrgHost ? "organisation" : "person";
  const hostOrgId = isOrgHost ? hostSelection.slice(4) : null;
  const hostProfileId = isOrgHost ? null : user.id;

  const baseSlug = buildExperienceBaseSlug(title);
  let createdRow: { id: string; slug: string } | null = null;
  let lastInsertError: string | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidateSlug =
      attempt === 0
        ? baseSlug
        : appendSlugSuffix(
            baseSlug,
            Math.random().toString(36).slice(2, 6),
          );

    const { data, error } = await supabase
      .from("experiences")
      .insert({
        slug: candidateSlug,
        title,
        description,
        category,
        cover_storage_path: coverStoragePath,
        host_kind: hostKind,
        host_profile_id: hostProfileId,
        host_organisation_id: hostOrgId,
        created_by: user.id,
        starts_at: startsAtIso,
        duration_minutes: durationMinutes,
        timezone,
        format,
        city_label: cityLabel,
        public_location_summary: publicLocationSummary,
        capacity,
        pricing_kind: pricingKind,
        price_display: pricingKind === "host_managed" ? priceDisplay : "",
        requirements,
        cancellation_policy: cancellationPolicy,
        visibility: "public",
        status: intent,
      })
      .select("id, slug")
      .single();

    if (!error && data) {
      createdRow = data;
      break;
    }

    if (error?.code === "23505") {
      lastInsertError = error.message;
      continue;
    }

    return {
      ok: false,
      error: error?.message || "Unable to create experience.",
      message: null,
      slug: null,
      status: null,
    };
  }

  if (!createdRow) {
    return {
      ok: false,
      error: lastInsertError || "Could not reserve a unique URL slug. Please try again.",
      message: null,
      slug: null,
      status: null,
    };
  }

  const { error: accessErr } = await supabase
    .from("experience_access_details")
    .upsert(
      {
        experience_id: createdRow.id,
        venue_address: venueAddress,
        online_joining_url: onlineJoiningUrl,
        access_notes: accessNotes,
      },
      { onConflict: "experience_id" },
    );

  if (accessErr) {
    return {
      ok: false,
      error: accessErr.message || "Experience created, but private access details could not be saved.",
      message: null,
      slug: createdRow.slug,
      status: intent,
    };
  }

  revalidatePath("/experiences");
  revalidatePath("/experiences/host");
  revalidatePath(`/experiences/${createdRow.slug}`);

  return {
    ok: true,
    error: null,
    message: intent === "published" ? "Experience published." : "Draft saved.",
    slug: createdRow.slug,
    status: intent,
  };
}

export async function cancelExperienceByHostAction(
  experienceId: string,
  slug: string,
  reason: string,
): Promise<{ readonly ok: boolean; readonly error: string | null }> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("cancel_experience", {
    p_experience_id: experienceId,
    p_reason: reason.trim(),
  });

  if (error) {
    return { ok: false, error: error.message || "Unable to cancel experience." };
  }

  revalidatePath("/experiences");
  revalidatePath("/experiences/host");
  revalidatePath(`/experiences/${slug}`);
  revalidatePath(`/experiences/${slug}/edit`);
  return { ok: true, error: null };
}

export async function hostCancelBookingAction(
  bookingId: string,
  slug: string,
  reason: string,
): Promise<{ readonly ok: boolean; readonly error: string | null }> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("host_cancel_experience_booking", {
    p_booking_id: bookingId,
    p_reason: reason.trim(),
  });

  if (error) {
    return {
      ok: false,
      error: error.message || "Unable to cancel participant reservation.",
    };
  }

  revalidatePath("/experiences/host");
  revalidatePath("/experiences/my");
  revalidatePath(`/experiences/${slug}/edit`);
  return { ok: true, error: null };
}

export async function reserveExperienceSpotAction(
  experienceId: string,
  slug: string,
  note: string,
): Promise<{
  readonly ok: boolean;
  readonly bookingId: string | null;
  readonly error: string | null;
  readonly requiresOnboarding?: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      bookingId: null,
      error: "Please sign in to reserve a spot.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, handle")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.display_name?.trim() || !profile?.handle?.trim()) {
    return {
      ok: false,
      bookingId: null,
      error: "Complete your WIP profile before reserving a spot.",
      requiresOnboarding: true,
    };
  }

  const { data, error } = await supabase.rpc("reserve_experience_spot", {
    p_experience_id: experienceId,
    p_note: note.trim().slice(0, 500),
  });

  if (error) {
    return {
      ok: false,
      bookingId: null,
      error: error.message || "Unable to reserve a spot.",
    };
  }

  revalidatePath("/experiences");
  revalidatePath("/experiences/my");
  revalidatePath(`/experiences/${slug}`);
  revalidatePath(`/experiences/${slug}/edit`);
  return { ok: true, bookingId: data ?? null, error: null };
}

export async function cancelOwnBookingAction(
  bookingId: string,
  slug: string,
): Promise<{ readonly ok: boolean; readonly error: string | null }> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Please sign in to cancel your reservation." };
  }

  const { error } = await supabase.rpc("cancel_experience_booking", {
    p_booking_id: bookingId,
  });

  if (error) {
    return {
      ok: false,
      error: error.message || "Unable to cancel your reservation.",
    };
  }

  revalidatePath("/experiences");
  revalidatePath("/experiences/my");
  if (slug) {
    revalidatePath(`/experiences/${slug}`);
    revalidatePath(`/experiences/${slug}/edit`);
  }
  return { ok: true, error: null };
}

export async function reportExperienceAction(
  experienceId: string,
  reason: string,
  details: string,
): Promise<{ readonly ok: boolean; readonly error: string | null }> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Please sign in to report an experience." };
  }

  const cleanReason = reason.trim();
  if (!isValidExperienceReportReason(cleanReason)) {
    return { ok: false, error: "Please select a valid report reason." };
  }

  const cleanDetails = details.trim().slice(0, 2000);

  const { data: existingReport } = await supabase
    .from("reports")
    .select("id")
    .eq("reporter_id", user.id)
    .eq("target_kind", "experience")
    .eq("target_id", experienceId)
    .eq("status", "open")
    .limit(1)
    .maybeSingle();

  if (existingReport?.id) {
    return {
      ok: false,
      error: "You already have an open report for this experience.",
    };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_kind: "experience",
    target_id: experienceId,
    reason: cleanReason,
    details: cleanDetails,
  });

  if (error) {
    return { ok: false, error: error.message || "Unable to submit report." };
  }

  return { ok: true, error: null };
}
