import {
  DEMO_PEOPLE,
  getCollaboratorsForPerson,
  getCreditsForPerson,
  getOrganisationsForPerson,
  getPersonByHandle,
  getPortfolioForPerson,
  getProjectById,
} from "@/data/demo";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import type { OrganisationRecord, OrganisationType } from "@/modules/organisations";
import {
  extractImdbSourceLabel,
  type LiveCreditRecord,
} from "@/modules/projects/queries";
import type { PortfolioEntry, ProjectMedium, ProjectRecord } from "@/modules/projects";
import type { CraftCategory, ExperienceItem, PersonProfile, PortfolioLink } from "./types";

export interface PersonDirectoryCreditSummary {
  readonly id: string;
  readonly projectSlug: string;
  readonly projectTitle: string;
  readonly roleTitle: string;
}

export interface PeopleDirectoryRecord {
  readonly person: PersonProfile;
  readonly credits: readonly PersonDirectoryCreditSummary[];
}

export interface PeopleDirectoryResult {
  readonly source: "supabase" | "demo";
  readonly records: readonly PeopleDirectoryRecord[];
}

export interface PublicProfileCreditItem {
  readonly credit: LiveCreditRecord;
  readonly project: ProjectRecord;
  readonly portfolioEntry: PortfolioEntry | null;
}

export interface PublicProfileDetailDataset {
  readonly source: "supabase" | "demo";
  readonly person: PersonProfile;
  readonly creditItems: readonly PublicProfileCreditItem[];
  readonly organisations: readonly OrganisationRecord[];
  readonly collaborators: readonly PersonProfile[];
}

const DEFAULT_AVATAR = "/media/people/sachin-singh.png";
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

function getDemoDirectoryRecords(): readonly PeopleDirectoryRecord[] {
  return DEMO_PEOPLE.map((person) => {
    const credits = getCreditsForPerson(person.id)
      .map((credit) => {
        const project = getProjectById(credit.projectId);
        if (!project) return null;
        return {
          id: credit.id,
          projectSlug: project.slug,
          projectTitle: project.title,
          roleTitle: credit.roleTitle,
        };
      })
      .filter((item): item is PersonDirectoryCreditSummary => item !== null);

    return { person, credits };
  });
}

function extractRole(rel: unknown): { name: string; category: CraftCategory } | null {
  if (!rel || typeof rel !== "object") return null;
  const candidate = Array.isArray(rel) ? rel[0] : rel;
  if (
    candidate &&
    typeof candidate === "object" &&
    "name" in candidate &&
    "category" in candidate
  ) {
    return {
      name: String((candidate as { name: unknown }).name),
      category: String((candidate as { category: unknown }).category) as CraftCategory,
    };
  }
  return null;
}

/**
 * Queries public profiles, disciplines, skills, locations, and non-confidential credits
 * via the anonymous RLS-enforced Supabase client when configured.
 * Falls back to Milestone 2 demonstration records only when Supabase is unconfigured or empty/errored.
 */
export async function getPublicPeopleDirectory(): Promise<PeopleDirectoryResult> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return {
      source: "demo",
      records: getDemoDirectoryRecords(),
    };
  }

  try {
    const { data: profileRows, error: profilesError } = await supabase
      .from("profiles")
      .select("id, handle, display_name, headline, statement, availability, avatar_storage_path")
      .eq("visibility", "public")
      .order("display_name", { ascending: true })
      .limit(100);

    if (profilesError || !profileRows) {
      return {
        source: "demo",
        records: getDemoDirectoryRecords(),
      };
    }

    if (profileRows.length === 0) {
      return {
        source: "demo",
        records: getDemoDirectoryRecords(),
      };
    }

    const profileIds = profileRows.map((p) => p.id);

    const [rolesRes, skillsRes, locationsRes, creditsRes] = await Promise.all([
      supabase
        .from("profile_roles")
        .select("profile_id, is_primary, display_order, professional_roles(name, category)")
        .in("profile_id", profileIds)
        .order("display_order", { ascending: true }),
      supabase
        .from("profile_skills")
        .select("profile_id, display_order, skills(name)")
        .in("profile_id", profileIds)
        .order("display_order", { ascending: true }),
      supabase
        .from("profile_locations")
        .select("profile_id, label, is_primary")
        .in("profile_id", profileIds),
      supabase
        .from("public_project_credits")
        .select("id, contributor_id, project_id, role_title")
        .in("contributor_id", profileIds),
    ]);

    const projectIds = Array.from(
      new Set((creditsRes.data ?? []).map((c) => c.project_id)),
    );

    const projectsMap = new Map<string, { slug: string; title: string }>();
    if (projectIds.length > 0) {
      const { data: projectRows } = await supabase
        .from("projects")
        .select("id, slug, title")
        .in("id", projectIds)
        .eq("visibility", "public")
        .is("deleted_at", null);

      for (const proj of projectRows ?? []) {
        projectsMap.set(proj.id, { slug: proj.slug, title: proj.title });
      }
    }

    const records: PeopleDirectoryRecord[] = profileRows.map((row) => {
      const personRoles = (rolesRes.data ?? []).filter((r) => r.profile_id === row.id);
      const primaryRoleRow = personRoles.find((r) => r.is_primary) ?? personRoles[0];
      const secondaryRoleRows = personRoles.filter((r) => r !== primaryRoleRow);

      const primaryRole = extractRole(primaryRoleRow?.professional_roles);
      const secondaryDisciplines: string[] = [];
      const craftCategories = new Set<CraftCategory>();

      if (primaryRole) {
        craftCategories.add(primaryRole.category);
      }
      for (const sec of secondaryRoleRows) {
        const parsed = extractRole(sec.professional_roles);
        if (parsed) {
          secondaryDisciplines.push(parsed.name);
          craftCategories.add(parsed.category);
        }
      }

      const personSkills = (skillsRes.data ?? [])
        .filter((s) => s.profile_id === row.id)
        .map((s) => {
          const rel = Array.isArray(s.skills) ? s.skills[0] : s.skills;
          return rel && typeof rel === "object" && "name" in rel
            ? String((rel as { name: unknown }).name)
            : null;
        })
        .filter((name): name is string => Boolean(name));

      const personLocations = (locationsRes.data ?? []).filter((l) => l.profile_id === row.id);
      const primaryLocation =
        personLocations.find((l) => l.is_primary)?.label ??
        personLocations[0]?.label ??
        "India";

      const avatarUrl = resolvePublicMediaUrl(
        row.avatar_storage_path,
        "profile-avatars",
        DEFAULT_AVATAR,
      );

      const personCredits: PersonDirectoryCreditSummary[] = (creditsRes.data ?? [])
        .filter((c) => c.contributor_id === row.id)
        .map((c) => {
          const project = projectsMap.get(c.project_id);
          if (!project) return null;
          return {
            id: c.id,
            projectSlug: project.slug,
            projectTitle: project.title,
            roleTitle: c.role_title,
          };
        })
        .filter((c): c is PersonDirectoryCreditSummary => c !== null);

      const person: PersonProfile = {
        id: row.id,
        handle: row.handle,
        displayName: row.display_name,
        headline: row.headline,
        primaryDiscipline: primaryRole?.name ?? "Creative Practitioner",
        secondaryDisciplines,
        craftCategories: Array.from(craftCategories),
        locationLabel: primaryLocation,
        statement: row.statement,
        availability: row.availability,
        avatarUrl,
        skills: personSkills,
        experience: [],
        portfolioLinks: [],
      };

      return {
        person,
        credits: personCredits,
      };
    });

    return {
      source: "supabase",
      records,
    };
  } catch {
    return {
      source: "demo",
      records: getDemoDirectoryRecords(),
    };
  }
}

export async function getPublicProfileByHandle(
  handle: string,
): Promise<PublicProfileDetailDataset | null> {
  const supabase = createSupabasePublicServerClient();

  if (supabase) {
    try {
      const { data: profileRow, error } = await supabase
        .from("profiles")
        .select("id, handle, display_name, headline, statement, availability, avatar_storage_path")
        .eq("handle", handle)
        .eq("visibility", "public")
        .maybeSingle();

      if (!error && profileRow) {
        const [
          rolesRes,
          skillsRes,
          locationsRes,
          linksRes,
          expRes,
          creditsRes,
          portfolioRes,
          orgMembersRes,
          projCategoriesRes,
          orgCategoriesRes,
        ] = await Promise.all([
          supabase
            .from("profile_roles")
            .select("role_id, is_primary, display_order, professional_roles(name, category)")
            .eq("profile_id", profileRow.id)
            .order("display_order", { ascending: true }),
          supabase
            .from("profile_skills")
            .select("display_order, skills(name)")
            .eq("profile_id", profileRow.id)
            .order("display_order", { ascending: true }),
          supabase
            .from("profile_locations")
            .select("label, is_primary")
            .eq("profile_id", profileRow.id),
          supabase
            .from("profile_links")
            .select("label, url, display_order")
            .eq("profile_id", profileRow.id)
            .order("display_order", { ascending: true }),
          supabase
            .from("profile_experience")
            .select("id, organisation_id, organisation_name, role_title, period_label, summary")
            .eq("profile_id", profileRow.id)
            .order("display_order", { ascending: true }),
          supabase
            .from("public_project_credits")
            .select(
              "id, project_id, contributor_id, role_title, department, contribution_note, status, is_displayable_as_confirmed, visibility",
            )
            .eq("contributor_id", profileRow.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("portfolio_entries")
            .select(
              "id, owner_id, project_id, credit_id, custom_heading, curator_commentary, display_order, is_visible",
            )
            .eq("owner_id", profileRow.id)
            .eq("is_visible", true)
            .order("display_order", { ascending: true }),
          supabase
            .from("organisation_members")
            .select("organisation_id")
            .eq("profile_id", profileRow.id)
            .eq("status", "active"),
          supabase.from("project_categories").select("id, slug"),
          supabase.from("organisation_categories").select("id, slug"),
        ]);

        const projectIds = Array.from(
          new Set((creditsRes.data ?? []).map((c) => c.project_id)),
        );

        const [projectsRes, projectLinksRes, projOrgsRes, coCreditsRes] = await Promise.all([
          projectIds.length > 0
            ? supabase
                .from("projects")
                .select(
                  "id, slug, title, category_id, release_year, release_status, logline, description, runtime_or_format, artwork_storage_path",
                )
                .in("id", projectIds)
                .eq("visibility", "public")
                .is("deleted_at", null)
            : Promise.resolve({ data: [], error: null }),
          projectIds.length > 0
            ? supabase
                .from("project_links")
                .select("project_id, label")
                .in("project_id", projectIds)
            : Promise.resolve({ data: [], error: null }),
          projectIds.length > 0
            ? supabase
                .from("project_organisations")
                .select("project_id, organisation_id, relationship_type")
                .in("project_id", projectIds)
            : Promise.resolve({ data: [], error: null }),
          projectIds.length > 0
            ? supabase
                .from("public_project_credits")
                .select("contributor_id")
                .in("project_id", projectIds)
                .neq("contributor_id", profileRow.id)
            : Promise.resolve({ data: [], error: null }),
        ]);

        const orgIds = Array.from(
          new Set([
            ...(orgMembersRes.data ?? []).map((m) => m.organisation_id),
            ...(projOrgsRes.data ?? []).map((po) => po.organisation_id),
            ...(expRes.data ?? [])
              .map((e) => e.organisation_id)
              .filter((id): id is string => Boolean(id)),
          ]),
        );

        const collaboratorIds = Array.from(
          new Set(
            (coCreditsRes.data ?? [])
              .map((c) => c.contributor_id)
              .filter((id): id is string => Boolean(id)),
          ),
        );

        const [orgsRes, collaboratorsRes, collabRolesRes, collabLocsRes] =
          await Promise.all([
            orgIds.length > 0
              ? supabase
                  .from("organisations")
                  .select(
                    "id, slug, name, category_id, focus_summary, description, website_url, logo_storage_path",
                  )
                  .in("id", orgIds)
                  .eq("visibility", "public")
              : Promise.resolve({ data: [], error: null }),
            collaboratorIds.length > 0
              ? supabase
                  .from("profiles")
                  .select("id, handle, display_name, headline, statement, availability, avatar_storage_path")
                  .in("id", collaboratorIds)
                  .eq("visibility", "public")
              : Promise.resolve({ data: [], error: null }),
            collaboratorIds.length > 0
              ? supabase
                  .from("profile_roles")
                  .select("profile_id, is_primary, professional_roles(name, category)")
                  .in("profile_id", collaboratorIds)
              : Promise.resolve({ data: [], error: null }),
            collaboratorIds.length > 0
              ? supabase
                  .from("profile_locations")
                  .select("profile_id, label, is_primary")
                  .in("profile_id", collaboratorIds)
              : Promise.resolve({ data: [], error: null }),
          ]);

        const projCatById = new Map((projCategoriesRes.data ?? []).map((c) => [c.id, c.slug]));
        const orgCatById = new Map((orgCategoriesRes.data ?? []).map((c) => [c.id, c.slug]));
        const orgRowById = new Map((orgsRes.data ?? []).map((o) => [o.id, o]));

        const personRoles = rolesRes.data ?? [];
        const primaryRoleRow = personRoles.find((r) => r.is_primary) ?? personRoles[0];
        const primaryRole = extractRole(primaryRoleRow?.professional_roles);
        const secondaryDisciplines: string[] = [];
        const craftCategories = new Set<CraftCategory>();

        if (primaryRole) craftCategories.add(primaryRole.category);
        for (const row of personRoles) {
          if (row === primaryRoleRow) continue;
          const parsed = extractRole(row.professional_roles);
          if (parsed) {
            secondaryDisciplines.push(parsed.name);
            craftCategories.add(parsed.category);
          }
        }

        const skills = (skillsRes.data ?? [])
          .map((s) => {
            const rel = Array.isArray(s.skills) ? s.skills[0] : s.skills;
            return rel && typeof rel === "object" && "name" in rel
              ? String((rel as { name: unknown }).name)
              : null;
          })
          .filter((name): name is string => Boolean(name));

        const primaryLocation =
          (locationsRes.data ?? []).find((l) => l.is_primary)?.label ??
          (locationsRes.data ?? [])[0]?.label ??
          "India";

        const experience: ExperienceItem[] = (expRes.data ?? []).map((exp) => ({
          id: exp.id,
          roleTitle: exp.role_title,
          organisationName: exp.organisation_name,
          organisationSlug: exp.organisation_id
            ? (orgRowById.get(exp.organisation_id)?.slug ?? null)
            : null,
          periodLabel: exp.period_label,
          summary: exp.summary,
        }));

        const portfolioLinks: PortfolioLink[] = (linksRes.data ?? []).map((link) => ({
          label: link.label,
          urlLabel: link.url.replace(/^https?:\/\//, ""),
        }));

        const projectById = new Map<string, ProjectRecord>();
        for (const proj of projectsRes.data ?? []) {
          const links = (projOrgsRes.data ?? []).filter((l) => l.project_id === proj.id);
          const comm = links.find(
            (l) =>
              l.relationship_type === "client" ||
              l.relationship_type === "commissioning_agency",
          );
          const prod = links.find(
            (l) =>
              l.relationship_type === "production_company" ||
              l.relationship_type === "post_production_studio",
          );
          projectById.set(proj.id, {
            id: proj.id,
            slug: proj.slug,
            title: proj.title,
            medium: (projCatById.get(proj.category_id) ?? "other") as ProjectMedium,
            releaseYear: proj.release_year,
            releaseStatus: proj.release_status,
            logline: proj.logline,
            description: proj.description,
            artworkUrl: resolvePublicMediaUrl(
              proj.artwork_storage_path,
              "project-artwork",
              DEFAULT_PROJECT_ARTWORK,
            ),
            runtimeOrFormat: proj.runtime_or_format,
            commissioningOrganisationId: comm?.organisation_id ?? null,
            productionOrganisationId: prod?.organisation_id ?? null,
            associatedOrganisationIds: links
              .filter((l) => l !== comm && l !== prod)
              .map((l) => l.organisation_id),
          });
        }

        const portfolioByCreditId = new Map<string, PortfolioEntry>();
        for (const entry of portfolioRes.data ?? []) {
          portfolioByCreditId.set(entry.credit_id, {
            id: entry.id,
            ownerPersonId: entry.owner_id,
            projectId: entry.project_id,
            creditId: entry.credit_id,
            customHeading: entry.custom_heading,
            curatorCommentary: entry.curator_commentary,
            displayOrder: entry.display_order,
            isVisibleOnProfile: entry.is_visible,
          });
        }

        const imdbProjects = new Set(
          (projectLinksRes.data ?? [])
            .filter((l) => l.label.toLowerCase().includes("imdb"))
            .map((l) => l.project_id),
        );

        const creditItems: PublicProfileCreditItem[] = (creditsRes.data ?? [])
          .map((credit) => {
            const project = projectById.get(credit.project_id);
            if (!project) return null;
            const sourceLabel = extractImdbSourceLabel(
              credit.contribution_note,
              imdbProjects.has(credit.project_id),
            );
            const liveCredit: LiveCreditRecord = {
              id: credit.id,
              projectId: credit.project_id,
              contributorId: profileRow.id,
              contributorHandle: profileRow.handle,
              contributorName: profileRow.display_name,
              roleTitle: credit.role_title,
              department: credit.department,
              contributionNote: credit.contribution_note,
              acceptanceState:
                credit.status === "accepted" || credit.status === "confirmed"
                  ? "accepted"
                  : credit.status === "disputed"
                    ? "disputed"
                    : credit.status === "withdrawn"
                      ? "withdrawn"
                      : "proposed",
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

            return {
              credit: liveCredit,
              project,
              portfolioEntry: portfolioByCreditId.get(credit.id) ?? null,
            };
          })
          .filter((item): item is PublicProfileCreditItem => item !== null)
          .sort((a, b) => {
            const aIsImdb = a.credit.sourceLabel === "IMDb" ? 1 : 0;
            const bIsImdb = b.credit.sourceLabel === "IMDb" ? 1 : 0;
            if (aIsImdb !== bIsImdb) return aIsImdb - bIsImdb;
            return b.project.releaseYear - a.project.releaseYear;
          });

        const organisations: OrganisationRecord[] = (orgsRes.data ?? []).map((org) => ({
          id: org.id,
          slug: org.slug,
          name: org.name,
          organisationType: mapDbOrgCategory(orgCatById.get(org.category_id)),
          headquartersLabel: "India",
          websiteLabel: (org.website_url ?? "").replace(/^https?:\/\//, ""),
          logoUrl: resolvePublicMediaUrl(
            org.logo_storage_path,
            "organisation-logos",
            DEFAULT_ORG_LOGO,
          ),
          focusSummary: org.focus_summary,
          description: org.description,
          team: [],
        }));

        const collaborators: PersonProfile[] = (collaboratorsRes.data ?? []).map((col) => {
          const cRoles = (collabRolesRes.data ?? []).filter((r) => r.profile_id === col.id);
          const primary = extractRole(
            (cRoles.find((r) => r.is_primary) ?? cRoles[0])?.professional_roles,
          );
          const cLocs = (collabLocsRes.data ?? []).filter((l) => l.profile_id === col.id);
          const loc = cLocs.find((l) => l.is_primary)?.label ?? cLocs[0]?.label ?? "India";

          return {
            id: col.id,
            handle: col.handle,
            displayName: col.display_name,
            headline: col.headline,
            primaryDiscipline: primary?.name ?? "Creative Practitioner",
            secondaryDisciplines: [],
            craftCategories: primary ? [primary.category] : [],
            locationLabel: loc,
            statement: col.statement,
            availability: col.availability,
            avatarUrl: resolvePublicMediaUrl(
              col.avatar_storage_path,
              "profile-avatars",
              DEFAULT_AVATAR,
            ),
            skills: [],
            experience: [],
            portfolioLinks: [],
          };
        });

        return {
          source: "supabase",
          person: {
            id: profileRow.id,
            handle: profileRow.handle,
            displayName: profileRow.display_name,
            headline: profileRow.headline,
            primaryDiscipline: primaryRole?.name ?? "Creative Practitioner",
            secondaryDisciplines,
            craftCategories: Array.from(craftCategories),
            locationLabel: primaryLocation,
            statement: profileRow.statement,
            availability: profileRow.availability,
            avatarUrl: resolvePublicMediaUrl(
              profileRow.avatar_storage_path,
              "profile-avatars",
              DEFAULT_AVATAR,
            ),
            skills,
            experience,
            portfolioLinks,
          },
          creditItems,
          organisations,
          collaborators,
        };
      }

      const { count } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public");

      if ((count ?? 0) > 1) {
        return null;
      }
    } catch {
      // fall through to demo fallback if unconfigured or errored
    }
  }

  const demoPerson = getPersonByHandle(handle);
  if (!demoPerson) return null;

  const portfolio = getPortfolioForPerson(demoPerson.id);
  const creditItems: PublicProfileCreditItem[] = getCreditsForPerson(demoPerson.id)
    .map((c): PublicProfileCreditItem | null => {
      const project = getProjectById(c.projectId);
      if (!project) return null;
      return {
        credit: {
          ...c,
          dbStatus: c.acceptanceState,
          isDisplayableAsConfirmed: c.confirmationState === "confirmed",
          isDemo: true,
        },
        project,
        portfolioEntry: portfolio.find((p) => p.creditId === c.id) ?? null,
      };
    })
    .filter((item): item is PublicProfileCreditItem => item !== null);

  return {
    source: "demo",
    person: demoPerson,
    creditItems,
    organisations: getOrganisationsForPerson(demoPerson.id),
    collaborators: getCollaboratorsForPerson(demoPerson.id),
  };
}
