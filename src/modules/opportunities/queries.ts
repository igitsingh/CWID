import { DEMO_OPPORTUNITIES } from "@/data/demo";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import type { OpportunityRecord } from "./types";

export interface OpportunitiesDirectoryDataset {
  readonly source: "supabase" | "demo";
  readonly opportunities: readonly OpportunityRecord[];
}

function formatDeadlineLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function getPublicOpportunitiesDirectory(): Promise<OpportunitiesDirectoryDataset> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return { source: "demo", opportunities: DEMO_OPPORTUNITIES };
  }

  try {
    const { data: oppRows, error } = await supabase
      .from("opportunities")
      .select(
        "id, slug, title, issuer_kind, issuer_organisation_id, issuer_profile_id, engagement_format, compensation_kind, compensation_summary, location_model, location_label, timeline_window, scope_summary, application_deadline",
      )
      .eq("status", "open")
      .order("application_deadline", { ascending: true })
      .limit(100);

    if (error || !oppRows || oppRows.length === 0) {
      return { source: "demo", opportunities: DEMO_OPPORTUNITIES };
    }

    const oppIds = oppRows.map((o) => o.id);
    const orgIds = Array.from(
      new Set(
        oppRows
          .map((o) => o.issuer_organisation_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );
    const profileIds = Array.from(
      new Set(
        oppRows
          .map((o) => o.issuer_profile_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const [orgsRes, profilesRes, rolesRes, skillsRes] = await Promise.all([
      orgIds.length > 0
        ? supabase
            .from("organisations")
            .select("id, slug, name")
            .in("id", orgIds)
            .eq("visibility", "public")
        : Promise.resolve({ data: [], error: null }),
      profileIds.length > 0
        ? supabase
            .from("profiles")
            .select("id, handle, display_name")
            .in("id", profileIds)
            .eq("visibility", "public")
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("opportunity_roles")
        .select("opportunity_id, role_title")
        .in("opportunity_id", oppIds),
      supabase
        .from("opportunity_skills")
        .select("opportunity_id, skill_id")
        .in("opportunity_id", oppIds),
    ]);

    const skillIds = Array.from(
      new Set((skillsRes.data ?? []).map((s) => s.skill_id)),
    );
    const skillNamesRes =
      skillIds.length > 0
        ? await supabase.from("skills").select("id, name").in("id", skillIds)
        : { data: [], error: null };

    const orgById = new Map((orgsRes.data ?? []).map((o) => [o.id, o]));
    const profileById = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
    const skillNameById = new Map(
      (skillNamesRes.data ?? []).map((s) => [s.id, s.name]),
    );

    const opportunities: OpportunityRecord[] = oppRows.map((row) => {
      const org = row.issuer_organisation_id
        ? orgById.get(row.issuer_organisation_id)
        : undefined;
      const person = row.issuer_profile_id
        ? profileById.get(row.issuer_profile_id)
        : undefined;

      const deliverables = [
        ...(rolesRes.data ?? [])
          .filter((r) => r.opportunity_id === row.id)
          .map((r) => r.role_title),
        ...(skillsRes.data ?? [])
          .filter((s) => s.opportunity_id === row.id)
          .map((s) => skillNameById.get(s.skill_id))
          .filter((name): name is string => Boolean(name)),
      ];

      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        issuerName:
          row.issuer_kind === "organisation"
            ? (org?.name ?? "WIP Organisation")
            : (person?.display_name ?? "WIP Member"),
        issuerKind: row.issuer_kind,
        issuerSlug:
          row.issuer_kind === "organisation"
            ? (org?.slug ?? "")
            : (person?.handle ?? ""),
        engagementFormat: row.engagement_format,
        compensationKind: row.compensation_kind,
        compensationSummary: row.compensation_summary,
        locationModel: row.location_model,
        locationLabel: row.location_label,
        timelineWindow: row.timeline_window,
        deadlineLabel: formatDeadlineLabel(row.application_deadline),
        deadlineIso: row.application_deadline,
        scopeSummary: row.scope_summary,
        deliverables:
          deliverables.length > 0 ? deliverables : [row.timeline_window || "Production brief"],
      };
    });

    return { source: "supabase", opportunities };
  } catch {
    return { source: "demo", opportunities: DEMO_OPPORTUNITIES };
  }
}
