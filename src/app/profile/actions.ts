"use server";

import { revalidatePath } from "next/cache";
import type { ParsedImdbCredit } from "@/app/api/connectors/imdb/route";
import { getPublicEnvConfig } from "@/lib/env";
import type { AvailabilityStatus, Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const VALID_AVAILABILITIES: ReadonlySet<AvailabilityStatus> = new Set([
  "open_to_work",
  "selective",
  "booked",
  "unspecified",
]);

const VALID_MEDIA: ReadonlySet<string> = new Set([
  "film",
  "documentary",
  "advertisement",
  "brand_film",
  "digital_series",
  "youtube_production",
  "podcast",
  "photography_campaign",
  "publication",
  "other",
]);

const VALID_RELEASE_STATUSES: ReadonlySet<
  Database["public"]["Enums"]["project_release_status"]
> = new Set(["in_production", "post_production", "released", "archived"]);

const VALID_PROJECT_VISIBILITIES: ReadonlySet<
  Database["public"]["Enums"]["project_visibility"]
> = new Set(["public", "unlisted", "confidential"]);

const VALID_CREDIT_VISIBILITIES: ReadonlySet<
  Database["public"]["Enums"]["visibility_level"]
> = new Set(["public", "network_only", "private"]);

export interface UpdateProfileState {
  readonly error: string | null;
  readonly saved: boolean;
}

export interface CreateProjectCreditState {
  readonly error: string | null;
  readonly saved: boolean;
  readonly projectSlug?: string;
}

export interface ActionSaveState {
  readonly error: string | null;
  readonly saved: boolean;
}

function toValidProjectSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 68)
    .replace(/-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 6);
  const candidate = base.length >= 3 ? `${base}-${suffix}` : `wip-project-${suffix}`;
  return candidate.replace(/[^a-z0-9-]/g, "").slice(0, 80);
}

function revalidateWipSurfacePaths(projectSlug?: string) {
  revalidatePath("/profile");
  revalidatePath("/settings/profile");
  revalidatePath("/settings/usage");
  revalidatePath("/people");
  revalidatePath("/projects");
  if (projectSlug) {
    revalidatePath(`/projects/${projectSlug}`);
  }
  revalidatePath("/search");
  revalidatePath("/");
  revalidatePath("/", "layout");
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

  revalidateWipSurfacePaths();
  return { error: null, saved: true };
}

export async function createProjectWithCreditAction(
  _prevState: CreateProjectCreditState,
  formData: FormData,
): Promise<CreateProjectCreditState> {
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
    return { error: "Please sign in to publish a project credit.", saved: false };
  }

  const title = String(formData.get("title") ?? "").trim();
  const rawMedium = String(formData.get("medium") ?? "film").trim();
  const medium = VALID_MEDIA.has(rawMedium) ? rawMedium : "other";
  const releaseYear = Number.parseInt(String(formData.get("releaseYear") ?? ""), 10);
  const roleTitle = String(formData.get("roleTitle") ?? "").trim();
  const department = String(formData.get("department") ?? "Editorial").trim();
  const logline = String(formData.get("logline") ?? "").trim();
  const contributionNote = String(formData.get("contributionNote") ?? "").trim();
  const runtimeOrFormat = String(formData.get("runtimeOrFormat") ?? "").trim();
  const linkUrl = String(formData.get("externalUrl") ?? "").trim();

  if (title.length < 2 || title.length > 180) {
    return { error: "Project title must be between 2 and 180 characters.", saved: false };
  }
  if (!Number.isInteger(releaseYear) || releaseYear < 1950 || releaseYear > 2100) {
    return { error: "Enter a valid release year (1950–2100).", saved: false };
  }
  if (roleTitle.length < 2 || roleTitle.length > 140) {
    return { error: "Your credit role must be between 2 and 140 characters.", saved: false };
  }
  if (department.length < 2 || department.length > 100) {
    return { error: "Department must be between 2 and 100 characters.", saved: false };
  }
  if (linkUrl && !/^https?:\/\//i.test(linkUrl)) {
    return { error: "External link must start with https:// or http://.", saved: false };
  }

  const { data: categoryRow, error: catError } = await supabase
    .from("project_categories")
    .select("id")
    .eq("slug", medium)
    .maybeSingle();

  if (catError || !categoryRow) {
    return { error: "Project category lookup failed.", saved: false };
  }

  const slug = toValidProjectSlug(title);
  const { data: insertedProject, error: projectError } = await supabase
    .from("projects")
    .insert({
      slug,
      title,
      category_id: categoryRow.id,
      release_year: releaseYear,
      release_status: "released",
      visibility: "public",
      logline: logline || `${title} (${releaseYear})`,
      description: logline || contributionNote || `${title} (${releaseYear})`,
      runtime_or_format: runtimeOrFormat,
      created_by: user.id,
    })
    .select("id, slug")
    .single();

  if (projectError || !insertedProject) {
    return { error: projectError?.message ?? "Could not create project.", saved: false };
  }

  const { error: creditError } = await supabase.from("project_credits").insert({
    project_id: insertedProject.id,
    contributor_id: user.id,
    proposed_by: user.id,
    role_title: roleTitle,
    department,
    contribution_note: contributionNote,
    status: "accepted",
    visibility: "public",
  });

  if (creditError) {
    return { error: creditError.message, saved: false };
  }

  if (linkUrl) {
    await supabase.from("project_links").insert({
      project_id: insertedProject.id,
      label: "Watch / Reference",
      url: linkUrl,
      visibility: "public",
    });
  }

  revalidateWipSurfacePaths();
  return { error: null, saved: true, projectSlug: insertedProject.slug };
}

export async function importImdbCreditsToSupabaseAction(
  credits: readonly ParsedImdbCredit[],
): Promise<{ readonly error: string | null; readonly importedCount: number }> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured.", importedCount: 0 };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Sign in to save IMDb credits to your WIP profile.", importedCount: 0 };
  }

  const { data: filmCat } = await supabase
    .from("project_categories")
    .select("id")
    .eq("slug", "film")
    .maybeSingle();

  if (!filmCat) {
    return { error: "Project categories are not seeded yet.", importedCount: 0 };
  }

  let importedCount = 0;
  for (const item of credits.slice(0, 20)) {
    const cleanTitle = item.title.trim();
    const cleanRole = item.role.trim() || "Credited Contributor";
    if (cleanTitle.length < 2) continue;

    const parsedYear = Number.parseInt(item.year, 10);
    const releaseYear =
      Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
        ? parsedYear
        : new Date().getFullYear();

    const slug = toValidProjectSlug(cleanTitle);
    const safeUrl = /^https:\/\/(www\.|m\.)?imdb\.com\//i.test(item.imdbUrl)
      ? item.imdbUrl
      : "https://www.imdb.com/";

    const { data: proj, error: projErr } = await supabase
      .from("projects")
      .insert({
        slug,
        title: cleanTitle,
        category_id: filmCat.id,
        release_year: releaseYear,
        release_status: "released",
        visibility: "public",
        logline: `Credited on IMDb (${releaseYear}) · ${cleanRole}`,
        description: `Imported from IMDb profile (${safeUrl}) by contributor.`,
        runtime_or_format: "IMDb Credit Import",
        created_by: user.id,
      })
      .select("id")
      .single();

    if (projErr || !proj) continue;

    const { error: credErr } = await supabase.from("project_credits").insert({
      project_id: proj.id,
      contributor_id: user.id,
      proposed_by: user.id,
      role_title: cleanRole,
      department: "Production",
      contribution_note: `Imported from IMDb profile (${safeUrl})`,
      status: "claimed" satisfies Database["public"]["Enums"]["credit_status"],
      visibility: "public",
    });

    if (credErr) continue;

    await supabase.from("project_links").insert({
      project_id: proj.id,
      label: "IMDb Profile Reference",
      url: safeUrl,
      visibility: "public",
    });

    importedCount += 1;
  }

  revalidateWipSurfacePaths();
  return { error: null, importedCount };
}

export async function withdrawSelfCreditAction(
  creditId: string,
): Promise<{ readonly error: string | null }> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in first." };
  }

  const { error } = await supabase
    .from("project_credits")
    .update({ status: "withdrawn" })
    .eq("id", creditId)
    .eq("contributor_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidateWipSurfacePaths();
  return { error: null };
}

export async function updateProjectAction(
  _prevState: ActionSaveState,
  formData: FormData,
): Promise<ActionSaveState> {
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
    return { error: "Please sign in to edit this project.", saved: false };
  }

  const projectId = String(formData.get("projectId") ?? "").trim();
  const projectSlug = String(formData.get("projectSlug") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const rawMedium = String(formData.get("medium") ?? "other").trim();
  const medium = VALID_MEDIA.has(rawMedium) ? rawMedium : "other";
  const releaseYear = Number.parseInt(String(formData.get("releaseYear") ?? ""), 10);
  const rawStatus = String(
    formData.get("releaseStatus") ?? "released",
  ) as Database["public"]["Enums"]["project_release_status"];
  const releaseStatus = VALID_RELEASE_STATUSES.has(rawStatus) ? rawStatus : "released";
  const rawVisibility = String(
    formData.get("visibility") ?? "public",
  ) as Database["public"]["Enums"]["project_visibility"];
  const visibility = VALID_PROJECT_VISIBILITIES.has(rawVisibility)
    ? rawVisibility
    : "public";
  const logline = String(formData.get("logline") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const runtimeOrFormat = String(formData.get("runtimeOrFormat") ?? "").trim();
  const externalUrl = String(formData.get("externalUrl") ?? "").trim();
  const externalLabel = String(formData.get("externalLabel") ?? "").trim() || "Project Link";

  if (!projectId) {
    return { error: "Project identifier is missing.", saved: false };
  }
  if (title.length < 1 || title.length > 200) {
    return { error: "Title must be between 1 and 200 characters.", saved: false };
  }
  if (!Number.isInteger(releaseYear) || releaseYear < 1900 || releaseYear > 2100) {
    return { error: "Release year must be between 1900 and 2100.", saved: false };
  }
  if (logline.length > 500) {
    return { error: "Headline/logline cannot exceed 500 characters.", saved: false };
  }
  if (description.length > 5000) {
    return { error: "Subheadline/description cannot exceed 5000 characters.", saved: false };
  }
  if (runtimeOrFormat.length > 120) {
    return { error: "Format label cannot exceed 120 characters.", saved: false };
  }
  if (externalUrl && !/^https?:\/\//i.test(externalUrl)) {
    return { error: "Project link must start with https:// or http://.", saved: false };
  }

  const { data: categoryRow, error: catError } = await supabase
    .from("project_categories")
    .select("id")
    .eq("slug", medium)
    .maybeSingle();

  if (catError || !categoryRow) {
    return { error: "Could not resolve project category.", saved: false };
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from("projects")
    .update({
      title,
      category_id: categoryRow.id,
      release_year: releaseYear,
      release_status: releaseStatus,
      visibility,
      logline,
      description,
      runtime_or_format: runtimeOrFormat,
    })
    .eq("id", projectId)
    .select("id, slug");

  if (updateError) {
    return { error: updateError.message, saved: false };
  }
  if (!updatedRows || updatedRows.length === 0) {
    return {
      error: "Only the project creator or confirmed project manager can update this project.",
      saved: false,
    };
  }

  if (externalUrl) {
    const { data: existingLinks } = await supabase
      .from("project_links")
      .select("id")
      .eq("project_id", projectId)
      .order("display_order", { ascending: true })
      .limit(1);

    const firstLink = existingLinks?.[0];
    if (firstLink) {
      await supabase
        .from("project_links")
        .update({ label: externalLabel, url: externalUrl })
        .eq("id", firstLink.id);
    } else {
      await supabase.from("project_links").insert({
        project_id: projectId,
        label: externalLabel,
        url: externalUrl,
        visibility: "public",
      });
    }
  }

  revalidateWipSurfacePaths(updatedRows[0]?.slug ?? projectSlug);
  return { error: null, saved: true };
}

const VALID_PAYOUT_ARRANGEMENTS: ReadonlySet<
  Database["public"]["Enums"]["compensation_arrangement"]
> = new Set([
  "paid_commission",
  "salaried_staff",
  "revenue_share",
  "pro_bono_collaborative",
  "undisclosed",
]);

const VALID_CURRENCIES: ReadonlySet<string> = new Set([
  "INR",
  "USD",
  "GBP",
  "EUR",
  "AED",
  "SGD",
  "AUD",
  "CAD",
]);

export async function updateSelfCreditAction(
  _prevState: ActionSaveState,
  formData: FormData,
): Promise<ActionSaveState> {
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
    return { error: "Please sign in to edit your credit.", saved: false };
  }

  const creditId = String(formData.get("creditId") ?? "").trim();
  const projectSlug = String(formData.get("projectSlug") ?? "").trim();
  const roleTitle = String(formData.get("roleTitle") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const contributionNote = String(formData.get("contributionNote") ?? "").trim();
  const rawVisibility = String(
    formData.get("visibility") ?? "public",
  ) as Database["public"]["Enums"]["visibility_level"];
  const visibility = VALID_CREDIT_VISIBILITIES.has(rawVisibility)
    ? rawVisibility
    : "public";

  const rawArrangement = String(
    formData.get("payoutArrangement") ?? "undisclosed",
  ) as Database["public"]["Enums"]["compensation_arrangement"];
  let arrangement = VALID_PAYOUT_ARRANGEMENTS.has(rawArrangement)
    ? rawArrangement
    : "undisclosed";
  const rawCurrency = String(formData.get("payoutCurrency") ?? "INR")
    .trim()
    .toUpperCase();
  const currencyCode = VALID_CURRENCIES.has(rawCurrency) ? rawCurrency : "INR";
  const rawAmount = String(formData.get("payoutAmount") ?? "").trim();
  const rateUnit = String(formData.get("payoutRateUnit") ?? "").trim().slice(0, 40);
  const rawPayoutVisibility = String(
    formData.get("payoutVisibility") ?? "private",
  ) as Database["public"]["Enums"]["visibility_level"];
  const payoutVisibility = VALID_CREDIT_VISIBILITIES.has(rawPayoutVisibility)
    ? rawPayoutVisibility
    : "private";
  const payoutPrivateNote = String(formData.get("payoutPrivateNote") ?? "")
    .trim()
    .slice(0, 1000);

  let amountCents: number | null = null;
  if (rawAmount !== "") {
    const parsedAmount = Number(rawAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0 || parsedAmount > 1_000_000_000) {
      return {
        error: "Payout amount must be a valid non-negative number.",
        saved: false,
      };
    }
    amountCents = Math.round(parsedAmount * 100);
    if (arrangement === "undisclosed") {
      arrangement = "paid_commission";
    }
  }

  if (!creditId) {
    return { error: "Credit identifier is missing.", saved: false };
  }
  if (roleTitle.length < 2 || roleTitle.length > 140) {
    return { error: "Role title must be between 2 and 140 characters.", saved: false };
  }
  if (department.length < 2 || department.length > 100) {
    return { error: "Department must be between 2 and 100 characters.", saved: false };
  }
  if (contributionNote.length > 2000) {
    return { error: "Contribution note cannot exceed 2000 characters.", saved: false };
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from("project_credits")
    .update({
      role_title: roleTitle,
      department,
      contribution_note: contributionNote,
      visibility,
    })
    .eq("id", creditId)
    .eq("contributor_id", user.id)
    .select("id");

  if (updateError) {
    return { error: updateError.message, saved: false };
  }
  if (!updatedRows || updatedRows.length === 0) {
    return {
      error: "You can only edit credits belonging to your own WIP profile.",
      saved: false,
    };
  }

  if (formData.has("payoutArrangement") || formData.has("payoutAmount")) {
    const isDisclosed = payoutVisibility !== "private" && arrangement !== "undisclosed";
    const { error: compError } = await supabase
      .from("credit_compensation")
      .upsert(
        {
          credit_id: creditId,
          contributor_id: user.id,
          arrangement,
          currency_code: amountCents !== null ? currencyCode : null,
          amount_min_cents: amountCents,
          amount_max_cents: amountCents,
          rate_unit: rateUnit,
          visibility: payoutVisibility,
          is_disclosed: isDisclosed,
          private_note: payoutPrivateNote,
        },
        { onConflict: "credit_id" },
      );

    if (compError) {
      return { error: compError.message, saved: false };
    }
  }

  revalidateWipSurfacePaths(projectSlug || undefined);
  return { error: null, saved: true };
}

export async function proposeProjectCreditAction(
  _prevState: ActionSaveState,
  formData: FormData,
): Promise<ActionSaveState> {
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
    return { error: "Please sign in to propose or claim a credit.", saved: false };
  }

  const projectId = String(formData.get("projectId") ?? "").trim();
  const projectSlug = String(formData.get("projectSlug") ?? "").trim();
  const mode = String(formData.get("mode") ?? "claim").trim();
  const contributorName = String(formData.get("contributorName") ?? "").trim();
  const roleTitle = String(formData.get("roleTitle") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const noteInput = String(formData.get("contributionNote") ?? "").trim();

  if (!projectId) {
    return { error: "Project identifier is missing.", saved: false };
  }
  if (roleTitle.length < 2 || roleTitle.length > 140) {
    return { error: "Role title must be between 2 and 140 characters.", saved: false };
  }
  if (department.length < 2 || department.length > 100) {
    return { error: "Department must be between 2 and 100 characters.", saved: false };
  }

  if (mode === "manager") {
    if (contributorName.length < 2) {
      return {
        error: "Enter the collaborator's name (at least 2 characters).",
        saved: false,
      };
    }
    const formattedNote = noteInput
      ? `Credited collaborator: ${contributorName} — ${noteInput}`
      : `Credited collaborator: ${contributorName}`;

    const { error } = await supabase.from("project_credits").insert({
      project_id: projectId,
      contributor_id: null,
      proposed_by: user.id,
      role_title: roleTitle,
      department,
      contribution_note: formattedNote.slice(0, 2000),
      status: "proposed",
      visibility: "public",
    });

    if (error) {
      return { error: error.message, saved: false };
    }
  } else {
    const { error } = await supabase.from("project_credits").insert({
      project_id: projectId,
      contributor_id: user.id,
      proposed_by: user.id,
      role_title: roleTitle,
      department,
      contribution_note: noteInput.slice(0, 2000),
      status: "claimed",
      visibility: "public",
    });

    if (error) {
      return { error: error.message, saved: false };
    }
  }

  revalidateWipSurfacePaths(projectSlug || undefined);
  return { error: null, saved: true };
}

export interface SlateSaveState {
  readonly error: string | null;
  readonly saved: boolean;
  readonly slateSlug?: string;
}

function toValidSlateSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return base.length >= 3 ? base : `slate-${Math.random().toString(36).slice(2, 6)}`;
}

export async function saveSlateAction(
  _prevState: SlateSaveState,
  formData: FormData,
): Promise<SlateSaveState> {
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
    return { error: "Please sign in to create or edit a WIP Slate.", saved: false };
  }

  const slateId = String(formData.get("slateId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const focusLabel = String(formData.get("focusLabel") ?? "").trim();
  const pitchNote = String(formData.get("pitchNote") ?? "").trim();
  const shareMode =
    String(formData.get("shareMode") ?? "unlisted").trim() === "public"
      ? "public"
      : "unlisted";
  const isActive = formData.get("isActive") !== "false";

  const selectedEntriesRaw = formData.getAll("selectedCredit").map((v) => String(v));
  const selectedPairs = selectedEntriesRaw
    .map((entry) => {
      const [creditId, projectId] = entry.split("::");
      return creditId && projectId ? { creditId, projectId } : null;
    })
    .filter((pair): pair is { creditId: string; projectId: string } => pair !== null);

  if (title.length < 2 || title.length > 140) {
    return { error: "Slate title must be between 2 and 140 characters.", saved: false };
  }
  if (focusLabel.length > 120) {
    return { error: "Focus label cannot exceed 120 characters.", saved: false };
  }
  if (pitchNote.length > 1200) {
    return { error: "Pitch note cannot exceed 1200 characters.", saved: false };
  }
  if (selectedPairs.length === 0) {
    return { error: "Select at least one of your credits to include in this Slate.", saved: false };
  }

  const slug = toValidSlateSlug(rawSlug || title);
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("handle")
    .eq("id", user.id)
    .maybeSingle();

  let targetSlateId = slateId;

  if (targetSlateId) {
    const { data: updated, error: updErr } = await supabase
      .from("profile_slates")
      .update({
        title,
        slug,
        focus_label: focusLabel,
        pitch_note: pitchNote,
        share_mode: shareMode,
        is_active: isActive,
      })
      .eq("id", targetSlateId)
      .eq("owner_id", user.id)
      .select("id")
      .maybeSingle();

    if (updErr || !updated) {
      return {
        error: updErr?.message ?? "Could not update Slate.",
        saved: false,
      };
    }

    await supabase
      .from("profile_slate_items")
      .delete()
      .eq("slate_id", targetSlateId)
      .eq("owner_id", user.id);
  } else {
    const { data: inserted, error: insErr } = await supabase
      .from("profile_slates")
      .insert({
        owner_id: user.id,
        slug,
        title,
        focus_label: focusLabel,
        pitch_note: pitchNote,
        share_mode: shareMode,
        is_active: isActive,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      return {
        error: insErr?.message ?? "Could not create Slate.",
        saved: false,
      };
    }
    targetSlateId = inserted.id;
  }

  const itemRows = selectedPairs.map((pair, idx) => ({
    slate_id: targetSlateId,
    owner_id: user.id,
    project_id: pair.projectId,
    credit_id: pair.creditId,
    custom_note: String(formData.get(`note_${pair.creditId}`) ?? "").trim().slice(0, 1000),
    display_order: idx,
  }));

  const { error: itemsErr } = await supabase
    .from("profile_slate_items")
    .insert(itemRows);

  if (itemsErr) {
    return { error: itemsErr.message, saved: false };
  }

  revalidateWipSurfacePaths();
  if (profileRow?.handle) {
    revalidatePath(`/people/${profileRow.handle}`);
    revalidatePath(`/people/${profileRow.handle}/slates/${slug}`);
  }

  return { error: null, saved: true, slateSlug: slug };
}

export async function deleteSlateAction(
  slateId: string,
): Promise<{ readonly error: string | null }> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in first." };
  }

  const { error } = await supabase
    .from("profile_slates")
    .delete()
    .eq("id", slateId)
    .eq("owner_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidateWipSurfacePaths();
  return { error: null };
}
