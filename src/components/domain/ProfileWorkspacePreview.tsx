import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, MapPin } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  PROJECT_MEDIUM_LABELS,
  getCollaboratorsForPerson,
  getCreditsForPerson,
  getOrganisationsForPerson,
  getPersonByHandle,
  getPortfolioForPerson,
  getProjectById,
} from "@/data/demo";
import { AuthActionButton, Badge, Surface } from "@/components/ui";

export function ProfileWorkspacePreview() {
  const person = getPersonByHandle("tomasz-kowalski");
  if (!person) return null;

  const credits = getCreditsForPerson(person.id);
  const portfolioEntries = getPortfolioForPerson(person.id);
  const collaborators = getCollaboratorsForPerson(person.id);
  const organisations = getOrganisationsForPerson(person.id);

  return (
    <div className="space-y-14">
      {/* 1. Editorial Monograph Hero */}
      <section aria-labelledby="main-heading">
        <Surface className="p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
            <div className="md:col-span-4 lg:col-span-3">
              <Image
                src={person.avatarUrl}
                alt={person.displayName}
                width={360}
                height={440}
                priority
                unoptimized
                className="aspect-[4/5] w-44 sm:w-52 md:w-full rounded-[6px] border border-rule bg-surface-muted object-cover"
              />
            </div>

            <div className="md:col-span-8 lg:col-span-9 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <Badge
                    tone={
                      person.availability === "open_to_work" ? "accent" : "outline"
                    }
                  >
                    {AVAILABILITY_LABELS[person.availability]}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-ink-secondary">
                    <MapPin aria-hidden="true" className="size-3.5" />
                    <span>{person.locationLabel}</span>
                  </span>
                  <span aria-hidden="true" className="text-rule-strong">
                    ·
                  </span>
                  <span className="font-mono text-ink-secondary">
                    @{person.handle}
                  </span>
                </div>

                <div>
                  <h1
                    id="main-heading"
                    tabIndex={-1}
                    className="type-display text-ink focus:outline-none"
                  >
                    {person.displayName}
                  </h1>
                  <p className="mt-2 text-base font-medium text-accent">
                    {person.primaryDiscipline}
                    {person.secondaryDisciplines.length > 0
                      ? ` · ${person.secondaryDisciplines.join(" · ")}`
                      : ""}
                  </p>
                </div>

                <div className="max-w-[60ch] space-y-2 pt-1">
                  <p className="text-base leading-relaxed text-ink">
                    {person.headline}
                  </p>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {person.statement}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <AuthActionButton
                    label="Book / Inquire"
                    variant="primary"
                    actionTitle={`Contact ${person.displayName}`}
                    actionSummary="Direct production bookings and creative briefs open once your WIP session is authenticated."
                  />
                  <AuthActionButton
                    label="Edit WIP Profile"
                    variant="secondary"
                    actionTitle="Edit Your WIP Profile"
                    actionSummary="Sign in to update your biography, reel links, featured work selection, and private credit controls."
                  />
                </div>

                <Link
                  href={`/people/${person.handle}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
                >
                  <span>View public profile</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </Surface>
      </section>

      {/* 2. Selected Work — Visual Reel */}
      <section aria-labelledby="selected-work-heading" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <div>
            <h2 id="selected-work-heading" className="type-h2 text-ink">
              Selected Work
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Curated productions and visual case studies.
            </p>
          </div>
          <span className="font-mono text-xs text-ink-secondary">
            {portfolioEntries.length} featured
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {portfolioEntries.map((entry) => {
            const project = getProjectById(entry.projectId);
            if (!project) return null;

            return (
              <article
                key={entry.id}
                className="group flex flex-col justify-between overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_10px_24px_rgba(23,23,23,0.06)]"
              >
                <div>
                  <Link href={`/projects/${project.slug}`} className="block overflow-hidden">
                    <Image
                      src={project.artworkUrl}
                      alt={`${project.title} still`}
                      width={760}
                      height={475}
                      unoptimized
                      className="aspect-[16/10] w-full border-b border-rule bg-surface-muted object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </Link>
                  <div className="p-6 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
                      <span className="font-medium uppercase tracking-wider text-accent">
                        {PROJECT_MEDIUM_LABELS[project.medium]}
                      </span>
                      <span className="font-mono">{project.releaseYear}</span>
                    </div>
                    <h3 className="font-display text-2xl font-medium text-ink">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="hover:text-accent"
                      >
                        {entry.customHeading}
                      </Link>
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {entry.curatorCommentary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-rule bg-canvas/50 px-6 py-3.5 text-xs">
                  <span className="text-ink-secondary">{project.runtimeOrFormat}</span>
                  <Link
                    href={`/projects/${project.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    <span>View project</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Verified Credits Ledger */}
      <section aria-labelledby="credits-ledger-heading" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <div>
            <h2 id="credits-ledger-heading" className="type-h2 text-ink">
              Credits ({credits.length})
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Production filmography and contributor-owned credit records.
            </p>
          </div>
          <span className="font-mono text-xs text-ink-secondary">WIP Credits</span>
        </div>

        <div className="divide-y divide-rule overflow-hidden rounded-[6px] border border-rule bg-surface">
          {credits.map((credit) => {
            const project = getProjectById(credit.projectId);
            if (!project) return null;

            return (
              <article
                key={credit.id}
                className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-2">
                  <Link href={`/projects/${project.slug}`} className="block overflow-hidden rounded-[4px] border border-rule">
                    <Image
                      src={project.artworkUrl}
                      alt={`${project.title} frame`}
                      width={240}
                      height={150}
                      unoptimized
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </Link>
                </div>

                <div className="sm:col-span-4 space-y-0.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                    {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
                  </p>
                  <h3 className="font-display text-xl font-medium text-ink">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="hover:text-accent"
                    >
                      {project.title}
                    </Link>
                  </h3>
                  <p className="text-sm font-medium text-accent">{credit.roleTitle}</p>
                </div>

                <div className="sm:col-span-4">
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {credit.contributionNote}
                  </p>
                </div>

                <div className="sm:col-span-2 flex sm:justify-end">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-positive">
                    <CheckCircle2 aria-hidden="true" className="size-3.5" />
                    <span>Confirmed</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Focused Practice Dossier: Experience, Craft & Collaborators */}
      <section aria-label="Practice and affiliations" className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-4">
            <h2 className="type-h2 border-b border-rule pb-3 text-ink">
              Experience &amp; Representation
            </h2>
            <div className="divide-y divide-rule overflow-hidden rounded-[6px] border border-rule bg-surface">
              {person.experience.map((exp) => (
                <div key={exp.id} className="p-5 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {exp.roleTitle}
                    </h3>
                    <span className="font-mono text-xs text-ink-secondary">
                      {exp.periodLabel}
                    </span>
                  </div>
                  {exp.organisationSlug ? (
                    <Link
                      href={`/organisations/${exp.organisationSlug}`}
                      className="inline-block text-sm font-medium text-accent hover:underline"
                    >
                      {exp.organisationName}
                    </Link>
                  ) : (
                    <p className="text-sm font-medium text-accent">
                      {exp.organisationName}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {exp.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="type-h3 text-ink">Specialties &amp; Camera Systems</h2>
            <div className="flex flex-wrap gap-2">
              {person.skills.map((skill) => (
                <Badge key={skill} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <Surface className="p-6 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="type-h3 text-ink">Credited Collaborators</h2>
              <span className="font-mono text-xs text-ink-secondary">
                {collaborators.length}
              </span>
            </div>
            <ul className="divide-y divide-rule border-t border-rule">
              {collaborators.slice(0, 4).map((collab) => (
                <li key={collab.id} className="py-3">
                  <Link
                    href={`/people/${collab.handle}`}
                    className="group flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Image
                        src={collab.avatarUrl}
                        alt={collab.displayName}
                        width={44}
                        height={44}
                        unoptimized
                        className="size-11 shrink-0 rounded-[6px] border border-rule object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink group-hover:text-accent">
                          {collab.displayName}
                        </p>
                        <p className="truncate text-xs text-ink-secondary">
                          {collab.primaryDiscipline}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-ink-secondary group-hover:text-accent"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Surface>

          {organisations.length > 0 ? (
            <Surface className="p-6 space-y-3">
              <h2 className="type-h3 text-ink">Production Units</h2>
              <ul className="divide-y divide-rule border-t border-rule">
                {organisations.map((org) => (
                  <li key={org.id} className="py-3">
                    <Link
                      href={`/organisations/${org.slug}`}
                      className="group flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Image
                          src={org.logoUrl}
                          alt={org.name}
                          width={40}
                          height={40}
                          unoptimized
                          className="size-10 shrink-0 rounded-[4px] border border-rule object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink group-hover:text-accent">
                            {org.name}
                          </p>
                          <p className="truncate text-xs text-ink-secondary">
                            {org.headquartersLabel}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-ink-secondary group-hover:text-accent"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </Surface>
          ) : null}

          <p className="px-1 text-xs leading-relaxed text-ink-secondary">
            Credit descriptions, visibility, and compensation privacy belong solely
            to the contributor.
          </p>
        </aside>
      </section>
    </div>
  );
}
