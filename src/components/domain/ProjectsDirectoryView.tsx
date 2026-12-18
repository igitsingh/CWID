"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, RotateCcw, Users } from "lucide-react";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import type { OrganisationRecord } from "@/modules/organisations";
import type { ProjectMedium, ProjectRecord } from "@/modules/projects";
import type { LiveCreditRecord } from "@/modules/projects/queries";
import { Badge, Button, SelectField, Surface } from "@/components/ui";

export interface ProjectsDirectoryViewProps {
  readonly initialProjects: readonly ProjectRecord[];
  readonly creditsByProjectId: Readonly<Record<string, readonly LiveCreditRecord[]>>;
  readonly organisationsById: Readonly<Record<string, OrganisationRecord>>;
  readonly dataSource: "supabase" | "demo";
}

const ALL_CATEGORIES: readonly { value: ProjectMedium; label: string }[] = [
  { value: "film", label: "Film" },
  { value: "documentary", label: "Documentary" },
  { value: "advertisement", label: "Advertisement" },
  { value: "brand_film", label: "Brand Film" },
  { value: "digital_series", label: "Digital Series" },
  { value: "youtube_production", label: "YouTube Production" },
  { value: "podcast", label: "Podcast" },
  { value: "photography_campaign", label: "Photography Campaign" },
  { value: "publication", label: "Publication" },
  { value: "other", label: "Other Creative Work" },
];

export function ProjectsDirectoryView({
  initialProjects,
  creditsByProjectId,
  organisationsById,
  dataSource,
}: ProjectsDirectoryViewProps) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | ProjectMedium>("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"year_desc" | "year_asc" | "title_asc">("year_desc");

  const years = useMemo(
    () =>
      Array.from(new Set(initialProjects.map((p) => String(p.releaseYear)))).sort(
        (a, b) => Number(b) - Number(a),
      ),
    [initialProjects],
  );

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = initialProjects.filter((project) => {
      if (categoryFilter !== "all" && project.medium !== categoryFilter) {
        return false;
      }

      if (yearFilter !== "all" && String(project.releaseYear) !== yearFilter) {
        return false;
      }

      if (q) {
        const credits = creditsByProjectId[project.id] ?? [];
        const orgs = [
          project.commissioningOrganisationId
            ? organisationsById[project.commissioningOrganisationId]?.name
            : null,
          project.productionOrganisationId
            ? organisationsById[project.productionOrganisationId]?.name
            : null,
        ].filter(Boolean);

        const haystack = [
          project.title,
          PROJECT_MEDIUM_LABELS[project.medium],
          project.logline,
          project.description,
          ...credits.map((c) => `${c.contributorName} ${c.roleTitle}`),
          ...orgs,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "year_desc") {
        if (b.releaseYear !== a.releaseYear) return b.releaseYear - a.releaseYear;
        return a.title.localeCompare(b.title);
      }
      if (sortBy === "year_asc") {
        if (a.releaseYear !== b.releaseYear) return a.releaseYear - b.releaseYear;
        return a.title.localeCompare(b.title);
      }
      return a.title.localeCompare(b.title);
    });
  }, [categoryFilter, creditsByProjectId, initialProjects, organisationsById, query, sortBy, yearFilter]);

  const hasActiveFilters =
    query.trim() !== "" || categoryFilter !== "all" || yearFilter !== "all";

  function resetFilters() {
    setQuery("");
    setCategoryFilter("all");
    setYearFilter("all");
    setSortBy("year_desc");
  }

  return (
    <div className="space-y-8">
      <Surface className="p-5 sm:p-6 space-y-5">
        <search>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <label
                htmlFor="projects-search"
                className="text-xs font-medium text-ink-secondary"
              >
                Search projects, contributors, or organisations
              </label>
              <input
                id="projects-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Documentary, Meridian, Mei-Ling, Podcast…"
                className="min-block-size-[2.5rem] w-full rounded-[6px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-secondary hover:border-rule-strong focus:border-accent"
              />
            </div>

            <SelectField
              label="Category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "all" | ProjectMedium)
              }
              options={[
                { value: "all", label: "All categories" },
                ...ALL_CATEGORIES,
              ]}
            />

            <SelectField
              label="Release Year"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              options={[
                { value: "all", label: "All years" },
                ...years.map((year) => ({ value: year, label: year })),
              ]}
            />
          </div>
        </search>

        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Quick category filter"
        >
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            aria-pressed={categoryFilter === "all"}
            className={`rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors ${
              categoryFilter === "all"
                ? "border-accent bg-accent text-accent-ink"
                : "border-rule bg-canvas text-ink-secondary hover:border-rule-strong hover:text-ink"
            }`}
          >
            All ({initialProjects.length})
          </button>
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategoryFilter(cat.value)}
              aria-pressed={categoryFilter === cat.value}
              className={`rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                categoryFilter === cat.value
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-rule bg-canvas text-ink-secondary hover:border-rule-strong hover:text-ink"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <p role="status" aria-live="polite" className="text-sm text-ink-secondary">
            Showing <strong className="text-ink">{filteredProjects.length}</strong>{" "}
            of {initialProjects.length}{" "}
            {dataSource === "supabase" ? "projects" : "demonstration projects"}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="projects-sort"
                className="text-xs font-medium text-ink-secondary"
              >
                Sort by
              </label>
              <select
                id="projects-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as "year_desc" | "year_asc" | "title_asc",
                  )
                }
                className="rounded-[6px] border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink"
              >
                <option value="year_desc">Newest First</option>
                <option value="year_asc">Oldest First</option>
                <option value="title_asc">Title (A–Z)</option>
              </select>
            </div>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw aria-hidden="true" className="size-3.5" />
                <span>Reset</span>
              </Button>
            ) : null}
          </div>
        </div>
      </Surface>

      {filteredProjects.length === 0 ? (
        <Surface className="p-10 text-center space-y-3">
          <h2 className="type-h3 text-ink">No matching projects</h2>
          <p className="text-sm text-ink-secondary">
            Clear your filters to explore all {initialProjects.length} creative projects.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Show all projects
            </Button>
          </div>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredProjects.map((project) => {
            const credits = creditsByProjectId[project.id] ?? [];
            const commissioningOrg = project.commissioningOrganisationId
              ? organisationsById[project.commissioningOrganisationId]
              : null;
            const productionOrg = project.productionOrganisationId
              ? organisationsById[project.productionOrganisationId]
              : null;
            const primaryOrg = commissioningOrg ?? productionOrg;

            return (
              <article
                key={project.id}
                className="flex flex-col justify-between overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(23,23,23,0.05)]"
              >
                <div>
                  <Link href={`/projects/${project.slug}`} className="block">
                    <Image
                      src={project.artworkUrl}
                      alt={`${project.title} project artwork`}
                      width={1920}
                      height={1080}
                      unoptimized
                      className="block w-full h-auto border-b border-rule bg-surface-muted"
                    />
                  </Link>

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="outline">
                        {PROJECT_MEDIUM_LABELS[project.medium]}
                      </Badge>
                      <span className="font-mono text-xs text-ink-secondary">
                        {project.releaseYear}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl font-medium text-ink">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="hover:text-accent"
                      >
                        {project.title}
                      </Link>
                    </h2>

                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {project.logline}
                    </p>
                  </div>
                </div>

                <div className="border-t border-rule bg-surface-muted/50 px-5 py-4 space-y-3 text-xs">
                  {primaryOrg ? (
                    <p className="text-ink-secondary">
                      With{" "}
                      <Link
                        href={`/organisations/${primaryOrg.slug}`}
                        className="font-medium text-ink hover:text-accent hover:underline"
                      >
                        {primaryOrg.name}
                      </Link>
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
                      <Users aria-hidden="true" className="size-3.5" />
                      <span>
                        {credits.length} contributor{credits.length === 1 ? "" : "s"}
                      </span>
                    </span>

                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                    >
                      <span>View credits</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-rule pt-2.5">
                    {credits.slice(0, 3).map((credit) =>
                      credit.contributorHandle ? (
                        <Link
                          key={credit.id}
                          href={`/people/${credit.contributorHandle}`}
                          className="font-medium text-ink-secondary hover:text-accent hover:underline"
                        >
                          {credit.contributorName}
                        </Link>
                      ) : (
                        <span
                          key={credit.id}
                          className="font-medium text-ink-secondary"
                        >
                          {credit.contributorName}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
