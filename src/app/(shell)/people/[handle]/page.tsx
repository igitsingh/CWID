import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink, ShieldCheck } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  DEMO_PEOPLE,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
  getCollaboratorsForPerson,
  getCreditsForPerson,
  getOrganisationsForPerson,
  getPersonByHandle,
  getPortfolioForPerson,
  getProjectById,
} from "@/data/demo";
import {
  AuthActionButton,
  Badge,
  Surface,
} from "@/components/ui";

export function generateStaticParams() {
  return DEMO_PEOPLE.map((person) => ({ handle: person.handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const person = getPersonByHandle(handle);
  if (!person) {
    return { title: "Profile Not Found" };
  }
  return {
    title: `${person.displayName} — ${person.primaryDiscipline}`,
    description: person.headline,
  };
}

export default async function PersonProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const person = getPersonByHandle(handle);
  if (!person) {
    notFound();
  }

  const credits = getCreditsForPerson(person.id);
  const portfolioEntries = getPortfolioForPerson(person.id);
  const collaborators = getCollaboratorsForPerson(person.id);
  const organisations = getOrganisationsForPerson(person.id);

  return (
    <div className="space-y-10">
      <nav aria-label="Breadcrumb">
        <Link
          href="/people"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>Back to People Directory</span>
        </Link>
      </nav>

      {/* Identity Header */}
      <header className="border-b border-rule pb-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Image
              src={person.avatarUrl}
              alt={person.displayName}
              width={112}
              height={112}
              unoptimized
              className="size-24 sm:size-28 shrink-0 rounded-[2px] border border-rule object-cover"
            />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="editorial">Demonstration Profile</Badge>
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
              <h1
                id="main-heading"
                tabIndex={-1}
                className="type-display text-ink focus:outline-none"
              >
                {person.displayName}
              </h1>
              <p className="text-base font-medium text-accent">
                {person.primaryDiscipline}
                {person.secondaryDisciplines.length > 0
                  ? ` · ${person.secondaryDisciplines.join(" · ")}`
                  : ""}
              </p>
              <p className="font-mono text-xs text-ink-muted">
                {person.locationLabel} · @{person.handle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <AuthActionButton
              label="Request Collaboration"
              variant="primary"
              actionTitle={`Message ${person.displayName}`}
              actionSummary="Direct project inquiries and collaboration requests require an authenticated CWID account, arriving with Supabase Auth in the next milestone."
            />
          </div>
        </div>

        <div className="mt-6 max-w-[68ch] space-y-2">
          <p className="text-base font-medium text-ink">{person.headline}</p>
          <p className="text-sm leading-relaxed text-ink-secondary">
            {person.statement}
          </p>
        </div>
      </header>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Primary Column: Portfolio Entries & Exact Project Credits */}
        <div className="space-y-10 lg:col-span-8">
          {/* Featured Portfolio Entries */}
          <section aria-labelledby="portfolio-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2">
              <div>
                <h2 id="portfolio-heading" className="type-h2 text-ink">
                  Featured Portfolio Entries
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Personal curation layer: how {person.displayName} showcases
                  selected credited work.
                </p>
              </div>
              <Badge tone="outline">PortfolioEntry Layer</Badge>
            </div>

            {portfolioEntries.length === 0 ? (
              <Surface className="p-5 text-sm text-ink-secondary">
                No featured portfolio entries selected in this demonstration profile.
              </Surface>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {portfolioEntries.map((entry) => {
                  const project = getProjectById(entry.projectId);
                  if (!project) return null;

                  return (
                    <article
                      key={entry.id}
                      className="flex flex-col justify-between rounded-[2px] border border-rule bg-surface"
                    >
                      <div>
                        <Link
                          href={`/projects/${project.slug}`}
                          className="block border-b border-rule"
                        >
                          <Image
                            src={project.artworkUrl}
                            alt={`${project.title} project artwork`}
                            width={640}
                            height={400}
                            unoptimized
                            className="aspect-[16/10] w-full object-cover"
                          />
                        </Link>
                        <div className="p-5 space-y-2">
                          <Badge tone="outline">
                            {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                            {project.releaseYear}
                          </Badge>
                          <h3 className="font-display text-lg font-medium text-ink">
                            <Link
                              href={`/projects/${project.slug}`}
                              className="hover:text-accent"
                            >
                              {entry.customHeading}
                            </Link>
                          </h3>
                          <p className="text-xs leading-relaxed text-ink-secondary">
                            {entry.curatorCommentary}
                          </p>
                        </div>
                      </div>
                      <div className="border-t border-rule px-5 py-3">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
                        >
                          <span>Open canonical project record</span>
                          <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Project Credits */}
          <section aria-labelledby="credits-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2">
              <div>
                <h2 id="credits-heading" className="type-h2 text-ink">
                  Project Credits ({credits.length})
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Contributor-owned attribution records detailing exact scope
                  and department.
                </p>
              </div>
              <Badge tone="outline">CreditRecord Layer</Badge>
            </div>

            <div className="divide-y divide-rule border border-rule bg-surface">
              {credits.map((credit) => {
                const project = getProjectById(credit.projectId);
                if (!project) return null;

                return (
                  <article key={credit.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">
                          {credit.department} · {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                          {project.releaseYear}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-medium text-ink">
                          <Link
                            href={`/projects/${project.slug}`}
                            className="hover:text-accent"
                          >
                            {project.title}
                          </Link>
                        </h3>
                        <p className="text-sm font-medium text-accent">
                          {credit.roleTitle}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Badge
                          tone={
                            credit.acceptanceState === "accepted"
                              ? "accent"
                              : "editorial"
                          }
                        >
                          <ShieldCheck aria-hidden="true" className="size-3" />
                          <span>
                            {credit.acceptanceState === "accepted"
                              ? "Accepted (Demo)"
                              : "Pending Confirmation (Demo)"}
                          </span>
                        </Badge>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {credit.contributionNote}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <span className="font-mono text-ink-muted">
                        Visibility: {credit.visibility.replace("_", " ")}
                      </span>
                      <Link
                        href={`/projects/${project.slug}`}
                        className="inline-flex items-center gap-1 font-mono text-accent hover:underline"
                      >
                        <span>View full project ledger</span>
                        <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Experience */}
          <section aria-labelledby="experience-heading" className="space-y-4">
            <h2
              id="experience-heading"
              className="type-h2 border-b border-rule pb-2 text-ink"
            >
              Experience
            </h2>
            <div className="divide-y divide-rule border border-rule bg-surface">
              {person.experience.map((exp) => (
                <div key={exp.id} className="p-5 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {exp.roleTitle}
                    </h3>
                    <span className="font-mono text-xs text-ink-muted">
                      {exp.periodLabel}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-accent">
                    {exp.organisationSlug ? (
                      <Link
                        href={`/organisations/${exp.organisationSlug}`}
                        className="hover:underline"
                      >
                        {exp.organisationName}
                      </Link>
                    ) : (
                      exp.organisationName
                    )}
                  </p>
                  <p className="text-sm text-ink-secondary">{exp.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar: Skills, Collaborators, Organisations, Portfolio Links */}
        <aside className="space-y-6 lg:col-span-4">
          <Surface className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">Skills &amp; Tools</h2>
            <div className="flex flex-wrap gap-1.5">
              {person.skills.map((skill) => (
                <Badge key={skill} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          </Surface>

          <Surface className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">
              Collaborators ({collaborators.length})
            </h2>
            <p className="text-xs text-ink-muted">
              Professionals who share canonical project credits with{" "}
              {person.displayName}.
            </p>
            <ul className="divide-y divide-rule border-t border-rule">
              {collaborators.map((collab) => (
                <li key={collab.id} className="py-3">
                  <Link
                    href={`/people/${collab.handle}`}
                    className="group flex items-center gap-3"
                  >
                    <Image
                      src={collab.avatarUrl}
                      alt={collab.displayName}
                      width={40}
                      height={40}
                      unoptimized
                      className="size-10 shrink-0 rounded-[2px] border border-rule object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink group-hover:text-accent">
                        {collab.displayName}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {collab.primaryDiscipline}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Surface>

          <Surface className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">
              Organisation Associations ({organisations.length})
            </h2>
            <ul className="divide-y divide-rule border-t border-rule">
              {organisations.map((org) => (
                <li key={org.id} className="py-3">
                  <Link
                    href={`/organisations/${org.slug}`}
                    className="group flex items-center gap-3"
                  >
                    <Image
                      src={org.logoUrl}
                      alt={`${org.name} emblem`}
                      width={40}
                      height={40}
                      unoptimized
                      className="size-10 shrink-0 rounded-[2px] border border-rule object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink group-hover:text-accent">
                        {org.name}
                      </p>
                      <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted">
                        {ORGANISATION_TYPE_LABELS[org.organisationType]}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Surface>

          <Surface tone="muted" className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">Portfolio Links (Demo)</h2>
            <ul className="space-y-2.5 text-xs">
              {person.portfolioLinks.map((link) => (
                <li
                  key={link.label}
                  className="flex items-start justify-between gap-2 border-t border-rule pt-2.5"
                >
                  <div>
                    <p className="font-medium text-ink">{link.label}</p>
                    <p className="font-mono text-ink-muted">{link.urlLabel}</p>
                  </div>
                  <ExternalLink
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 text-ink-muted"
                  />
                </li>
              ))}
            </ul>
          </Surface>
        </aside>
      </div>
    </div>
  );
}
