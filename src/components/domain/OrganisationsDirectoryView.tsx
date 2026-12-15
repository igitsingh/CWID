"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowUpRight, Globe, MapPin, RotateCcw } from "lucide-react";
import {
  DEMO_ORGANISATIONS,
  ORGANISATION_TYPE_LABELS,
  getProfessionalsForOrganisation,
  getProjectsForOrganisation,
} from "@/data/demo";
import type { OrganisationType } from "@/modules/organisations";
import { Badge, Button, SelectField, Surface } from "@/components/ui";

const ORG_TYPES: readonly { value: OrganisationType; label: string }[] = [
  { value: "production_house", label: "Production House" },
  { value: "studio", label: "Studio" },
  { value: "agency", label: "Creative Agency" },
  { value: "publisher", label: "Publisher" },
  { value: "creator_business", label: "Creator-Led Business" },
  { value: "brand", label: "Brand" },
];

export function OrganisationsDirectoryView() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | OrganisationType>("all");

  const filteredOrgs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_ORGANISATIONS.filter((org) => {
      if (typeFilter !== "all" && org.organisationType !== typeFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          org.name,
          ORGANISATION_TYPE_LABELS[org.organisationType],
          org.headquartersLabel,
          org.focusSummary,
          org.description,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [query, typeFilter]);

  const hasFilters = query.trim() !== "" || typeFilter !== "all";

  return (
    <div className="space-y-8">
      <Surface tone="muted" className="p-5 sm:p-6 space-y-4">
        <search>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label
                htmlFor="orgs-search"
                className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted"
              >
                Search organisations by name, city, or discipline
              </label>
              <input
                id="orgs-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. North Pier, Paris, Documentary, Studio…"
                className="min-block-size-[2.5rem] w-full rounded-[2px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted hover:border-rule-strong focus:border-accent"
              />
            </div>

            <SelectField
              label="Organisation Type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | OrganisationType)
              }
              options={[
                { value: "all", label: "All organisation types" },
                ...ORG_TYPES,
              ]}
            />
          </div>
        </search>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <p role="status" aria-live="polite" className="text-xs text-ink-secondary">
            Showing <strong>{filteredOrgs.length}</strong> of{" "}
            {DEMO_ORGANISATIONS.length} demonstration organisations
          </p>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setTypeFilter("all");
              }}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              <span>Reset</span>
            </Button>
          ) : null}
        </div>
      </Surface>

      {filteredOrgs.length === 0 ? (
        <Surface className="p-8 text-center space-y-3">
          <h2 className="type-h3 text-ink">No matching organisations</h2>
          <p className="text-sm text-ink-secondary">
            Clear your search or select another organisation type.
          </p>
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery("");
                setTypeFilter("all");
              }}
            >
              Show all organisations
            </Button>
          </div>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filteredOrgs.map((org) => {
            const projects = getProjectsForOrganisation(org.id);
            const professionals = getProfessionalsForOrganisation(org.id);

            return (
              <article
                key={org.id}
                className="flex flex-col justify-between rounded-[2px] border border-rule bg-surface p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <Link href={`/organisations/${org.slug}`} className="shrink-0">
                      <Image
                        src={org.logoUrl}
                        alt={`${org.name} emblem`}
                        width={64}
                        height={64}
                        unoptimized
                        className="size-16 rounded-[2px] border border-rule object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <Badge tone="outline">
                        {ORGANISATION_TYPE_LABELS[org.organisationType]}
                      </Badge>
                      <h2 className="font-display text-2xl font-medium text-ink">
                        <Link
                          href={`/organisations/${org.slug}`}
                          className="hover:text-accent"
                        >
                          {org.name}
                        </Link>
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin aria-hidden="true" className="size-3.5" />
                          <span>{org.headquartersLabel}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Globe aria-hidden="true" className="size-3.5" />
                          <span>{org.websiteLabel}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {org.focusSummary}
                  </p>
                </div>

                <div className="mt-5 border-t border-rule pt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-1.5">
                    <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted">
                      Selected Projects ({projects.length}) · Associated Crew (
                      {professionals.length})
                    </p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      {projects.slice(0, 3).map((project) => (
                        <li key={project.id}>
                          <Link
                            href={`/projects/${project.slug}`}
                            className="font-medium text-ink hover:text-accent hover:underline"
                          >
                            {project.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/organisations/${org.slug}`}
                    className="inline-flex items-center gap-1 shrink-0 font-mono text-xs font-medium text-accent hover:underline"
                  >
                    <span>Organisation profile</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
