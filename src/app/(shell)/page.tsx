import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  DEMO_OPPORTUNITIES,
  DEMO_ORGANISATIONS,
  DEMO_PEOPLE,
  DEMO_PROJECTS,
  ENGAGEMENT_FORMAT_LABELS,
  getCreditsForPerson,
  getCreditsForProject,
  getOrganisationById,
  getProjectById,
  PROJECT_MEDIUM_LABELS,
} from "@/data/demo";
import {
  AuthActionButton,
  Badge,
  buttonClasses,
  SearchField,
  Surface,
} from "@/components/ui";

export const metadata: Metadata = {
  title: "Home",
  description:
    "CWID — A professional network and work-credit database built around actual work, not popularity.",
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

  return (
    <div className="space-y-14">
      {/* Editorial Masthead & Positioning */}
      <section aria-labelledby="main-heading" className="border-b border-rule pb-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
            CWID · Creative Work &amp; Identity Database
          </span>
          <Badge tone="editorial">Demonstration Environment</Badge>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-8">
            <h1
              id="main-heading"
              tabIndex={-1}
              className="type-display text-ink focus:outline-none"
            >
              A professional network built around work, not popularity.
            </h1>
            <p className="type-lead">
              Your work. Your identity. CWID connects creators, filmmakers,
              editors, cinematographers, designers, writers, studios, and
              commissioning brands through verifiable project records and
              contributor-owned credits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
            <AuthActionButton
              label="Create CWID Identity"
              variant="primary"
              actionTitle="Create Your CWID Identity"
              actionSummary="Registration, profile claiming, and contributor-signed credits will launch with Supabase Authentication in the next milestone. Meanwhile, explore the full interactive database across people, projects, organisations, and opportunities."
            />
            <Link
              href="/projects"
              className={buttonClasses({ variant: "secondary" })}
            >
              <span>Browse Projects</span>
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>

        {/* Global Search */}
        <Surface tone="muted" className="mt-8 p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-0.5">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
                Global Database Search
              </p>
              <p className="text-sm text-ink-secondary">
                Search across credited professionals, project ledgers,
                organisations, and open opportunities.
              </p>
            </div>
            <div className="w-full lg:max-w-lg">
              <SearchField placeholder="Try “16mm”, “Editor”, “Bristol”, or “Kiln & Harbour”…" />
            </div>
          </div>
        </Surface>
      </section>

      {/* Four Primary Discovery Pillars */}
      <section aria-labelledby="discover-heading" className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-rule pb-2.5">
          <h2 id="discover-heading" className="type-h2 text-ink">
            Explore the Database
          </h2>
          <span className="font-mono text-xs text-ink-muted">
            Equal weight across every craft
          </span>
        </div>

        <div className="grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              code: "01",
              title: "People",
              description:
                "Directors, editors, cinematographers, sound mixers, motion artists, and creators indexed by credited work.",
              href: "/people",
              cta: `Browse ${DEMO_PEOPLE.length} demo profiles`,
            },
            {
              code: "02",
              title: "Projects",
              description:
                "Shared records of creative work spanning films, documentaries, brand campaigns, series, and publications.",
              href: "/projects",
              cta: `Inspect ${DEMO_PROJECTS.length} demo projects`,
            },
            {
              code: "03",
              title: "Organisations",
              description:
                "Production houses, studios, creative agencies, publishers, creator businesses, and commissioning brands.",
              href: "/organisations",
              cta: `Explore ${DEMO_ORGANISATIONS.length} demo organisations`,
            },
            {
              code: "04",
              title: "Opportunities",
              description:
                "Scoped commissions, crew calls, retainers, full-time roles, and transparent creator collaborations.",
              href: "/opportunities",
              cta: `View ${DEMO_OPPORTUNITIES.length} demo opportunities`,
            },
          ].map((pillar) => (
            <Link
              key={pillar.title}
              href={pillar.href}
              className="group flex flex-col justify-between bg-surface p-6 transition-colors hover:bg-surface-muted"
            >
              <div className="space-y-2.5">
                <span className="font-mono text-xs text-accent">
                  {pillar.code}
                </span>
                <h3 className="type-h3 text-ink group-hover:text-accent">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {pillar.description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 font-mono text-xs text-ink group-hover:text-accent">
                <span>{pillar.cta}</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Projects */}
      <section aria-labelledby="featured-projects-heading" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2.5">
          <div>
            <h2 id="featured-projects-heading" className="type-h2 text-ink">
              Featured Projects
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Shared work records connecting multiple independent contributors
              and organisations.
            </p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
          >
            <span>All projects</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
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
                className="flex flex-col justify-between rounded-[2px] border border-rule bg-surface"
              >
                <div>
                  <Link href={`/projects/${project.slug}`} className="block border-b border-rule">
                    <Image
                      src={project.artworkUrl}
                      alt={`${project.title} project artwork`}
                      width={800}
                      height={500}
                      unoptimized
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </Link>

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="outline">
                        {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                        {project.releaseYear}
                      </Badge>
                      <span className="font-mono text-[0.7rem] text-ink-muted">
                        {credits.length} credits
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-medium text-ink">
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
                    <p className="text-ink-muted">
                      With{" "}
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
                        className="text-ink-secondary hover:text-accent hover:underline"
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

      {/* Featured Professionals */}
      <section aria-labelledby="featured-people-heading" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2.5">
          <div>
            <h2 id="featured-people-heading" className="type-h2 text-ink">
              Featured Professionals
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Presented by craft discipline, availability, and credited
              projects—never follower counts.
            </p>
          </div>
          <Link
            href="/people"
            className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
          >
            <span>All professionals</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredPeople.map((person) => {
            const credits = getCreditsForPerson(person.id);
            const firstCredit = credits[0];
            const firstProject = firstCredit
              ? getProjectById(firstCredit.projectId)
              : null;

            return (
              <article
                key={person.id}
                className="flex flex-col justify-between rounded-[2px] border border-rule bg-surface p-5"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    <Link href={`/people/${person.handle}`} className="shrink-0">
                      <Image
                        src={person.avatarUrl}
                        alt={person.displayName}
                        width={64}
                        height={64}
                        unoptimized
                        className="size-16 rounded-[2px] border border-rule object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-ink">
                        <Link
                          href={`/people/${person.handle}`}
                          className="hover:text-accent"
                        >
                          {person.displayName}
                        </Link>
                      </h3>
                      <p className="text-xs font-medium text-accent">
                        {person.primaryDiscipline}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {person.locationLabel}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {person.headline}
                  </p>
                </div>

                <div className="mt-4 border-t border-rule pt-3 space-y-2">
                  <Badge
                    tone={
                      person.availability === "open_to_work"
                        ? "accent"
                        : "outline"
                    }
                  >
                    {AVAILABILITY_LABELS[person.availability]}
                  </Badge>
                  {firstCredit && firstProject ? (
                    <p className="text-xs text-ink-muted">
                      Credited on{" "}
                      <Link
                        href={`/projects/${firstProject.slug}`}
                        className="font-medium text-ink hover:text-accent hover:underline"
                      >
                        {firstProject.title}
                      </Link>
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Relevant Opportunities */}
      <section aria-labelledby="featured-opps-heading" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2.5">
          <div>
            <h2 id="featured-opps-heading" className="type-h2 text-ink">
              Relevant Opportunities
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Scoped commissions, crew calls, and transparent collaborations
              with explicit compensation clarity.
            </p>
          </div>
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
          >
            <span>All opportunities</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-rule border border-rule bg-surface">
          {featuredOpportunities.map((opp) => (
            <div
              key={opp.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      opp.compensationKind === "paid" ? "accent" : "editorial"
                    }
                  >
                    {opp.compensationKind === "paid"
                      ? "Paid Engagement"
                      : "Unpaid Creative Collaboration"}
                  </Badge>
                  <Badge tone="outline">
                    {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat]}
                  </Badge>
                </div>
                <h3 className="text-base font-semibold text-ink">
                  <Link
                    href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                    className="hover:text-accent"
                  >
                    {opp.title}
                  </Link>
                </h3>
                <p className="text-xs text-ink-secondary">
                  {opp.issuerName} · {opp.locationLabel} · {opp.compensationSummary}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="font-mono text-xs text-ink-muted">
                  Deadline: {opp.deadlineLabel}
                </span>
                <Link
                  href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Inspect Brief
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Registration / Join CTA Band */}
      <Surface tone="muted" className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
              Contributor-Controlled Credit Ledger
            </p>
            <h2 className="type-h2 text-ink">
              Ready to anchor your professional identity to real work?
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Every credit on CWID belongs to the contributor who earned it—never
              silently altered by a project owner, and never buried beneath
              popularity algorithms.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <AuthActionButton
              label="Register for CWID"
              variant="primary"
              actionTitle="CWID Identity Registration"
              actionSummary="User accounts, identity claiming, and Supabase-backed credit invitations will open in Milestone 3. Explore the demonstration profile workspace in the meantime."
            />
            <Link
              href="/profile"
              className={buttonClasses({ variant: "secondary" })}
            >
              Preview My Profile
            </Link>
          </div>
        </div>
      </Surface>
    </div>
  );
}
