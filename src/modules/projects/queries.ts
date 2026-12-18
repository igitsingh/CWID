import {
  DEMO_ORGANISATIONS,
  DEMO_PROJECTS,
  getCreditsForProject,
  getOrganisationById,
  getProjectBySlug,
} from "@/data/demo";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import type { OrganisationRecord, OrganisationType } from "@/modules/organisations";
import type {
  CreditAcceptanceState,
  CreditRecord,
  ProjectMedium,
  ProjectRecord,
} from "./types";

export interface LiveCreditRecord extends CreditRecord {
  readonly dbStatus?: string;
  readonly isDisplayableAsConfirmed?: boolean;
  readonly sourceLabel?: string;
  readonly isDemo: boolean;
}

export interface ProjectDirectoryOrganisationSummary {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly organisationType: OrganisationType;
  readonly confirmationStatus: "proposed" | "confirmed" | "declined";
  readonly relationshipType: string;
}

export interface ProjectLinkItem {
  readonly id: string;
  readonly label: string;
  readonly url: string;
}

export interface ProjectsDirectoryDataset {
  readonly source: "supabase" | "demo";
  readonly projects: readonly ProjectRecord[];
  readonly creditsByProjectId: Readonly<Record<string, readonly LiveCreditRecord[]>>;
  readonly organisationsById: Readonly<Record<string, OrganisationRecord>>;
}

export interface ProjectDetailDataset {
  readonly source: "supabase" | "demo";
  readonly project: ProjectRecord;
  readonly credits: readonly LiveCreditRecord[];
  readonly organisations: readonly ProjectDirectoryOrganisationSummary[];
  readonly links: readonly ProjectLinkItem[];
}

const DEFAULT_PROJECT_ARTWORK = "/media/projects/kiln-and-harbour.jpg";
const DEFAULT_ORG_LOGO = "/media/orgs/tring-apps.svg";

function mapDbOrgCategory(slug: string | undefined): OrganisationType {
  switch (slug) {
    case "production_house":
      return "production_house";
    case "studio":
      return "studio";
    case "creative_agency":
    case "agency":
      return "agency";
    case "publisher":
      return "publisher";
    case "creator_business":
      return "creator_business";
    default:
      return "brand";
  }
}

function mapDbProjectMedium(slug: string | undefined): ProjectMedium {
  switch (slug) {
    case "film":
    case "documentary":
    case "advertisement":
    case "brand_film":
    case "digital_series":
    case "youtube_production":
    case "podcast":
    case "photography_campaign":
    case "publication":
    case "other":
      return slug;
    default:
      return "other";
  }
}

function mapCreditAcceptance(status: string): CreditAcceptanceState {
  switch (status) {
    case "accepted":
    case "confirmed":
      return "accepted";
    case "disputed":
      return "disputed";
    case "withdrawn":
      return "withdrawn";
    default:
      return "proposed";
  }
}

export function extractImdbSourceLabel(
  contributionNote: string,
  hasImdbLink = false,
): string | undefined {
  if (
    hasImdbLink ||
    contributionNote.trim().toLowerCase().startsWith("imported from imdb")
  ) {
    return "IMDb";
  }
  return undefined;
}

function extractProposedCollaboratorName(note: string): string {
  const match = note.match(/^Credited collaborator:\s*([^—–\n]+?)(?:\s*[—–-]|$)/i);
  if (match?.[1]?.trim()) {
    return match[1].trim();
  }
  return "Unclaimed Contributor";
}

function getDemoProjectsDataset(): ProjectsDirectoryDataset {
  const creditsByProjectId: Record<string, LiveCreditRecord[]> = {};
  for (const project of DEMO_PROJECTS) {
    creditsByProjectId[project.id] = getCreditsForProject(project.id).map((c) => ({
      ...c,
      dbStatus: c.acceptanceState,
      isDisplayableAsConfirmed: c.confirmationState === "confirmed",
      isDemo: true,
    }));
  }

  const organisationsById: Record<string, OrganisationRecord> = {};
  for (const org of DEMO_ORGANISATIONS) {
    organisationsById[org.id] = org;
  }

  return {
    source: "demo",
    projects: DEMO_PROJECTS,
    creditsByProjectId,
    organisationsById,
  };
}

export async function getPublicProjectsDirectory(): Promise<ProjectsDirectoryDataset> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return getDemoProjectsDataset();
  }

  try {
    const [categoriesRes, projectsRes] = await Promise.all([
      supabase.from("project_categories").select("id, slug"),
      supabase
        .from("projects")
        .select(
          "id, slug, title, category_id, release_year, release_status, logline, description, runtime_or_format, artwork_storage_path",
        )
        .eq("visibility", "public")
        .is("deleted_at", null)
        .order("release_year", { ascending: false })
        .order("title", { ascending: true })
        .limit(120),
    ]);

    if (projectsRes.error || !projectsRes.data) {
      return getDemoProjectsDataset();
    }

    if (projectsRes.data.length === 0) {
      return getDemoProjectsDataset();
    }

    const categorySlugById = new Map<string, string>(
      (categoriesRes.data ?? []).map((cat) => [cat.id, cat.slug]),
    );

    const projectIds = projectsRes.data.map((p) => p.id);

    const [projOrgsRes, creditsRes, orgCategoriesRes, projLinksRes] = await Promise.all([
      supabase
        .from("project_organisations")
        .select("project_id, organisation_id, relationship_type, confirmation_status")
        .in("project_id", projectIds),
      supabase
        .from("public_project_credits")
        .select(
          "id, project_id, contributor_id, role_title, department, contribution_note, status, is_displayable_as_confirmed, visibility",
        )
        .in("project_id", projectIds),
      supabase.from("organisation_categories").select("id, slug"),
      supabase
        .from("project_links")
        .select("project_id, label")
        .in("project_id", projectIds),
    ]);

    const orgCategorySlugById = new Map<string, string>(
      (orgCategoriesRes.data ?? []).map((c) => [c.id, c.slug]),
    );

    const orgIds = Array.from(
      new Set((projOrgsRes.data ?? []).map((po) => po.organisation_id)),
    );
    const contributorIds = Array.from(
      new Set(
        (creditsRes.data ?? [])
          .map((c) => c.contributor_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const [orgsRes, contributorsRes] = await Promise.all([
      orgIds.length > 0
        ? supabase
            .from("organisations")
            .select(
              "id, slug, name, category_id, focus_summary, description, website_url, logo_storage_path",
            )
            .in("id", orgIds)
            .eq("visibility", "public")
        : Promise.resolve({ data: [], error: null }),
      contributorIds.length > 0
        ? supabase
            .from("profiles")
            .select("id, handle, display_name")
            .in("id", contributorIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    const organisationsById: Record<string, OrganisationRecord> = {};
    for (const org of orgsRes.data ?? []) {
      organisationsById[org.id] = {
        id: org.id,
        slug: org.slug,
        name: org.name,
        organisationType: mapDbOrgCategory(orgCategorySlugById.get(org.category_id)),
        headquartersLabel: "",
        websiteLabel: (org.website_url ?? "").replace(/^https?:\/\//, ""),
        logoUrl: resolvePublicMediaUrl(org.logo_storage_path, "organisation-logos", DEFAULT_ORG_LOGO),
        focusSummary: org.focus_summary,
        description: org.description,
        team: [],
      };
    }

    const contributorById = new Map<string, { handle: string; displayName: string }>();
    for (const person of contributorsRes.data ?? []) {
      contributorById.set(person.id, {
        handle: person.handle,
        displayName: person.display_name,
      });
    }

    const imdbProjectIds = new Set(
      (projLinksRes.data ?? [])
        .filter((link) => link.label.toLowerCase().includes("imdb"))
        .map((link) => link.project_id),
    );

    const projects: ProjectRecord[] = projectsRes.data.map((row) => {
      const orgLinks = (projOrgsRes.data ?? []).filter((po) => po.project_id === row.id);
      const commissioning = orgLinks.find(
        (l) => l.relationship_type === "client" || l.relationship_type === "commissioning_agency",
      );
      const production = orgLinks.find(
        (l) =>
          l.relationship_type === "production_company" ||
          l.relationship_type === "post_production_studio",
      );
      const associated = orgLinks
        .filter((l) => l !== commissioning && l !== production)
        .map((l) => l.organisation_id);

      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        medium: mapDbProjectMedium(categorySlugById.get(row.category_id)),
        releaseYear: row.release_year,
        releaseStatus: row.release_status,
        logline: row.logline,
        description: row.description,
        artworkUrl: resolvePublicMediaUrl(
          row.artwork_storage_path,
          "project-artwork",
          DEFAULT_PROJECT_ARTWORK,
        ),
        runtimeOrFormat: row.runtime_or_format,
        commissioningOrganisationId: commissioning?.organisation_id ?? null,
        productionOrganisationId: production?.organisation_id ?? null,
        associatedOrganisationIds: associated,
      };
    });

    const creditsByProjectId: Record<string, LiveCreditRecord[]> = {};
    for (const credit of creditsRes.data ?? []) {
      const profile = credit.contributor_id
        ? contributorById.get(credit.contributor_id)
        : undefined;
      const isImdb = imdbProjectIds.has(credit.project_id);
      const sourceLabel = extractImdbSourceLabel(credit.contribution_note, isImdb);

      const item: LiveCreditRecord = {
        id: credit.id,
        projectId: credit.project_id,
        contributorId: credit.contributor_id ?? credit.id,
        contributorHandle: profile?.handle ?? "",
        contributorName:
          profile?.displayName ?? extractProposedCollaboratorName(credit.contribution_note),
        roleTitle: credit.role_title,
        department: credit.department,
        contributionNote: credit.contribution_note,
        acceptanceState: mapCreditAcceptance(credit.status),
        confirmationState: credit.is_displayable_as_confirmed
          ? "confirmed"
          : credit.status === "claimed"
            ? "self_attested"
            : "accepted",
        dbStatus: credit.status,
        isDisplayableAsConfirmed: Boolean(credit.is_displayable_as_confirmed),
        sourceLabel,
        visibility: credit.visibility,
        compensation: { disclosed: false },
        isDemo: false,
      };

      const existing = creditsByProjectId[credit.project_id] ?? [];
      existing.push(item);
      creditsByProjectId[credit.project_id] = existing;
    }

    return {
      source: "supabase",
      projects,
      creditsByProjectId,
      organisationsById,
    };
  } catch {
    return getDemoProjectsDataset();
  }
}

export async function getPublicProjectBySlug(
  slug: string,
): Promise<ProjectDetailDataset | null> {
  const supabase = createSupabasePublicServerClient();

  if (supabase) {
    try {
      const { data: projectRow, error } = await supabase
        .from("projects")
        .select(
          "id, slug, title, category_id, release_year, release_status, visibility, logline, description, runtime_or_format, artwork_storage_path, created_by",
        )
        .eq("slug", slug)
        .eq("visibility", "public")
        .is("deleted_at", null)
        .maybeSingle();

      if (!error && projectRow) {
        const [categoryRes, projOrgsRes, creditsRes, linksRes, orgCatsRes] =
          await Promise.all([
            supabase
              .from("project_categories")
              .select("slug")
              .eq("id", projectRow.category_id)
              .maybeSingle(),
            supabase
              .from("project_organisations")
              .select("organisation_id, relationship_type, confirmation_status")
              .eq("project_id", projectRow.id),
            supabase
              .from("public_project_credits")
              .select(
                "id, project_id, contributor_id, role_title, department, contribution_note, status, is_displayable_as_confirmed, visibility",
              )
              .eq("project_id", projectRow.id)
              .order("created_at", { ascending: true }),
            supabase
              .from("project_links")
              .select("id, label, url")
              .eq("project_id", projectRow.id)
              .eq("visibility", "public")
              .order("display_order", { ascending: true }),
            supabase.from("organisation_categories").select("id, slug"),
          ]);

        const orgIds = Array.from(
          new Set((projOrgsRes.data ?? []).map((po) => po.organisation_id)),
        );
        const contributorIds = Array.from(
          new Set(
            (creditsRes.data ?? [])
              .map((c) => c.contributor_id)
              .filter((id): id is string => Boolean(id)),
          ),
        );

        const [orgsRes, contributorsRes] = await Promise.all([
          orgIds.length > 0
            ? supabase
                .from("organisations")
                .select("id, slug, name, category_id")
                .in("id", orgIds)
                .eq("visibility", "public")
            : Promise.resolve({ data: [], error: null }),
          contributorIds.length > 0
            ? supabase
                .from("profiles")
                .select("id, handle, display_name")
                .in("id", contributorIds)
            : Promise.resolve({ data: [], error: null }),
        ]);

        const orgCatById = new Map<string, string>(
          (orgCatsRes.data ?? []).map((c) => [c.id, c.slug]),
        );
        const orgRowById = new Map(
          (orgsRes.data ?? []).map((org) => [org.id, org]),
        );
        const profileById = new Map(
          (contributorsRes.data ?? []).map((p) => [p.id, p]),
        );

        const links: ProjectLinkItem[] = (linksRes.data ?? []).map((l) => ({
          id: l.id,
          label: l.label,
          url: l.url,
        }));
        const hasImdbLink = links.some((l) => l.label.toLowerCase().includes("imdb"));

        const organisations: ProjectDirectoryOrganisationSummary[] = (
          projOrgsRes.data ?? []
        )
          .map((link): ProjectDirectoryOrganisationSummary | null => {
            const org = orgRowById.get(link.organisation_id);
            if (!org) return null;
            return {
              id: org.id,
              slug: org.slug,
              name: org.name,
              organisationType: mapDbOrgCategory(orgCatById.get(org.category_id)),
              confirmationStatus: link.confirmation_status,
              relationshipType: link.relationship_type,
            };
          })
          .filter((o): o is ProjectDirectoryOrganisationSummary => o !== null);

        const commissioning = organisations.find(
          (o) =>
            o.relationshipType === "client" ||
            o.relationshipType === "commissioning_agency",
        );
        const production = organisations.find(
          (o) =>
            o.relationshipType === "production_company" ||
            o.relationshipType === "post_production_studio",
        );

        const credits: LiveCreditRecord[] = (creditsRes.data ?? []).map((credit) => {
          const profile = credit.contributor_id
            ? profileById.get(credit.contributor_id)
            : undefined;
          const sourceLabel = extractImdbSourceLabel(
            credit.contribution_note,
            hasImdbLink,
          );
          return {
            id: credit.id,
            projectId: projectRow.id,
            contributorId: credit.contributor_id ?? credit.id,
            contributorHandle: profile?.handle ?? "",
            contributorName:
              profile?.display_name ??
              extractProposedCollaboratorName(credit.contribution_note),
            roleTitle: credit.role_title,
            department: credit.department,
            contributionNote: credit.contribution_note,
            acceptanceState: mapCreditAcceptance(credit.status),
            confirmationState: credit.is_displayable_as_confirmed
              ? "confirmed"
              : credit.status === "claimed"
                ? "self_attested"
                : "accepted",
            dbStatus: credit.status,
            isDisplayableAsConfirmed: Boolean(credit.is_displayable_as_confirmed),
            sourceLabel,
            visibility: credit.visibility,
            compensation: { disclosed: false },
            isDemo: false,
          };
        });

        return {
          source: "supabase",
          project: {
            id: projectRow.id,
            slug: projectRow.slug,
            title: projectRow.title,
            medium: mapDbProjectMedium(categoryRes.data?.slug),
            releaseYear: projectRow.release_year,
            releaseStatus: projectRow.release_status,
            visibility: projectRow.visibility,
            logline: projectRow.logline,
            description: projectRow.description,
            artworkUrl: resolvePublicMediaUrl(
              projectRow.artwork_storage_path,
              "project-artwork",
              DEFAULT_PROJECT_ARTWORK,
            ),
            runtimeOrFormat: projectRow.runtime_or_format,
            createdBy: projectRow.created_by,
            commissioningOrganisationId: commissioning?.id ?? null,
            productionOrganisationId: production?.id ?? null,
            associatedOrganisationIds: organisations
              .filter((o) => o !== commissioning && o !== production)
              .map((o) => o.id),
          },
          credits,
          organisations,
          links,
        };
      }

      // If live projects exist in Supabase and this slug isn't among them, return honest 404.
      const { count } = await supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public")
        .is("deleted_at", null);

      if ((count ?? 0) > 0) {
        return null;
      }
    } catch {
      // fall through to demo fallback below only if DB unavailable or unseeded
    }
  }

  const demoProject = getProjectBySlug(slug);
  if (!demoProject) return null;

  const demoCredits: LiveCreditRecord[] = getCreditsForProject(demoProject.id).map(
    (c) => ({
      ...c,
      dbStatus: c.acceptanceState,
      isDisplayableAsConfirmed: c.confirmationState === "confirmed",
      isDemo: true,
    }),
  );

  const demoOrgs: ProjectDirectoryOrganisationSummary[] = [];
  if (demoProject.commissioningOrganisationId) {
    const org = getOrganisationById(demoProject.commissioningOrganisationId);
    if (org) {
      demoOrgs.push({
        id: org.id,
        slug: org.slug,
        name: org.name,
        organisationType: org.organisationType,
        confirmationStatus: "confirmed",
        relationshipType: "commissioning_agency",
      });
    }
  }
  if (
    demoProject.productionOrganisationId &&
    demoProject.productionOrganisationId !== demoProject.commissioningOrganisationId
  ) {
    const org = getOrganisationById(demoProject.productionOrganisationId);
    if (org) {
      demoOrgs.push({
        id: org.id,
        slug: org.slug,
        name: org.name,
        organisationType: org.organisationType,
        confirmationStatus: "confirmed",
        relationshipType: "production_company",
      });
    }
  }
  for (const assocId of demoProject.associatedOrganisationIds) {
    const org = getOrganisationById(assocId);
    if (org) {
      demoOrgs.push({
        id: org.id,
        slug: org.slug,
        name: org.name,
        organisationType: org.organisationType,
        confirmationStatus: "proposed",
        relationshipType: "other",
      });
    }
  }

  return {
    source: "demo",
    project: demoProject,
    credits: demoCredits,
    organisations: demoOrgs,
    links: [],
  };
}
