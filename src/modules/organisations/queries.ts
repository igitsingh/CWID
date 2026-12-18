import {
  DEMO_ORGANISATIONS,
  getOrganisationBySlug,
  getPersonById,
  getProfessionalsForOrganisation,
  getProjectsForOrganisation,
} from "@/data/demo";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import type { PersonProfile } from "@/modules/people";
import type { ProjectRecord } from "@/modules/projects";
import type { OrganisationRecord, OrganisationType } from "./types";

export interface LiveOrganisationMemberSummary {
  readonly profileId: string;
  readonly handle: string;
  readonly displayName: string;
  readonly avatarUrl: string;
  readonly roleTitle: string;
  readonly department: string;
}

export interface OrganisationsDirectoryDataset {
  readonly source: "supabase" | "demo";
  readonly organisations: readonly OrganisationRecord[];
  readonly projectCountByOrgId: Readonly<Record<string, number>>;
  readonly professionalCountByOrgId: Readonly<Record<string, number>>;
}

export interface OrganisationDetailDataset {
  readonly source: "supabase" | "demo";
  readonly organisation: OrganisationRecord;
  readonly teamMembers: readonly LiveOrganisationMemberSummary[];
  readonly projects: readonly ProjectRecord[];
  readonly associatedProfessionals: readonly Pick<
    PersonProfile,
    "id" | "handle" | "displayName" | "primaryDiscipline" | "locationLabel" | "avatarUrl"
  >[];
}

const DEFAULT_ORG_LOGO = "/media/orgs/tring-apps.svg";
const DEFAULT_PROJECT_ARTWORK = "/media/projects/kiln-and-harbour.jpg";
const DEFAULT_AVATAR = "/media/people/sachin-singh.png";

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

function getDemoOrganisationsDataset(): OrganisationsDirectoryDataset {
  const projectCountByOrgId: Record<string, number> = {};
  const professionalCountByOrgId: Record<string, number> = {};

  for (const org of DEMO_ORGANISATIONS) {
    projectCountByOrgId[org.id] = getProjectsForOrganisation(org.id).length;
    professionalCountByOrgId[org.id] = getProfessionalsForOrganisation(org.id).length;
  }

  return {
    source: "demo",
    organisations: DEMO_ORGANISATIONS,
    projectCountByOrgId,
    professionalCountByOrgId,
  };
}

export async function getPublicOrganisationsDirectory(): Promise<OrganisationsDirectoryDataset> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return getDemoOrganisationsDataset();
  }

  try {
    const [catsRes, orgsRes] = await Promise.all([
      supabase.from("organisation_categories").select("id, slug"),
      supabase
        .from("organisations")
        .select(
          "id, slug, name, category_id, focus_summary, description, website_url, logo_storage_path",
        )
        .eq("visibility", "public")
        .order("name", { ascending: true })
        .limit(120),
    ]);

    if (orgsRes.error || !orgsRes.data || orgsRes.data.length === 0) {
      return getDemoOrganisationsDataset();
    }

    const catSlugById = new Map((catsRes.data ?? []).map((c) => [c.id, c.slug]));
    const orgIds = orgsRes.data.map((o) => o.id);

    const [locationsRes, membersRes, projOrgsRes] = await Promise.all([
      supabase
        .from("organisation_locations")
        .select("organisation_id, label, is_headquarters")
        .in("organisation_id", orgIds),
      supabase
        .from("organisation_members")
        .select("organisation_id, profile_id, title, department")
        .in("organisation_id", orgIds)
        .eq("status", "active"),
      supabase
        .from("project_organisations")
        .select("organisation_id, project_id")
        .in("organisation_id", orgIds),
    ]);

    const projectIds = Array.from(
      new Set((projOrgsRes.data ?? []).map((po) => po.project_id)),
    );
    const [visibleProjectsRes, creditsRes] = await Promise.all([
      projectIds.length > 0
        ? supabase
            .from("projects")
            .select("id")
            .in("id", projectIds)
            .eq("visibility", "public")
            .is("deleted_at", null)
        : Promise.resolve({ data: [], error: null }),
      projectIds.length > 0
        ? supabase
            .from("public_project_credits")
            .select("project_id, contributor_id")
            .in("project_id", projectIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    const visibleProjectIdSet = new Set((visibleProjectsRes.data ?? []).map((p) => p.id));

    const projectCountByOrgId: Record<string, number> = {};
    const professionalCountByOrgId: Record<string, number> = {};

    const organisations: OrganisationRecord[] = orgsRes.data.map((org) => {
      const locs = (locationsRes.data ?? []).filter((l) => l.organisation_id === org.id);
      const hq = locs.find((l) => l.is_headquarters) ?? locs[0];

      const orgMembers = (membersRes.data ?? []).filter(
        (m) => m.organisation_id === org.id,
      );
      const linkedProjectIds = new Set(
        (projOrgsRes.data ?? [])
          .filter(
            (po) =>
              po.organisation_id === org.id && visibleProjectIdSet.has(po.project_id),
          )
          .map((po) => po.project_id),
      );
      projectCountByOrgId[org.id] = linkedProjectIds.size;

      const collabIds = new Set<string>(orgMembers.map((m) => m.profile_id));
      for (const c of creditsRes.data ?? []) {
        if (c.contributor_id && linkedProjectIds.has(c.project_id)) {
          collabIds.add(c.contributor_id);
        }
      }
      professionalCountByOrgId[org.id] = collabIds.size;

      return {
        id: org.id,
        slug: org.slug,
        name: org.name,
        organisationType: mapDbOrgCategory(catSlugById.get(org.category_id)),
        headquartersLabel: hq?.label ?? "India",
        websiteLabel: (org.website_url ?? "").replace(/^https?:\/\//, ""),
        logoUrl: resolvePublicMediaUrl(
          org.logo_storage_path,
          "organisation-logos",
          DEFAULT_ORG_LOGO,
        ),
        focusSummary: org.focus_summary,
        description: org.description,
        team: orgMembers.map((m) => ({
          personId: m.profile_id,
          roleTitle: m.title || "Member",
          department: m.department || "Production",
        })),
      };
    });

    return {
      source: "supabase",
      organisations,
      projectCountByOrgId,
      professionalCountByOrgId,
    };
  } catch {
    return getDemoOrganisationsDataset();
  }
}

export async function getPublicOrganisationBySlug(
  slug: string,
): Promise<OrganisationDetailDataset | null> {
  const supabase = createSupabasePublicServerClient();

  if (supabase) {
    try {
      const { data: orgRow, error } = await supabase
        .from("organisations")
        .select(
          "id, slug, name, category_id, focus_summary, description, website_url, logo_storage_path",
        )
        .eq("slug", slug)
        .eq("visibility", "public")
        .maybeSingle();

      if (!error && orgRow) {
        const [catRes, locationsRes, membersRes, projOrgsRes, projCatsRes] =
          await Promise.all([
            supabase
              .from("organisation_categories")
              .select("slug")
              .eq("id", orgRow.category_id)
              .maybeSingle(),
            supabase
              .from("organisation_locations")
              .select("label, is_headquarters")
              .eq("organisation_id", orgRow.id),
            supabase
              .from("organisation_members")
              .select("profile_id, title, department")
              .eq("organisation_id", orgRow.id)
              .eq("status", "active"),
            supabase
              .from("project_organisations")
              .select("project_id")
              .eq("organisation_id", orgRow.id),
            supabase.from("project_categories").select("id, slug"),
          ]);

        const projectIds = Array.from(
          new Set((projOrgsRes.data ?? []).map((po) => po.project_id)),
        );
        const [projectsRes, creditsRes] = await Promise.all([
          projectIds.length > 0
            ? supabase
                .from("projects")
                .select(
                  "id, slug, title, category_id, release_year, release_status, logline, description, runtime_or_format, artwork_storage_path",
                )
                .in("id", projectIds)
                .eq("visibility", "public")
                .is("deleted_at", null)
                .order("release_year", { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          projectIds.length > 0
            ? supabase
                .from("public_project_credits")
                .select("contributor_id")
                .in("project_id", projectIds)
            : Promise.resolve({ data: [], error: null }),
        ]);

        const profileIds = Array.from(
          new Set([
            ...(membersRes.data ?? []).map((m) => m.profile_id),
            ...(creditsRes.data ?? [])
              .map((c) => c.contributor_id)
              .filter((id): id is string => Boolean(id)),
          ]),
        );

        const [profilesRes, rolesRes, profileLocationsRes] = await Promise.all([
          profileIds.length > 0
            ? supabase
                .from("profiles")
                .select("id, handle, display_name, avatar_storage_path")
                .in("id", profileIds)
                .eq("visibility", "public")
            : Promise.resolve({ data: [], error: null }),
          profileIds.length > 0
            ? supabase
                .from("profile_roles")
                .select("profile_id, role_id, is_primary")
                .in("profile_id", profileIds)
            : Promise.resolve({ data: [], error: null }),
          profileIds.length > 0
            ? supabase
                .from("profile_locations")
                .select("profile_id, label, is_primary")
                .in("profile_id", profileIds)
            : Promise.resolve({ data: [], error: null }),
        ]);

        const roleIds = Array.from(
          new Set((rolesRes.data ?? []).map((r) => r.role_id)),
        );
        const roleNamesRes =
          roleIds.length > 0
            ? await supabase
                .from("professional_roles")
                .select("id, name")
                .in("id", roleIds)
            : { data: [], error: null };

        const roleNameById = new Map(
          (roleNamesRes.data ?? []).map((r) => [r.id, r.name]),
        );
        const profileById = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
        const projCatById = new Map((projCatsRes.data ?? []).map((c) => [c.id, c.slug]));

        const locs = locationsRes.data ?? [];
        const hq = locs.find((l) => l.is_headquarters) ?? locs[0];

        const teamMembers: LiveOrganisationMemberSummary[] = (membersRes.data ?? [])
          .map((m) => {
            const prof = profileById.get(m.profile_id);
            if (!prof) return null;
            return {
              profileId: prof.id,
              handle: prof.handle,
              displayName: prof.display_name,
              avatarUrl: resolvePublicMediaUrl(
                prof.avatar_storage_path,
                "profile-avatars",
                DEFAULT_AVATAR,
              ),
              roleTitle: m.title || "Member",
              department: m.department || "Production",
            };
          })
          .filter((item): item is LiveOrganisationMemberSummary => item !== null);

        const associatedProfessionals = profileIds
          .map((pid) => {
            const prof = profileById.get(pid);
            if (!prof) return null;
            const pRoles = (rolesRes.data ?? []).filter((r) => r.profile_id === pid);
            const primaryRole = pRoles.find((r) => r.is_primary) ?? pRoles[0];
            const pLocs = (profileLocationsRes.data ?? []).filter(
              (l) => l.profile_id === pid,
            );
            const primaryLoc = pLocs.find((l) => l.is_primary) ?? pLocs[0];
            return {
              id: prof.id,
              handle: prof.handle,
              displayName: prof.display_name,
              primaryDiscipline:
                (primaryRole ? roleNameById.get(primaryRole.role_id) : undefined) ??
                "Creative Practitioner",
              locationLabel: primaryLoc?.label ?? "India",
              avatarUrl: resolvePublicMediaUrl(
                prof.avatar_storage_path,
                "profile-avatars",
                DEFAULT_AVATAR,
              ),
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        const projects: ProjectRecord[] = (projectsRes.data ?? []).map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          medium: (projCatById.get(p.category_id) ?? "other") as ProjectRecord["medium"],
          releaseYear: p.release_year,
          releaseStatus: p.release_status,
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
          associatedOrganisationIds: [orgRow.id],
        }));

        return {
          source: "supabase",
          organisation: {
            id: orgRow.id,
            slug: orgRow.slug,
            name: orgRow.name,
            organisationType: mapDbOrgCategory(catRes.data?.slug),
            headquartersLabel: hq?.label ?? "India",
            websiteLabel: (orgRow.website_url ?? "").replace(/^https?:\/\//, ""),
            logoUrl: resolvePublicMediaUrl(
              orgRow.logo_storage_path,
              "organisation-logos",
              DEFAULT_ORG_LOGO,
            ),
            focusSummary: orgRow.focus_summary,
            description: orgRow.description,
            team: teamMembers.map((t) => ({
              personId: t.profileId,
              roleTitle: t.roleTitle,
              department: t.department,
            })),
          },
          teamMembers,
          projects,
          associatedProfessionals,
        };
      }

      const { count } = await supabase
        .from("organisations")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public");

      if ((count ?? 0) > 0) {
        return null;
      }
    } catch {
      // fall through only if unconfigured/unseeded
    }
  }

  const demoOrg = getOrganisationBySlug(slug);
  if (!demoOrg) return null;

  const teamMembers: LiveOrganisationMemberSummary[] = demoOrg.team
    .map((m) => {
      const person = getPersonById(m.personId);
      if (!person) return null;
      return {
        profileId: person.id,
        handle: person.handle,
        displayName: person.displayName,
        avatarUrl: person.avatarUrl,
        roleTitle: m.roleTitle,
        department: m.department,
      };
    })
    .filter((item): item is LiveOrganisationMemberSummary => item !== null);

  return {
    source: "demo",
    organisation: demoOrg,
    teamMembers,
    projects: getProjectsForOrganisation(demoOrg.id),
    associatedProfessionals: getProfessionalsForOrganisation(demoOrg.id),
  };
}
