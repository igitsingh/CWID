import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
} from "@/lib/labels";
import { getPublicOpportunitiesDirectory } from "@/modules/opportunities/queries";
import { getPublicOrganisationsDirectory } from "@/modules/organisations/queries";
import { getPublicPeopleDirectory } from "@/modules/people/queries";
import { getPublicProjectsDirectory } from "@/modules/projects/queries";
import { HeroProjectMarquee } from "@/components/domain/HeroProjectMarquee";
import {
  AuthActionButton,
  Badge,
  buttonClasses,
  GlyphDivider,
  GlyphPosterArt,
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

async function HomePageContent() {
  const [peopleRes, projectsRes, orgsRes, oppsRes] = await Promise.all([
    getPublicPeopleDirectory(),
    getPublicProjectsDirectory(),
    getPublicOrganisationsDirectory(),
    getPublicOpportunitiesDirectory(),
  ]);

  const sortedPeople = [...peopleRes.records].sort((a, b) => {
    if (a.person.handle === "isachinsingh") return -1;
    if (b.person.handle === "isachinsingh") return 1;
    return b.credits.length - a.credits.length;
  });
  const featuredPeople = sortedPeople.slice(0, 4);

  const primaryShowcaseProjects = projectsRes.projects.filter(
    (p) => p.runtimeOrFormat !== "IMDb Credit Import",
  );
  const marqueeProjects =
    primaryShowcaseProjects.length > 0 ? primaryShowcaseProjects : projectsRes.projects;
  const featuredProjects = marqueeProjects.slice(0, 3);
  const featuredOrgs = orgsRes.organisations.slice(0, 3);
  const featuredOpportunities = oppsRes.opportunities.slice(0, 3);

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
                Clients get the campaign. Creators get the views. You get the credit.
              </h1>
              <p className="type-lead">
                Your work. Your people. Your story—on the record.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <AuthActionButton
                label="Build your profile"
                variant="primary"
                actionTitle="Build Your WIP Profile"
                actionSummary="Create your WIP identity to curate portfolio entries, maintain contributor-owned WIP Credits, and collaborate across WIP Network."
              />
              <Link
                href="/projects"
                className={buttonClasses({ variant: "secondary" })}
              >
                <span>Explore WIP</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            <p className="text-xs font-medium text-ink">
              Film Credits on IMDb.{" "}
              <span className="text-accent">Video Credits on WIP.</span>
            </p>
          </div>

          {/* Animated Vertical Project Marquee */}
          <div className="lg:col-span-6">
            <HeroProjectMarquee projects={marqueeProjects} />
          </div>
        </div>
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
          {featuredPeople.map(({ person, credits }) => (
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
                    className="aspect-square w-full border-b border-rule object-cover object-top"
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
                {credits.length === 0 ? (
                  <p className="text-xs text-ink-secondary">WIP Member Identity</p>
                ) : (
                  <ul className="space-y-1 text-xs">
                    {credits.slice(0, 2).map((credit) => (
                      <li key={credit.id} className="truncate">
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
                )}
              </div>
            </article>
          ))}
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
            const credits = projectsRes.creditsByProjectId[project.id] ?? [];
            const commissioningOrg = project.commissioningOrganisationId
              ? projectsRes.organisationsById[project.commissioningOrganisationId]
              : project.productionOrganisationId
                ? projectsRes.organisationsById[project.productionOrganisationId]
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
                        {project.releaseYear} · {credits.length} contributor{credits.length === 1 ? "" : "s"}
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
          {featuredOrgs.map((org) => {
            const count = orgsRes.projectCountByOrgId[org.id] ?? 0;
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
                      className="size-13 shrink-0 rounded-[4px] border border-rule object-contain p-1"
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
                  <span>{count} credited project{count === 1 ? "" : "s"}</span>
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
              Doing too much work? And getting no credits?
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
                actionSummary="Create your WIP profile to document verified project credits, showcase selected work, and control your credit identity."
              />
              <Link
                href="/profile"
                className={buttonClasses({ variant: "secondary" })}
              >
                Open WIP Profile
              </Link>
            </div>
          </div>
          <GlyphPosterArt className="hidden lg:block w-72 shrink-0" />
        </div>
      </Surface>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading WIP Network…
        </Surface>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
