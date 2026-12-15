import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  DEMO_OPPORTUNITIES,
  DEMO_ORGANISATIONS,
  DEMO_PEOPLE,
  DEMO_PROJECTS,
  ENGAGEMENT_FORMAT_LABELS,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
  getCreditsForPerson,
  getCreditsForProject,
  getOrganisationById,
  getProjectById,
  getProjectsForOrganisation,
} from "@/data/demo";
import {
  AuthActionButton,
  Badge,
  buttonClasses,
  GlyphDivider,
  GlyphPosterArt,
  SearchField,
  Surface,
  WipWordmark,
} from "@/components/ui";

export const metadata: Metadata = {
  title: {
    absolute: "WIP — Work In Progress.",
  },
  description:
    "Your work. Your people. Your story. A professional network built around work, not popularity.",
};

const FEATURED_PERSON_HANDLES = [
  "ananya-deshmukh",
  "tomasz-kowalski",
  "meiling-tan",
  "nia-okafor",
] as const;

const FEATURED_PROJECT_SLUGS = [
  "kiln-and-harbour",
  "meridian-09",
  "the-quiet-economy",
] as const;

const FEATURED_OPPORTUNITY_SLUGS = [
  "short-form-documentary-director-craft-series",
  "monthly-editorial-picture-editor-youtube",
  "co-host-archival-researcher-sound-series",
] as const;

export default function HomePage() {
  const featuredPeople = FEATURED_PERSON_HANDLES.map((handle) =>
    DEMO_PEOPLE.find((p) => p.handle === handle),
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const featuredProjects = FEATURED_PROJECT_SLUGS.map((slug) =>
    DEMO_PROJECTS.find((p) => p.slug === slug),
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const featuredOpportunities = FEATURED_OPPORTUNITY_SLUGS.map((slug) =>
    DEMO_OPPORTUNITIES.find((o) => o.slug === slug),
  ).filter((o): o is NonNullable<typeof o> => Boolean(o));

  const heroPrimary = featuredProjects[0];
  const heroSecondaryLeft = featuredProjects[1];
  const heroSecondaryRight = featuredProjects[2];

  return (
    <div className="space-y-16">
      {/* A. Editorial Hero Section */}
      <section aria-labelledby="main-heading" className="space-y-8">
        <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="relative space-y-6 lg:col-span-6">
            <GlyphPosterArt className="pointer-events-none absolute -top-8 -left-4 -z-10 w-64 opacity-25" />
            <div className="inline-flex items-center gap-2.5 rounded-full border border-rule bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-secondary shadow-[0_1px_2px_rgba(38,27,19,0.04)]">
              <WipWordmark size="xs" />
              <span aria-hidden="true" className="text-rule-strong">
                ·
              </span>
              <span>Work In Progress.</span>
            </div>

            <div className="space-y-4">
              <h1
                id="main-heading"
                tabIndex={-1}
                className="type-display text-ink focus:outline-none"
              >
                Your work. Your people. Your story.
              </h1>
              <p className="type-lead">
                A professional network built around work, not popularity.
                Discover the people behind creative projects, document your
                contributions and find your next opportunity.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <AuthActionButton
                label="Build your profile"
                variant="primary"
                actionTitle="Build Your WIP Profile"
                actionSummary="Create your WIP Profile to curate portfolio entries, accept WIP Credits, and connect across WIP Network. Authentication with Supabase Auth launches next."
              />
              <Link
                href="/projects"
                className={buttonClasses({ variant: "secondary" })}
              >
                <span>Explore WIP</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            <p className="text-xs text-ink-secondary">
              Built equally for creators, film &amp; video crew, editors,
              designers, studios, agencies, and brands.
            </p>
          </div>

          {/* Editorial Work Showcase Collage */}
          <div className="grid grid-cols-2 gap-3.5 lg:col-span-6">
            {heroPrimary ? (
              <Link
                href={`/projects/${heroPrimary.slug}`}
                className="group relative col-span-2 overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_2px_8px_rgba(23,23,23,0.04)]"
              >
                <Image
                  src={heroPrimary.artworkUrl}
                  alt={`${heroPrimary.title} documentary still`}
                  width={960}
                  height={540}
                  priority
                  unoptimized
                  className="aspect-[16/9] w-full lg:max-h-[24rem] bg-surface-muted object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                />
                <div className="flex items-center justify-between gap-4 border-t border-rule bg-surface px-4 py-3">
                  <div>
                    <p className="font-display text-lg font-medium text-ink group-hover:text-accent">
                      {heroPrimary.title}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {PROJECT_MEDIUM_LABELS[heroPrimary.medium]} ·{" "}
                      {heroPrimary.releaseYear} ·{" "}
                      {getCreditsForProject(heroPrimary.id).length} credited contributors
                    </p>
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-ink-secondary group-hover:text-accent"
                  />
                </div>
              </Link>
            ) : null}

            {[heroSecondaryLeft, heroSecondaryRight].map((item) =>
              item ? (
                <Link
                  key={item.id}
                  href={`/projects/${item.slug}`}
                  className="group overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_2px_8px_rgba(23,23,23,0.04)]"
                >
                  <Image
                    src={item.artworkUrl}
                    alt={`${item.title} production frame`}
                    width={640}
                    height={360}
                    priority
                    unoptimized
                    className="aspect-[16/10] w-full bg-surface-muted object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="border-t border-rule bg-surface px-3.5 py-2.5">
                    <p className="truncate font-display text-base font-medium text-ink group-hover:text-accent">
                      {item.title}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {PROJECT_MEDIUM_LABELS[item.medium]}
                    </p>
                  </div>
                </Link>
              ) : null,
            )}
          </div>
        </div>

        {/* B. Global Search */}
        <Surface className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-ink">
                Search WIP
              </h2>
              <p className="text-xs text-ink-secondary">
                Find people by craft or skill, projects by medium, studios, or
                scoped opportunities.
              </p>
            </div>
            <div className="w-full lg:max-w-xl space-y-2">
              <SearchField placeholder="Search people, projects, organisations, or opportunities…" />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                <span>Try:</span>
                {["16mm", "Editor", "Documentary", "Paris", "Podcast"].map(
                  (term) => (
                    <Link
                      key={term}
                      href={`/search?q=${encodeURIComponent(term)}`}
                      className="font-medium text-ink hover:text-accent hover:underline"
                    >
                      {term}
                    </Link>
                  ),
                )}
              </div>
            </div>
          </div>
        </Surface>
      </section>

      {/* C. Featured Professionals */}
      <GlyphDivider />
      <section aria-labelledby="featured-people-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <h2 id="featured-people-heading" className="type-h2 text-ink">
              Featured Professionals
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Practitioners across direction, cinematography, editing, and
              independent publishing—presented by work, never follower counts.
            </p>
          </div>
          <Link
            href="/people"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <span>Explore all people</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredPeople.map((person) => {
            const credits = getCreditsForPerson(person.id);
            const selectedProjects = credits
              .map((c) => ({ credit: c, project: getProjectById(c.projectId) }))
              .filter((x) => Boolean(x.project))
              .slice(0, 2);

            return (
              <article
                key={person.id}
                className="flex flex-col justify-between overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(23,23,23,0.05)]"
              >
                <div>
                  <Link href={`/people/${person.handle}`} className="block">
                    <Image
                      src={person.avatarUrl}
                      alt={person.displayName}
                      width={400}
                      height={400}
                      unoptimized
                      className="aspect-square w-full border-b border-rule object-cover"
                    />
                  </Link>

                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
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

                    <div>
                      <h3 className="font-display text-xl font-medium text-ink">
                        <Link
                          href={`/people/${person.handle}`}
                          className="hover:text-accent"
                        >
                          {person.displayName}
                        </Link>
                      </h3>
                      <p className="text-sm font-medium text-accent">
                        {person.primaryDiscipline}
                        {person.secondaryDisciplines[0]
                          ? ` · ${person.secondaryDisciplines[0]}`
                          : ""}
                      </p>
                    </div>

                    <p className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                      <MapPin aria-hidden="true" className="size-3.5" />
                      <span>{person.locationLabel}</span>
                    </p>
                  </div>
                </div>

                <div className="border-t border-rule bg-surface-muted/50 px-5 py-3.5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Selected Credits
                  </p>
                  <ul className="space-y-1 text-xs">
                    {selectedProjects.map(({ credit, project }) =>
                      project ? (
                        <li key={credit.id} className="truncate">
                          <Link
                            href={`/projects/${project.slug}`}
                            className="font-medium text-ink hover:text-accent hover:underline"
                          >
                            {project.title}
                          </Link>
                          <span className="text-ink-secondary">
                            {" "}
                            · {credit.roleTitle}
                          </span>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* D. Featured Projects */}
      <GlyphDivider />
      <section aria-labelledby="featured-projects-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <h2 id="featured-projects-heading" className="type-h2 text-ink">
              Featured Projects
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Shared work records linking commissioning organisations,
              production houses, and independent contributors.
            </p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <span>Explore all projects</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {featuredProjects.map((project) => {
            const credits = getCreditsForProject(project.id);
            const commissioningOrg = project.commissioningOrganisationId
              ? getOrganisationById(project.commissioningOrganisationId)
              : null;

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
                      width={800}
                      height={500}
                      unoptimized
                      className="aspect-[16/10] w-full border-b border-rule object-cover"
                    />
                  </Link>

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="outline">
                        {PROJECT_MEDIUM_LABELS[project.medium]}
                      </Badge>
                      <span className="font-mono text-xs text-ink-secondary">
                        {project.releaseYear} · {credits.length} contributors
                      </span>
                    </div>

                    <h3 className="font-display text-2xl font-medium text-ink">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="hover:text-accent"
                      >
                        {project.title}
                      </Link>
                    </h3>

                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {project.logline}
                    </p>
                  </div>
                </div>

                <div className="border-t border-rule bg-surface-muted/50 px-5 py-3.5 space-y-2 text-xs">
                  {commissioningOrg ? (
                    <p className="text-ink-secondary">
                      Organisation:{" "}
                      <Link
                        href={`/organisations/${commissioningOrg.slug}`}
                        className="font-medium text-ink hover:text-accent hover:underline"
                      >
                        {commissioningOrg.name}
                      </Link>
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {credits.slice(0, 3).map((credit) => (
                      <Link
                        key={credit.id}
                        href={`/people/${credit.contributorHandle}`}
                        className="font-medium text-ink-secondary hover:text-accent hover:underline"
                      >
                        {credit.contributorName}
                      </Link>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* E. Organisations */}
      <GlyphDivider />
      <section aria-labelledby="featured-orgs-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <h2 id="featured-orgs-heading" className="type-h2 text-ink">
              Studios, Agencies &amp; Commissioning Brands
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Production houses, post studios, creator-led publishers, and
              brands indexed by the projects they commission and produce.
            </p>
          </div>
          <Link
            href="/organisations"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <span>All organisations</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_ORGANISATIONS.slice(0, 3).map((org) => {
            const projects = getProjectsForOrganisation(org.id);
            return (
              <Link
                key={org.id}
                href={`/organisations/${org.slug}`}
                className="group flex flex-col justify-between rounded-[6px] border border-rule bg-surface p-5 shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(23,23,23,0.05)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <Image
                      src={org.logoUrl}
                      alt={`${org.name} emblem`}
                      width={52}
                      height={52}
                      unoptimized
                      className="size-13 shrink-0 rounded-[4px] border border-rule object-cover"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-accent">
                        {ORGANISATION_TYPE_LABELS[org.organisationType]}
                      </span>
                      <h3 className="font-display text-xl font-medium text-ink group-hover:text-accent">
                        {org.name}
                      </h3>
                      <p className="text-xs text-ink-secondary">
                        {org.headquartersLabel}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {org.focusSummary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-rule pt-3 text-xs text-ink-secondary">
                  <span>{projects.length} credited projects</span>
                  <span className="inline-flex items-center gap-1 font-medium text-accent">
                    <span>View studio</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* F. Opportunities */}
      <section aria-labelledby="featured-opps-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <h2 id="featured-opps-heading" className="type-h2 text-ink">
              Open Opportunities
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Commissions, retainers, crew calls, and collaborations—keeping paid
              work clearly separate from unpaid collaborations.
            </p>
          </div>
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <span>Browse all opportunities</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {featuredOpportunities.map((opp) => (
            <article
              key={opp.id}
              className="flex flex-col justify-between rounded-[6px] border border-rule bg-surface p-5 shadow-[0_1px_2px_rgba(23,23,23,0.03)]"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      opp.compensationKind === "paid" ? "accent" : "editorial"
                    }
                  >
                    {opp.compensationKind === "paid"
                      ? "Paid Engagement"
                      : "Unpaid Collaboration"}
                  </Badge>
                  <Badge tone="outline">
                    {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat]}
                  </Badge>
                </div>

                <h3 className="font-display text-xl font-medium text-ink">
                  <Link
                    href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                    className="hover:text-accent"
                  >
                    {opp.title}
                  </Link>
                </h3>

                <p className="text-xs font-medium text-ink">
                  {opp.issuerName} · {opp.locationLabel}
                </p>

                <p className="text-sm leading-relaxed text-ink-secondary">
                  {opp.compensationSummary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-rule pt-3.5 text-xs">
                <span className="font-mono text-ink-secondary">
                  Due {opp.deadlineLabel}
                </span>
                <Link
                  href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  View brief
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* G. Final Registration Section */}
      <Surface className="relative overflow-hidden rounded-[20px] p-8 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
              Your work. Your people. Your story.
            </p>
            <h2 className="type-h2 text-ink">
              Build a professional record that belongs to you—not an algorithm.
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Every accepted credit on WIP stays under contributor control,
              with private compensation preferences and independent portfolio
              curation across your entire creative career.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <AuthActionButton
                label="Build your profile"
                variant="primary"
                actionTitle="Join WIP"
                actionSummary="WIP Profile registration and live WIP Credits workflows launch next with Supabase Auth. Preview how your profile and credit controls work in the demo workspace."
              />
              <Link
                href="/profile"
                className={buttonClasses({ variant: "secondary" })}
              >
                Preview WIP Profile
              </Link>
            </div>
          </div>
          <GlyphPosterArt className="hidden lg:block w-72 shrink-0" />
        </div>
      </Surface>
    </div>
  );
}
