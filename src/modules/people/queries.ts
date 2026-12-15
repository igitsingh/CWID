import {
  DEMO_PEOPLE,
  getCreditsForPerson,
  getProjectById,
} from "@/data/demo";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import type { CraftCategory, PersonProfile } from "./types";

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

/**
 * Phase 8 Read-Only Integration Slice:
 * Queries public profiles, disciplines, skills, locations, and non-confidential credits
 * via the anonymous RLS-enforced Supabase client when configured.
 * Falls back cleanly to Milestone 2 demonstration records when Supabase env vars are unset.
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

    if (profilesError) {
      return {
        source: "demo",
        records: getDemoDirectoryRecords(),
      };
    }

    if (!profileRows || profileRows.length === 0) {
      return {
        source: "supabase",
        records: [],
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

      const extractRole = (rel: unknown): { name: string; category: CraftCategory } | null => {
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
      };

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
        "Location undisclosed";

      const avatarUrl =
        row.avatar_storage_path && row.avatar_storage_path.startsWith("/")
          ? row.avatar_storage_path
          : "/media/people/sachin-singh.png";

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

    const liveHandles = new Set(records.map((r) => r.person.handle));
    const demoFallback = getDemoDirectoryRecords().filter(
      (d) => !liveHandles.has(d.person.handle),
    );

    return {
      source: "supabase",
      records: [...records, ...demoFallback],
    };
  } catch {
    return {
      source: "demo",
      records: getDemoDirectoryRecords(),
    };
  }
}
