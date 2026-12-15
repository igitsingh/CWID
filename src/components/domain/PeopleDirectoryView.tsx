"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  DEMO_PEOPLE,
  getCreditsForPerson,
  getProjectById,
} from "@/data/demo";
import {
  Badge,
  Button,
  SelectField,
  Surface,
} from "@/components/ui";

export function PeopleDirectoryView() {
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
          DEMO_PEOPLE.flatMap((p) => [
            p.primaryDiscipline,
            ...p.secondaryDisciplines,
          ]),
        ),
      ).sort(),
    [],
  );

  const skills = useMemo(
    () =>
      Array.from(new Set(DEMO_PEOPLE.flatMap((p) => p.skills))).sort(),
    [],
  );

  const locations = useMemo(
    () =>
      Array.from(new Set(DEMO_PEOPLE.map((p) => p.locationLabel))).sort(),
    [],
  );

  const filteredPeople = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = DEMO_PEOPLE.filter((person) => {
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
        const diff =
          getCreditsForPerson(b.id).length - getCreditsForPerson(a.id).length;
        if (diff !== 0) return diff;
      }
      return a.displayName.localeCompare(b.displayName);
    });
  }, [
    availabilityFilter,
    disciplineFilter,
    locationFilter,
    query,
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
      <Surface tone="muted" className="p-5 sm:p-6 space-y-5">
        <search>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <label
                htmlFor="people-search"
                className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted"
              >
                Search by name or discipline
              </label>
              <input
                id="people-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Tomasz, Cinematographer, 16mm…"
                className="min-block-size-[2.5rem] w-full rounded-[2px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted hover:border-rule-strong focus:border-accent"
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
          <p role="status" aria-live="polite" className="text-xs text-ink-secondary">
            Showing <strong>{filteredPeople.length}</strong> of{" "}
            {DEMO_PEOPLE.length} demonstration professionals
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="people-sort"
                className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted"
              >
                Sort
              </label>
              <select
                id="people-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "name_asc" | "credits_desc")
                }
                className="rounded-[2px] border border-rule bg-surface px-2.5 py-1.5 text-xs text-ink"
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

      {filteredPeople.length === 0 ? (
        <Surface className="p-8 text-center space-y-3">
          <h2 className="type-h3 text-ink">No professionals match these filters</h2>
          <p className="text-sm text-ink-secondary">
            Try clearing one of the discipline, skill, location, or availability filters.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset all filters
            </Button>
          </div>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredPeople.map((person) => {
            const credits = getCreditsForPerson(person.id);

            return (
              <article
                key={person.id}
                className="flex flex-col justify-between rounded-[2px] border border-rule bg-surface p-6 transition-colors hover:border-rule-strong"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <Link href={`/people/${person.handle}`} className="shrink-0">
                      <Image
                        src={person.avatarUrl}
                        alt={person.displayName}
                        width={80}
                        height={80}
                        unoptimized
                        className="size-20 rounded-[2px] border border-rule object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-display text-xl font-medium text-ink">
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
                      <p className="font-mono text-xs text-ink-muted">
                        {person.locationLabel}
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

                <div className="mt-5 border-t border-rule pt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-1">
                    <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted">
                      Selected Project Credits ({credits.length})
                    </p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      {credits.slice(0, 3).map((credit) => {
                        const project = getProjectById(credit.projectId);
                        if (!project) return null;
                        return (
                          <li key={credit.id}>
                            <Link
                              href={`/projects/${project.slug}`}
                              className="font-medium text-ink hover:text-accent hover:underline"
                            >
                              {project.title}
                            </Link>
                            <span className="text-ink-muted">
                              {" "}
                              ({credit.roleTitle})
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <Link
                    href={`/people/${person.handle}`}
                    className="inline-flex items-center gap-1 shrink-0 font-mono text-xs font-medium text-accent hover:underline"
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
