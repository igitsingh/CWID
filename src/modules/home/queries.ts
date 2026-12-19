import type { User } from "@supabase/supabase-js";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicOpportunitiesDirectory } from "@/modules/opportunities/queries";
import { getPublicPeopleDirectory } from "@/modules/people/queries";
import {
  extractImdbSourceLabel,
  getPublicProjectsDirectory,
  type LiveCreditRecord,
} from "@/modules/projects/queries";
import type { ProjectMedium, ProjectRecord } from "@/modules/projects";
import type {
  HomeAttentionItem,
  HomeOwnProfileSummary,
  HomeOwnProjectSummary,
  HomeSlateSummary,
  SignedInHomeDataset,
} from "./types";

const DEFAULT_PROJECT_ARTWORK = "/media/projects/kiln-and-harbour.jpg";

/**
 * Loads the authenticated user's personal WIP homepage data strictly scoped to `user.id`,
 * alongside public discovery listings for people, projects, and opportunities.
 */
export async function getSignedInHomeWorkspace(
  user: User,
): Promise<SignedInHomeDataset> {
  const supabase = await createSupabaseServerClient();
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fallbackDisplayName =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    user.email?.split("@")[0] ||
    "WIP Member";

  const [
    profileRes,
    rolesRes,
    slatesRes,
    ownProjectsRes,
    categoriesRes,
    creditsRes,
    invitationsRes,
    notificationsRes,
    peopleDir,
    projectsDir,
    opportunitiesDir,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, handle, display_name, headline, availability, avatar_storage_path")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("profile_roles")
      .select("is_primary, professional_roles(name)")
      .eq("profile_id", user.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("profile_slates")
      .select("id, slug, title, focus_label, share_mode, is_active, updated_at")
      .eq("owner_id", user.id)
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(4),
    supabase
      .from("projects")
      .select(
        "id, slug, title, category_id, release_year, release_status, visibility, logline, description, artwork_storage_path, runtime_or_format, created_by, updated_at",
      )
      .eq("created_by", user.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(12),
    supabase.from("project_categories").select("id, slug"),
    supabase
      .from("project_credits")
      .select(
        "id, project_id, role_title, department, contribution_note, status, visibility, updated_at",
      )
      .eq("contributor_id", user.id)
      .neq("status", "withdrawn")
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("project_invitations")
      .select("id, project_id, role_title, department, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("notifications")
      .select("id, category, title, detail, target_kind, target_id, created_at")
      .eq("recipient_id", user.id)
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(5),
    getPublicPeopleDirectory(),
    getPublicProjectsDirectory(),
    getPublicOpportunitiesDirectory(),
  ]);

  const roleRows = rolesRes.error ? [] : rolesRes.data ?? [];
  const primaryRoleRow = roleRows.find((r) => r.is_primary) ?? roleRows[0];
  let primaryDiscipline = "Creative Practitioner";
  if (primaryRoleRow?.professional_roles) {
    const rel = Array.isArray(primaryRoleRow.professional_roles)
      ? primaryRoleRow.professional_roles[0]
      : primaryRoleRow.professional_roles;
    if (rel && typeof rel === "object" && "name" in rel) {
      primaryDiscipline = String((rel as { name: unknown }).name);
    }
  }

  const profileRow = profileRes.data ?? null;
  const fallbackAvatar =
    profileRow?.handle === "isachinsingh" ? "/media/people/sachin-singh.png" : "";
  const resolvedAvatar = profileRow
    ? resolvePublicMediaUrl(
        profileRow.avatar_storage_path,
        "profile-avatars",
        fallbackAvatar,
      ) || null
    : null;

  const profile: HomeOwnProfileSummary | null = profileRow
    ? {
        id: profileRow.id,
        handle: profileRow.handle,
        displayName: profileRow.display_name,
        headline: profileRow.headline,
        primaryDiscipline,
        availability: profileRow.availability,
        avatarUrl: resolvedAvatar,
      }
    : null;

  const categorySlugById = new Map(
    (categoriesRes.data ?? []).map((cat) => [cat.id, cat.slug]),
  );

  const slates: HomeSlateSummary[] = (slatesRes.error ? [] : slatesRes.data ?? []).map(
    (s) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      focusLabel: s.focus_label,
      shareMode: s.share_mode === "public" ? "public" : "unlisted",
      updatedAt: s.updated_at,
    }),
  );

  const creditRows = creditsRes.error ? [] : creditsRes.data ?? [];
  const roleByProjectId = new Map<string, string>();
  for (const c of creditRows) {
    if (!roleByProjectId.has(c.project_id)) {
      roleByProjectId.set(c.project_id, c.role_title);
    }
  }

  const ownRows = ownProjectsRes.error ? [] : ownProjectsRes.data ?? [];
  const ownProjectIds = new Set(ownRows.map((p) => p.id));
  const extraCreditProjectIds = Array.from(
    new Set(creditRows.map((c) => c.project_id).filter((id) => !ownProjectIds.has(id))),
  ).slice(0, 24);

  let creditedRows: typeof ownRows = [];
  if (extraCreditProjectIds.length > 0) {
    const { data: extraProjects } = await supabase
      .from("projects")
      .select(
        "id, slug, title, category_id, release_year, release_status, visibility, logline, description, artwork_storage_path, runtime_or_format, created_by, updated_at",
      )
      .in("id", extraCreditProjectIds)
      .is("deleted_at", null);
    creditedRows = extraProjects ?? [];
  }

  const allUserProjectRows = [...ownRows, ...creditedRows];
  const projectRecordById = new Map<string, ProjectRecord>();
  for (const p of allUserProjectRows) {
    projectRecordById.set(p.id, {
      id: p.id,
      slug: p.slug,
      title: p.title,
      medium: (categorySlugById.get(p.category_id) ?? "other") as ProjectMedium,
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
      createdBy: p.created_by,
      commissioningOrganisationId: null,
      productionOrganisationId: null,
      associatedOrganisationIds: [],
    });
  }

  const slateCreditOptions: { credit: LiveCreditRecord; project: ProjectRecord }[] = creditRows
    .map((c) => {
      const proj = projectRecordById.get(c.project_id);
      if (!proj) return null;
      const sourceLabel = extractImdbSourceLabel(c.contribution_note);
      const isConfirmed = c.status === "confirmed";
      const liveCredit: LiveCreditRecord = {
        id: c.id,
        projectId: c.project_id,
        contributorId: user.id,
        contributorHandle: profile?.handle ?? "",
        contributorName: profile?.displayName ?? fallbackDisplayName,
        roleTitle: c.role_title,
        department: c.department,
        contributionNote: c.contribution_note,
        acceptanceState:
          c.status === "accepted" || c.status === "confirmed"
            ? "accepted"
            : c.status === "disputed"
              ? "disputed"
              : "proposed",
        confirmationState: isConfirmed
          ? "confirmed"
          : c.status === "claimed"
            ? "self_attested"
            : "accepted",
        dbStatus: c.status,
        isDisplayableAsConfirmed: isConfirmed,
        sourceLabel,
        visibility: c.visibility,
        compensation: { disclosed: false },
        isDemo: false,
      };
      return { credit: liveCredit, project: proj };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const combinedProjects = allUserProjectRows
    .sort((a, b) => {
      const aCustomArt = a.artwork_storage_path && a.runtime_or_format !== "IMDb Credit Import" ? 1 : 0;
      const bCustomArt = b.artwork_storage_path && b.runtime_or_format !== "IMDb Credit Import" ? 1 : 0;
      if (aCustomArt !== bCustomArt) return bCustomArt - aCustomArt;
      return b.release_year - a.release_year;
    })
    .slice(0, 4);

  const ownProjects: HomeOwnProjectSummary[] = combinedProjects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    medium: (categorySlugById.get(p.category_id) ?? "other") as ProjectMedium,
    releaseYear: p.release_year,
    releaseStatus: p.release_status,
    visibility: p.visibility,
    artworkUrl: resolvePublicMediaUrl(
      p.artwork_storage_path,
      "project-artwork",
      DEFAULT_PROJECT_ARTWORK,
    ),
    roleTitle: roleByProjectId.get(p.id) ?? null,
    updatedAt: p.updated_at,
  }));

  const proposedCredits = creditRows.filter((c) => c.status === "proposed");
  const invitationRows = invitationsRes.error ? [] : invitationsRes.data ?? [];
  const notificationRows = notificationsRes.error ? [] : notificationsRes.data ?? [];

  const attentionProjectIds = Array.from(
    new Set([
      ...proposedCredits.map((c) => c.project_id),
      ...invitationRows.map((i) => i.project_id),
    ]),
  );

  const attentionProjectById = new Map<string, { slug: string; title: string }>();
  if (attentionProjectIds.length > 0) {
    const { data: attnProjects } = await supabase
      .from("projects")
      .select("id, slug, title")
      .in("id", attentionProjectIds);
    for (const p of attnProjects ?? []) {
      attentionProjectById.set(p.id, { slug: p.slug, title: p.title });
    }
  }

  const attentionItems: HomeAttentionItem[] = [
    ...invitationRows.map((inv) => {
      const proj = attentionProjectById.get(inv.project_id);
      return {
        id: `inv-${inv.id}`,
        kind: "invitation" as const,
        title: `Project invitation · ${inv.role_title}`,
        detail: proj
          ? `${proj.title} (${inv.department})`
          : `Role in ${inv.department}`,
        href: proj ? `/projects/${proj.slug}` : "/notifications",
        createdAt: inv.created_at,
      };
    }),
    ...proposedCredits.map((cred) => {
      const proj = attentionProjectById.get(cred.project_id);
      return {
        id: `cred-${cred.id}`,
        kind: "credit_request" as const,
        title: `Credit request · ${cred.role_title}`,
        detail: proj
          ? `${proj.title} — awaiting your confirmation`
          : `${cred.department} — awaiting your confirmation`,
        href: proj ? `/projects/${proj.slug}` : "/profile",
        createdAt: cred.updated_at,
      };
    }),
    ...notificationRows.map((notif) => ({
      id: `notif-${notif.id}`,
      kind: "notification" as const,
      title: notif.title,
      detail: notif.detail || "Unread WIP notification",
      href: "/notifications",
      createdAt: notif.created_at,
    })),
  ]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 6);

  const discoverPeople = peopleDir.records
    .filter((entry) => entry.person.id !== user.id && entry.person.handle !== profile?.handle)
    .slice(0, 4);

  const primaryShowcaseProjects = projectsDir.projects.filter(
    (p) => p.runtimeOrFormat !== "IMDb Credit Import" && p.createdBy !== user.id,
  );
  const discoverProjects = (
    primaryShowcaseProjects.length >= 3
      ? primaryShowcaseProjects
      : projectsDir.projects.filter((p) => p.createdBy !== user.id)
  ).slice(0, 3);

  const openOpportunities = opportunitiesDir.opportunities.slice(0, 3);

  return {
    userId: user.id,
    email: user.email ?? null,
    fallbackDisplayName,
    profile,
    slates,
    ownProjects,
    slateCreditOptions,
    activeCreditsCount: creditRows.length,
    attentionItems,
    unreadNotificationsCount: notificationRows.length,
    discoverPeople,
    discoverProjects,
    openOpportunities,
  };
}
