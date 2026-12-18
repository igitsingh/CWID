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

export interface UpdateProfileState {
  readonly error: string | null;
  readonly saved: boolean;
}

export interface CreateProjectCreditState {
  readonly error: string | null;
  readonly saved: boolean;
  readonly projectSlug?: string;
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

function revalidateWipSurfacePaths() {
  revalidatePath("/profile");
  revalidatePath("/people");
  revalidatePath("/projects");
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
