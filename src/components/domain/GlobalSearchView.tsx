"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
} from "@/lib/labels";
import type { GlobalSearchDataset } from "@/modules/search/queries";
import { Badge, SearchField, Surface } from "@/components/ui";

export interface GlobalSearchViewProps {
  readonly dataset: GlobalSearchDataset;
}

export function GlobalSearchView({ dataset }: GlobalSearchViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get("q") ?? "";

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        people: dataset.people,
        projects: dataset.projects,
        organisations: dataset.organisations,
        opportunities: dataset.opportunities,
      };
    }

    return {
      people: dataset.people.filter((p) =>
        [
          p.displayName,
          p.handle,
          p.headline,
          p.primaryDiscipline,
          ...p.secondaryDisciplines,
          p.locationLabel,
          ...p.skills,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      ),
      projects: dataset.projects.filter((project) => {
        const credits = dataset.creditsByProjectId[project.id] ?? [];
        return [
          project.title,
          PROJECT_MEDIUM_LABELS[project.medium],
          String(project.releaseYear),
          project.logline,
          project.description,
          ...credits.map((c) => `${c.contributorName} ${c.roleTitle}`),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q);
      }),
      organisations: dataset.organisations.filter((org) =>
        [
          org.name,
          ORGANISATION_TYPE_LABELS[org.organisationType],
          org.headquartersLabel,
          org.focusSummary,
          org.description,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      ),
      opportunities: dataset.opportunities.filter((opp) =>
        [
          opp.title,
          opp.issuerName,
          ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat],
          opp.locationLabel,
          opp.compensationSummary,
          opp.scopeSummary,
          ...opp.deliverables,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      ),
    };
  }, [dataset, query]);

  const totalCount =
    results.people.length +
    results.projects.length +
    results.organisations.length +
    results.opportunities.length;

  return (
    <div className="space-y-10">
      <Surface tone="muted" className="p-5 sm:p-6 space-y-3">
        <SearchField
          initialQuery={query}
          label="Search across WIP"
          placeholder="Search by person, craft, project title, organisation, or opportunity…"
          onQuerySubmit={(nextQuery) => {
            const target = nextQuery
              ? `/search?q=${encodeURIComponent(nextQuery)}`
              : "/search";
            router.push(target);
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
          <p role="status" aria-live="polite">
            {query.trim()
              ? `Showing ${totalCount} matching record${totalCount === 1 ? "" : "s"} for "${query.trim()}".`
              : `Browsing all ${totalCount} ${dataset.source === "supabase" ? "live" : "demonstration"} records across People, Projects, Organisations, and Opportunities.`}
          </p>
          {query.trim() ? (
            <button
              type="button"
              onClick={() => router.push("/search")}
              className="font-mono text-xs text-accent hover:underline"
            >
              Clear query
            </button>
          ) : null}
        </div>
      </Surface>

      {totalCount === 0 ? (
        <Surface className="p-8 text-center space-y-2">
          <h2 className="type-h3 text-ink">No matching records</h2>
          <p className="text-sm text-ink-secondary">
            Try searching for a craft (e.g. &ldquo;16mm&rdquo;, &ldquo;Editor&rdquo;, &ldquo;Sound&rdquo;), a city, or a project title like &ldquo;Kiln&rdquo;.
          </p>
        </Surface>
      ) : (
        <div className="space-y-10">
          {/* People */}
          {results.people.length > 0 ? (
            <section aria-labelledby="search-people" className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-rule pb-2">
                <h2 id="search-people" className="type-h2 text-ink">
                  People ({results.people.length})
                </h2>
                <Link href="/people" className="font-mono text-xs text-accent hover:underline">
                  Full directory
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {results.people.map((person) => (
                  <Link
                    key={person.id}
                    href={`/people/${person.handle}`}
                    className="group flex items-start gap-4 rounded-[6px] border border-rule bg-surface p-4 shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-colors hover:border-rule-strong hover:bg-surface-muted/40"
                  >
                    <Image
                      src={person.avatarUrl}
                      alt={person.displayName}
                      width={56}
                      height={56}
                      unoptimized
                      className="size-14 shrink-0 rounded-[2px] border border-rule object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-ink group-hover:text-accent">
                          {person.displayName}
                        </p>
                        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" />
                      </div>
                      <p className="text-xs font-medium text-accent">{person.primaryDiscipline}</p>
                      <p className="text-xs text-ink-muted">
                        {person.locationLabel} · {AVAILABILITY_LABELS[person.availability]}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {/* Projects */}
          {results.projects.length > 0 ? (
            <section aria-labelledby="search-projects" className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-rule pb-2">
                <h2 id="search-projects" className="type-h2 text-ink">
                  Projects ({results.projects.length})
                </h2>
                <Link href="/projects" className="font-mono text-xs text-accent hover:underline">
                  Full database
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {results.projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="group grid grid-cols-1 gap-4 rounded-[6px] border border-rule bg-surface p-4 shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-colors hover:border-rule-strong hover:bg-surface-muted/40 sm:grid-cols-12"
                  >
                    <Image
                      src={project.artworkUrl}
                      alt={`${project.title} project artwork`}
                      width={1920}
                      height={1080}
                      unoptimized
                      className="block w-full h-auto rounded-[4px] border border-rule bg-surface-muted sm:col-span-5 self-center"
                    />
                    <div className="flex flex-col justify-between gap-2 sm:col-span-7">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="outline">
                            {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
                          </Badge>
                          <ArrowUpRight aria-hidden="true" className="size-3.5 text-ink-muted" />
                        </div>
                        <p className="font-display text-lg font-medium text-ink group-hover:text-accent">
                          {project.title}
                        </p>
                        <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {project.logline}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {/* Organisations */}
          {results.organisations.length > 0 ? (
            <section aria-labelledby="search-orgs" className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-rule pb-2">
                <h2 id="search-orgs" className="type-h2 text-ink">
                  Organisations ({results.organisations.length})
                </h2>
                <Link href="/organisations" className="font-mono text-xs text-accent hover:underline">
                  Full directory
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {results.organisations.map((org) => (
                  <Link
                    key={org.id}
                    href={`/organisations/${org.slug}`}
                    className="group flex items-start gap-4 rounded-[6px] border border-rule bg-surface p-4 shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-colors hover:border-rule-strong hover:bg-surface-muted/40"
                  >
                    <Image
                      src={org.logoUrl}
                      alt={`${org.name} emblem`}
                      width={52}
                      height={52}
                      unoptimized
                      className="size-13 shrink-0 rounded-[2px] border border-rule object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-semibold text-ink group-hover:text-accent">
                        {org.name}
                      </p>
                      <p className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">
                        {ORGANISATION_TYPE_LABELS[org.organisationType]}
                      </p>
                      <p className="text-xs text-ink-secondary">{org.headquartersLabel}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {/* Opportunities */}
          {results.opportunities.length > 0 ? (
            <section aria-labelledby="search-opps" className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-rule pb-2">
                <h2 id="search-opps" className="type-h2 text-ink">
                  Opportunities ({results.opportunities.length})
                </h2>
                <Link href="/opportunities" className="font-mono text-xs text-accent hover:underline">
                  All opportunities
                </Link>
              </div>
              <div className="divide-y divide-rule border border-rule bg-surface">
                {results.opportunities.map((opp) => (
                  <Link
                    key={opp.id}
                    href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                    className="group flex flex-col gap-2 p-4 transition-colors hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={opp.compensationKind === "paid" ? "accent" : "editorial"}>
                          {opp.compensationKind === "paid" ? "Paid" : "Unpaid Collaboration"}
                        </Badge>
                        <Badge tone="outline">
                          {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat]}
                        </Badge>
                      </div>
                      <p className="font-semibold text-ink group-hover:text-accent">
                        {opp.title}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {opp.issuerName} · {opp.locationLabel}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-ink-muted">
                      Deadline: {opp.deadlineLabel}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
