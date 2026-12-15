"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, MapPin, RotateCcw } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  DEMO_PEOPLE,
  getCreditsForPerson,
  getProjectById,
} from "@/data/demo";
import type { PeopleDirectoryRecord } from "@/modules/people/queries";
import { Badge, Button, SelectField, Surface } from "@/components/ui";

function buildDefaultRecords(): readonly PeopleDirectoryRecord[] {
  return DEMO_PEOPLE.map((person) => ({
    person,
    credits: getCreditsForPerson(person.id)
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
      .filter((item): item is NonNullable<typeof item> => item !== null),
  }));
}

interface PeopleDirectoryViewProps {
  readonly initialRecords?: readonly PeopleDirectoryRecord[];
  readonly dataSource?: "supabase" | "demo";
}

export function PeopleDirectoryView({
  initialRecords,
  dataSource = "demo",
}: PeopleDirectoryViewProps) {
  const records = useMemo(
    () => initialRecords ?? buildDefaultRecords(),
    [initialRecords],
  );
  const [query, setQuery] = useState("");
  const [disciplineFilter, setDisciplineFilter] = useState("all");
  const [skillFilter, setSkillFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name_asc" | "credits_desc">("credits_desc");

  const disciplines = useMemo(
    () =>
      Array.from(
        new Set(
          records.flatMap(({ person }) => [
            person.primaryDiscipline,
            ...person.secondaryDisciplines,
          ]),
        ),
      ).sort(),
    [records],
  );

  const skills = useMemo(
    () => Array.from(new Set(records.flatMap(({ person }) => person.skills))).sort(),
    [records],
  );

  const locations = useMemo(
    () => Array.from(new Set(records.map(({ person }) => person.locationLabel))).sort(),
    [records],
  );

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = records.filter(({ person }) => {
      if (q) {
        const haystack = [
          person.displayName,
          person.headline,
          person.primaryDiscipline,
          ...person.secondaryDisciplines,
          ...person.skills,
          person.locationLabel,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (disciplineFilter !== "all") {
        const personDisciplines = [
          person.primaryDiscipline,
          ...person.secondaryDisciplines,
        ];
        if (!personDisciplines.includes(disciplineFilter)) return false;
      }

      if (skillFilter !== "all" && !person.skills.includes(skillFilter)) {
        return false;
      }

      if (
        locationFilter !== "all" &&
        person.locationLabel !== locationFilter
      ) {
        return false;
      }

      if (
        availabilityFilter !== "all" &&
        person.availability !== availabilityFilter
      ) {
        return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "credits_desc") {
        const diff = b.credits.length - a.credits.length;
        if (diff !== 0) return diff;
      }
      return a.person.displayName.localeCompare(b.person.displayName);
    });
  }, [
    availabilityFilter,
    disciplineFilter,
    locationFilter,
    query,
    records,
    skillFilter,
    sortBy,
  ]);

  const hasActiveFilters =
    query.trim() !== "" ||
    disciplineFilter !== "all" ||
    skillFilter !== "all" ||
    locationFilter !== "all" ||
    availabilityFilter !== "all";

  function resetFilters() {
    setQuery("");
    setDisciplineFilter("all");
    setSkillFilter("all");
    setLocationFilter("all");
    setAvailabilityFilter("all");
    setSortBy("credits_desc");
  }

  return (
    <div className="space-y-8">
      <Surface className="p-5 sm:p-6 space-y-5">
        <search>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <label
                htmlFor="people-search"
                className="text-xs font-medium text-ink-secondary"
              >
                Search by name or discipline
              </label>
              <input
                id="people-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Tomasz, Cinematographer, 16mm…"
                className="min-block-size-[2.5rem] w-full rounded-[6px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-secondary hover:border-rule-strong focus:border-accent"
              />
            </div>

            <SelectField
              label="Profession"
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              options={[
                { value: "all", label: "All professions" },
                ...disciplines.map((d) => ({ value: d, label: d })),
              ]}
            />

            <SelectField
              label="Skill / Tool"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              options={[
                { value: "all", label: "All skills" },
                ...skills.map((s) => ({ value: s, label: s })),
              ]}
            />

            <SelectField
              label="Location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              options={[
                { value: "all", label: "All locations" },
                ...locations.map((loc) => ({ value: loc, label: loc })),
              ]}
            />

            <SelectField
              label="Availability"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              options={[
                { value: "all", label: "Any availability" },
                { value: "open_to_work", label: "Open to work" },
                { value: "selective", label: "Selective availability" },
                { value: "booked", label: "Currently booked" },
              ]}
            />
          </div>
        </search>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <p role="status" aria-live="polite" className="text-sm text-ink-secondary">
            Showing <strong className="text-ink">{filteredRecords.length}</strong>{" "}
            of {records.length}{" "}
            {dataSource === "supabase" ? "public profiles" : "demonstration professionals"}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="people-sort"
                className="text-xs font-medium text-ink-secondary"
              >
                Sort by
              </label>
              <select
                id="people-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "name_asc" | "credits_desc")
                }
                className="rounded-[6px] border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink"
              >
                <option value="credits_desc">Most Credited Projects</option>
                <option value="name_asc">Name (A–Z)</option>
              </select>
            </div>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw aria-hidden="true" className="size-3.5" />
                <span>Reset filters</span>
              </Button>
            ) : null}
          </div>
        </div>
      </Surface>

      {filteredRecords.length === 0 ? (
        <Surface className="p-10 text-center space-y-3">
          <h2 className="type-h3 text-ink">No professionals match these filters</h2>
          <p className="text-sm text-ink-secondary">
            Try clearing one of the profession, skill, location, or availability filters.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset all filters
            </Button>
          </div>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredRecords.map(({ person, credits }) => {
            return (
              <article
                key={person.id}
                className="flex flex-col justify-between overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(23,23,23,0.05)]"
              >
                <div className="p-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <Link href={`/people/${person.handle}`} className="shrink-0">
                      <Image
                        src={person.avatarUrl}
                        alt={person.displayName}
                        width={88}
                        height={88}
                        unoptimized
                        className="size-22 rounded-[6px] border border-rule object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-display text-2xl font-medium text-ink">
                          <Link
                            href={`/people/${person.handle}`}
                            className="hover:text-accent"
                          >
                            {person.displayName}
                          </Link>
                        </h2>
                        <Badge
                          tone={
                            person.availability === "open_to_work"
                              ? "accent"
                              : "outline"
                          }
                        >
                          {AVAILABILITY_LABELS[person.availability]}
                        </Badge>
                      </div>

                      <p className="text-sm font-medium text-accent">
                        {person.primaryDiscipline}
                        {person.secondaryDisciplines.length > 0
                          ? ` · ${person.secondaryDisciplines.join(" · ")}`
                          : ""}
                      </p>

                      <p className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                        <MapPin aria-hidden="true" className="size-3.5" />
                        <span>{person.locationLabel}</span>
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {person.headline}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {person.skills.slice(0, 4).map((skill) => (
                      <Badge key={skill} tone="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="border-t border-rule bg-surface-muted/50 px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Selected Project Credits ({credits.length})
                    </p>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {credits.slice(0, 3).map((credit) => (
                        <li key={credit.id}>
                          <Link
                            href={`/projects/${credit.projectSlug}`}
                            className="font-medium text-ink hover:text-accent hover:underline"
                          >
                            {credit.projectTitle}
                          </Link>
                          <span className="text-ink-secondary">
                            {" "}
                            · {credit.roleTitle}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/people/${person.handle}`}
                    className="inline-flex items-center gap-1 shrink-0 text-xs font-semibold text-accent hover:underline"
                  >
                    <span>View profile</span>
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
