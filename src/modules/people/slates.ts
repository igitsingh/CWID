import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import {
  extractImdbSourceLabel,
  type LiveCreditRecord,
} from "@/modules/projects/queries";
import type { ProjectMedium, ProjectRecord } from "@/modules/projects";
import type { PersonProfile } from "./types";

export interface SlateCreditItem {
  readonly id: string;
  readonly projectId: string;
  readonly creditId: string;
  readonly customNote: string;
  readonly displayOrder: number;
  readonly credit: LiveCreditRecord;
  readonly project: ProjectRecord;
}

export interface ProfileSlateRecord {
  readonly id: string;
  readonly ownerId: string;
  readonly slug: string;
  readonly title: string;
  readonly focusLabel: string;
  readonly pitchNote: string;
  readonly shareMode: "unlisted" | "public";
  readonly isActive: boolean;
  readonly items: readonly SlateCreditItem[];
}

export interface SlateDetailDataset {
  readonly person: Pick<
    PersonProfile,
    | "id"
    | "handle"
    | "displayName"
    | "headline"
    | "primaryDiscipline"
    | "locationLabel"
    | "availability"
    | "avatarUrl"
  >;
  readonly slate: ProfileSlateRecord;
}

const DEFAULT_AVATAR = "/media/people/sachin-singh.png";
const DEFAULT_PROJECT_ARTWORK = "/media/projects/kiln-and-harbour.jpg";

/**
 * Fetches ONLY `public` + active WIP Slates for a public `/people/[handle]` profile.
 * `unlisted` slates remain hidden from directory and profile tabs and require the direct slug URL.
 */
export async function getPublicListedSlatesForOwner(
  ownerId: string,
  ownerHandle: string,
  ownerDisplayName: string,
): Promise<readonly ProfileSlateRecord[]> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) return [];

  try {
    const { data: slates, error } = await supabase
      .from("profile_slates")
      .select("id, owner_id, slug, title, focus_label, pitch_note, share_mode, is_active, display_order")
      .eq("owner_id", ownerId)
      .eq("share_mode", "public")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !slates || slates.length === 0) return [];

    return hydrateSlates(supabase, slates, ownerHandle, ownerDisplayName);
  } catch {
    return [];
  }
}

/**
 * Fetches a single active Slate (either `public` or `unlisted`) via `/people/[handle]/slates/[slug]`.
 */
export async function getPublicSlateByHandleAndSlug(
  handle: string,
  slateSlug: string,
): Promise<SlateDetailDataset | null> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) return null;

  try {
    const { data: profileRow, error: profError } = await supabase
      .from("profiles")
      .select("id, handle, display_name, headline, availability, avatar_storage_path")
      .eq("handle", handle)
      .eq("visibility", "public")
      .maybeSingle();

    if (profError || !profileRow) return null;

    const { data: slateRow, error: slateError } = await supabase
      .from("profile_slates")
      .select("id, owner_id, slug, title, focus_label, pitch_note, share_mode, is_active, display_order")
      .eq("owner_id", profileRow.id)
      .eq("slug", slateSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (slateError || !slateRow) return null;

    const [rolesRes, locsRes, hydrated] = await Promise.all([
      supabase
        .from("profile_roles")
        .select("is_primary, professional_roles(name)")
        .eq("profile_id", profileRow.id)
        .order("display_order", { ascending: true }),
      supabase
        .from("profile_locations")
        .select("label, is_primary")
        .eq("profile_id", profileRow.id),
      hydrateSlates(
        supabase,
        [slateRow],
        profileRow.handle,
        profileRow.display_name,
      ),
    ]);

    const slate = hydrated[0];
    if (!slate) return null;

    const primaryRoleRel = (rolesRes.data ?? []).find((r) => r.is_primary)?.professional_roles ??
      (rolesRes.data ?? [])[0]?.professional_roles;
    const roleCandidate = Array.isArray(primaryRoleRel) ? primaryRoleRel[0] : primaryRoleRel;
    const primaryDiscipline =
      roleCandidate && typeof roleCandidate === "object" && "name" in roleCandidate
        ? String((roleCandidate as { name: unknown }).name)
        : "Creative Practitioner";

    const primaryLoc =
      (locsRes.data ?? []).find((l) => l.is_primary)?.label ??
      (locsRes.data ?? [])[0]?.label ??
      "India";

    return {
      person: {
        id: profileRow.id,
        handle: profileRow.handle,
        displayName: profileRow.display_name,
        headline: profileRow.headline,
        primaryDiscipline,
        locationLabel: primaryLoc,
        availability: profileRow.availability,
        avatarUrl: resolvePublicMediaUrl(
          profileRow.avatar_storage_path,
          "profile-avatars",
          DEFAULT_AVATAR,
        ),
      },
      slate,
    };
  } catch {
    return null;
  }
}

async function hydrateSlates(
  supabase: NonNullable<ReturnType<typeof createSupabasePublicServerClient>>,
  slates: readonly {
    id: string;
    owner_id: string;
    slug: string;
    title: string;
    focus_label: string;
    pitch_note: string;
    share_mode: "unlisted" | "public";
    is_active: boolean;
  }[],
  ownerHandle: string,
  ownerDisplayName: string,
): Promise<readonly ProfileSlateRecord[]> {
  const slateIds = slates.map((s) => s.id);
  const { data: itemsRes } = await supabase
    .from("profile_slate_items")
    .select("id, slate_id, project_id, credit_id, custom_note, display_order")
    .in("slate_id", slateIds)
    .order("display_order", { ascending: true });

  const itemRows = itemsRes ?? [];
  const creditIds = Array.from(new Set(itemRows.map((i) => i.credit_id)));
  const projectIds = Array.from(new Set(itemRows.map((i) => i.project_id)));

  const [creditsRes, projectsRes, linksRes, catsRes] = await Promise.all([
    creditIds.length > 0
      ? supabase
          .from("public_project_credits")
          .select(
            "id, project_id, contributor_id, role_title, department, contribution_note, status, is_displayable_as_confirmed, visibility",
          )
          .in("id", creditIds)
      : Promise.resolve({ data: [] }),
    projectIds.length > 0
      ? supabase
          .from("projects")
          .select(
            "id, slug, title, category_id, release_year, release_status, visibility, logline, description, runtime_or_format, artwork_storage_path",
          )
          .in("id", projectIds)
          .eq("visibility", "public")
          .is("deleted_at", null)
      : Promise.resolve({ data: [] }),
    projectIds.length > 0
      ? supabase
          .from("project_links")
          .select("project_id, label")
          .in("project_id", projectIds)
      : Promise.resolve({ data: [] }),
    supabase.from("project_categories").select("id, slug"),
  ]);

  const catSlugById = new Map((catsRes.data ?? []).map((c) => [c.id, c.slug]));
  const imdbProjects = new Set(
    (linksRes.data ?? [])
      .filter((l) => l.label.toLowerCase().includes("imdb"))
      .map((l) => l.project_id),
  );

  const projectById = new Map<string, ProjectRecord>();
  for (const p of projectsRes.data ?? []) {
    projectById.set(p.id, {
      id: p.id,
      slug: p.slug,
      title: p.title,
      medium: (catSlugById.get(p.category_id) ?? "other") as ProjectMedium,
      releaseYear: p.release_year,
      releaseStatus: p.release_status,
      visibility: p.visibility,
      logline: p.logline,
      description: p.description,
      artworkUrl: resolvePublicMediaUrl(
        p.artwork_storage_path,
        "project-artwork",
        DEFAULT_PROJECT_ARTWORK,
      ),
      runtimeOrFormat: p.runtime_or_format,
      commissioningOrganisationId: null,
      productionOrganisationId: null,
      associatedOrganisationIds: [],
    });
  }

  const creditById = new Map<string, LiveCreditRecord>();
  for (const c of creditsRes.data ?? []) {
    const sourceLabel = extractImdbSourceLabel(
      c.contribution_note,
      imdbProjects.has(c.project_id),
    );
    creditById.set(c.id, {
      id: c.id,
      projectId: c.project_id,
      contributorId: c.contributor_id ?? c.id,
      contributorHandle: ownerHandle,
      contributorName: ownerDisplayName,
      roleTitle: c.role_title,
      department: c.department,
      contributionNote: c.contribution_note,
      acceptanceState:
        c.status === "accepted" || c.status === "confirmed"
          ? "accepted"
          : c.status === "disputed"
            ? "disputed"
            : "proposed",
      confirmationState: c.is_displayable_as_confirmed
        ? "confirmed"
        : c.status === "claimed"
          ? "self_attested"
          : "accepted",
      dbStatus: c.status,
      isDisplayableAsConfirmed: Boolean(c.is_displayable_as_confirmed),
      sourceLabel,
      visibility: c.visibility,
      compensation: { disclosed: false },
      isDemo: false,
    });
  }

  return slates.map((slate) => {
    const items: SlateCreditItem[] = itemRows
      .filter((row) => row.slate_id === slate.id)
      .map((row) => {
        const credit = creditById.get(row.credit_id);
        const project = projectById.get(row.project_id);
        if (!credit || !project) return null;
        return {
          id: row.id,
          projectId: row.project_id,
          creditId: row.credit_id,
          customNote: row.custom_note,
          displayOrder: row.display_order,
          credit,
          project,
        };
      })
      .filter((item): item is SlateCreditItem => item !== null);

    return {
      id: slate.id,
      ownerId: slate.owner_id,
      slug: slate.slug,
      title: slate.title,
      focusLabel: slate.focus_label,
      pitchNote: slate.pitch_note,
      shareMode: slate.share_mode,
      isActive: slate.is_active,
      items,
    };
  });
}
