import { DEMO_PEOPLE } from "@/data/demo";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import { getPublicOpportunitiesDirectory } from "@/modules/opportunities/queries";
import { getPublicOrganisationsDirectory } from "@/modules/organisations/queries";
import { getPublicPeopleDirectory } from "@/modules/people/queries";
import { getPublicProjectsDirectory } from "@/modules/projects/queries";
import type { PersonProfile } from "@/modules/people";
import type { OrganisationRecord } from "@/modules/organisations";
import type { OpportunityRecord } from "@/modules/opportunities";
import type { LiveCreditRecord } from "@/modules/projects/queries";
import type { ProjectRecord } from "@/modules/projects";

export interface HeaderSearchPersonSummary {
  readonly id: string;
  readonly handle: string;
  readonly displayName: string;
  readonly primaryDiscipline: string;
  readonly locationLabel: string;
  readonly avatarUrl: string;
}

export interface GlobalSearchDataset {
  readonly source: "supabase" | "demo";
  readonly people: readonly PersonProfile[];
  readonly projects: readonly ProjectRecord[];
  readonly creditsByProjectId: Readonly<Record<string, readonly LiveCreditRecord[]>>;
  readonly organisations: readonly OrganisationRecord[];
  readonly opportunities: readonly OpportunityRecord[];
}

export async function getHeaderSearchPeople(): Promise<readonly HeaderSearchPersonSummary[]> {
  const supabase = createSupabasePublicServerClient();
  if (supabase) {
    try {
      const { data: rows, error } = await supabase
        .from("profiles")
        .select("id, handle, display_name, headline, avatar_storage_path")
        .eq("visibility", "public")
        .order("display_name", { ascending: true })
        .limit(50);

      if (!error && rows && rows.length > 0) {
        return rows.map((row) => ({
          id: row.id,
          handle: row.handle,
          displayName: row.display_name,
          primaryDiscipline: row.headline || "Creative Practitioner",
          locationLabel: "WIP Member",
          avatarUrl: resolvePublicMediaUrl(
            row.avatar_storage_path,
            "profile-avatars",
            "/media/people/sachin-singh.png",
          ),
        }));
      }
    } catch {
      // fall through cleanly
    }
  }

  return DEMO_PEOPLE.map((p) => ({
    id: p.id,
    handle: p.handle,
    displayName: p.displayName,
    primaryDiscipline: p.primaryDiscipline,
    locationLabel: p.locationLabel,
    avatarUrl: p.avatarUrl,
  }));
}

export async function getGlobalSearchDataset(): Promise<GlobalSearchDataset> {
  const [peopleRes, projectsRes, orgsRes, oppsRes] = await Promise.all([
    getPublicPeopleDirectory(),
    getPublicProjectsDirectory(),
    getPublicOrganisationsDirectory(),
    getPublicOpportunitiesDirectory(),
  ]);

  const anySupabase =
    peopleRes.source === "supabase" ||
    projectsRes.source === "supabase" ||
    orgsRes.source === "supabase" ||
    oppsRes.source === "supabase";

  return {
    source: anySupabase ? "supabase" : "demo",
    people: peopleRes.records.map((r) => r.person),
    projects: projectsRes.projects,
    creditsByProjectId: projectsRes.creditsByProjectId,
    organisations: orgsRes.organisations,
    opportunities: oppsRes.opportunities,
  };
}
