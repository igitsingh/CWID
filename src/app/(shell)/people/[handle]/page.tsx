import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Layers,
  MapPin,
} from "lucide-react";
import { DEMO_PEOPLE } from "@/data/demo";
import {
  AVAILABILITY_LABELS,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
} from "@/lib/labels";
import { getPublicProfileByHandle } from "@/modules/people/queries";
import { getPublicListedSlatesForOwner } from "@/modules/people/slates";
import { resolveCreditStatusDisplay } from "@/modules/projects";
import { RecentVisitTracker } from "@/components/domain/RecentVisitTracker";
import { AuthActionButton, Badge, CopyLinkButton, Surface } from "@/components/ui";

export function generateStaticParams() {
  return DEMO_PEOPLE.map((person) => ({ handle: person.handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const dataset = await getPublicProfileByHandle(handle);
  if (!dataset) {
    return { title: "Profile Not Found" };
  }
  return {
    title: `${dataset.person.displayName} — ${dataset.person.primaryDiscipline}`,
    description: dataset.person.headline,
  };
}

async function PersonProfileContent({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const dataset = await getPublicProfileByHandle(handle);
  if (!dataset) {
    notFound();
  }

  const { source, person, creditItems, organisations, collaborators } = dataset;
  const publicSlates =
    source === "supabase"
      ? await getPublicListedSlatesForOwner(person.id, person.handle, person.displayName)
      : [];
  const portfolioEntries = creditItems.filter((item) => item.portfolioEntry !== null);

  return (
    <div className="space-y-10">
      <RecentVisitTracker
        kind="person"
        href={`/people/${person.handle}`}
        title={person.displayName}
        subtitle={person.primaryDiscipline}
      />
      <nav aria-label="Breadcrumb">
        <Link
          href="/people"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>People Directory</span>
        </Link>
      </nav>

      {/* Editorial Portfolio Header Card */}
      <Surface className="p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <Image
              src={person.avatarUrl}
              alt={person.displayName}
              width={136}
              height={136}
              priority
              unoptimized
              className="size-28 sm:size-34 shrink-0 rounded-[6px] border border-rule object-cover object-top"
            />
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={
                    person.availability === "open_to_work"
                      ? "accent"
                      : "outline"
                  }
                >
                  {AVAILABILITY_LABELS[person.availability]}
                </Badge>
                {source === "demo" ? (
                  <Badge tone="editorial">Demo Profile</Badge>
                ) : (
                  <Badge tone="outline">WIP Profile</Badge>
                )}
              </div>

              <div>
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="type-display text-ink focus:outline-none"
                >
                  {person.displayName}
                </h1>
                <p className="mt-1.5 text-base font-medium text-accent">
                  {person.primaryDiscipline}
                  {person.secondaryDisciplines.length > 0
                    ? ` · ${person.secondaryDisciplines.join(" · ")}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-4" />
                  <span>{person.locationLabel}</span>
                </span>
                <span className="font-mono text-xs text-ink-secondary">
                  @{person.handle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <CopyLinkButton
              path={`/people/${person.handle}`}
              label="Copy WIP link"
              copiedLabel="Link copied"
              variant="secondary"
            />
            <AuthActionButton
              label="Request Collaboration"
              variant="primary"
              actionTitle={`Contact ${person.displayName}`}
              actionSummary="Direct project inquiries and collaboration requests require an authenticated WIP account."
            />
          </div>
        </div>

        <div className="mt-6 border-t border-rule pt-6 max-w-[68ch] space-y-2.5">
          {person.headline ? (
            <p className="text-base font-medium leading-relaxed text-ink">
              {person.headline}
            </p>
          ) : null}
          {person.statement ? (
            <p className="text-sm leading-relaxed text-ink-secondary">
              {person.statement}
            </p>
          ) : null}
        </div>
      </Surface>

      {/* Main Content + Sidebar */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          {/* Featured Work (Portfolio Entries) */}
          <section aria-labelledby="portfolio-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
              <div>
                <h2 id="portfolio-heading" className="type-h2 text-ink">
                  Featured Work
                </h2>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  Selected projects curated by {person.displayName} from their
                  accepted credits.
                </p>
              </div>
              <span className="font-mono text-xs text-ink-secondary">
                {portfolioEntries.length} curated
              </span>
            </div>

            {portfolioEntries.length === 0 ? (
              <Surface className="p-6 text-sm text-ink-secondary">
                {source === "demo"
                  ? "No featured work selected in this demonstration profile."
                  : "No curated portfolio highlights selected yet."}
              </Surface>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {portfolioEntries.map(({ project, portfolioEntry }) => {
                  if (!portfolioEntry) return null;
                  return (
                    <article
                      key={portfolioEntry.id}
                      className="flex flex-col justify-between overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(23,23,23,0.05)]"
                    >
                      <div>
                        <Link
                          href={`/projects/${project.slug}`}
                          className="block"
                        >
                          <Image
                            src={project.artworkUrl}
                            alt={`${project.title} project artwork`}
                            width={1920}
                            height={1080}
                            unoptimized
                            className="block w-full h-auto border-b border-rule bg-surface-muted"
                          />
                        </Link>
                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Badge tone="outline">
                              {PROJECT_MEDIUM_LABELS[project.medium]}
                            </Badge>
                            <span className="font-mono text-xs text-ink-secondary">
                              {project.releaseYear}
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-medium text-ink">
                            <Link
                              href={`/projects/${project.slug}`}
                              className="hover:text-accent"
                            >
                              {portfolioEntry.customHeading}
                            </Link>
                          </h3>
                          <p className="text-sm leading-relaxed text-ink-secondary">
                            {portfolioEntry.curatorCommentary}
                          </p>
                        </div>
                      </div>
                      <div className="border-t border-rule bg-surface-muted/40 px-5 py-3">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                        >
                          <span>View project record</span>
                          <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Public WIP Slates */}
          {publicSlates.length > 0 ? (
            <section aria-labelledby="public-slates-heading" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
                <div>
                  <h2 id="public-slates-heading" className="type-h2 text-ink">
                    WIP Slates ({publicSlates.length})
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-secondary">
                    Focused collections curated by {person.displayName} for specific briefs and collaborators.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {publicSlates.map((slate) => (
                  <Link
                    key={slate.id}
                    href={`/people/${person.handle}/slates/${slate.slug}`}
                    className="group flex flex-col justify-between rounded-[8px] border border-rule bg-surface p-5 shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-colors hover:border-accent"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="editorial">
                          <Layers aria-hidden="true" className="size-3" />
                          <span>WIP Slate</span>
                        </Badge>
                        <span className="font-mono text-xs text-ink-secondary">
                          {slate.items.length} credit{slate.items.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-medium text-ink group-hover:text-accent">
                        {slate.title}
                      </h3>
                      {slate.focusLabel ? (
                        <p className="text-xs font-medium text-accent">
                          {slate.focusLabel}
                        </p>
                      ) : null}
                      {slate.pitchNote ? (
                        <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {slate.pitchNote}
                        </p>
                      ) : null}
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <span>Open Slate</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {/* Complete Project Credits */}
          <section aria-labelledby="credits-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
              <div>
                <h2 id="credits-heading" className="type-h2 text-ink">
                  Project Credits ({creditItems.length})
                </h2>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  Exact roles and individual contribution statements governed by{" "}
                  {person.displayName}. Self-attested and accepted credits record
                  contributor-owned experience; independently confirmed badges
                  require multi-party verification.
                </p>
              </div>
            </div>

            {creditItems.length === 0 ? (
              <Surface className="p-6 text-sm text-ink-secondary">
                No public project credits have been added to this profile yet.
              </Surface>
            ) : (
              <div className="divide-y divide-rule overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)]">
                {creditItems.map(({ credit, project }) => {
                  const statusDisplay = resolveCreditStatusDisplay(
                    {
                      status: credit.dbStatus ?? credit.acceptanceState,
                      acceptanceState: credit.acceptanceState,
                      confirmationState: credit.confirmationState,
                      isDisplayableAsConfirmed: credit.isDisplayableAsConfirmed,
                      sourceLabel: credit.sourceLabel,
                    },
                    {
                      isDemo: credit.isDemo,
                      sourceLabel: credit.sourceLabel,
                    },
                  );

                  return (
                    <article
                      key={credit.id}
                      className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-12 sm:items-start"
                    >
                      <div className="sm:col-span-3">
                        <Link href={`/projects/${project.slug}`} className="block">
                          <Image
                            src={project.artworkUrl}
                            alt={`${project.title} thumbnail`}
                            width={1920}
                            height={1080}
                            unoptimized
                            className="block w-full h-auto rounded-[4px] border border-rule bg-surface-muted"
                          />
                        </Link>
                      </div>

                      <div className="sm:col-span-9 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                              <span>{credit.department}</span>
                              <span>·</span>
                              <span>{PROJECT_MEDIUM_LABELS[project.medium]}</span>
                              <span className="font-mono">
                                ({project.releaseYear})
                              </span>
                            </div>
                            <h3 className="mt-0.5 font-display text-xl font-medium text-ink">
                              <Link
                                href={`/projects/${project.slug}`}
                                className="hover:text-accent"
                              >
                                {project.title}
                              </Link>
                            </h3>
                            <p className="text-sm font-semibold text-accent">
                              {credit.roleTitle}
                            </p>
                          </div>

                          <Badge tone={statusDisplay.badgeTone}>
                            {statusDisplay.showVerificationMark ? (
                              <CheckCircle2 aria-hidden="true" className="size-3" />
                            ) : null}
                            <span>{statusDisplay.label}</span>
                          </Badge>
                        </div>

                        <p className="text-sm leading-relaxed text-ink-secondary">
                          {credit.contributionNote}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                          <span className="font-mono text-ink-secondary">
                            Visibility: {credit.visibility.replace("_", " ")}
                          </span>
                          <Link
                            href={`/projects/${project.slug}`}
                            className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                          >
                            <span>Full project credits</span>
                            <ArrowUpRight aria-hidden="true" className="size-3.5" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Experience */}
          {person.experience.length > 0 ? (
            <section aria-labelledby="experience-heading" className="space-y-4">
              <h2
                id="experience-heading"
                className="type-h2 border-b border-rule pb-3 text-ink"
              >
                Experience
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
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {exp.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          {person.skills.length > 0 ? (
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
          ) : null}

          <Surface className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">
              Collaborators ({collaborators.length})
            </h2>
            <p className="text-xs text-ink-secondary">
              Professionals credited alongside {person.displayName}.
            </p>
            {collaborators.length === 0 ? (
              <p className="border-t border-rule pt-3 text-xs text-ink-secondary">
                No registered WIP collaborators linked yet.
              </p>
            ) : (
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
                        width={44}
                        height={44}
                        unoptimized
                        className="size-11 shrink-0 rounded-[6px] border border-rule object-cover object-top"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink group-hover:text-accent">
                          {collab.displayName}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {collab.primaryDiscipline}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Surface>

          <Surface className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">
              Organisation Associations ({organisations.length})
            </h2>
            {organisations.length === 0 ? (
              <p className="border-t border-rule pt-3 text-xs text-ink-secondary">
                No public organisation links yet.
              </p>
            ) : (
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
                        width={44}
                        height={44}
                        unoptimized
                        className="size-11 shrink-0 rounded-[4px] border border-rule object-contain p-1"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink group-hover:text-accent">
                          {org.name}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {ORGANISATION_TYPE_LABELS[org.organisationType]}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Surface>

          {person.portfolioLinks.length > 0 ? (
            <Surface tone="muted" className="p-5 space-y-3">
              <h2 className="type-h3 text-ink">Portfolio Links</h2>
              <ul className="space-y-2.5 text-xs">
                {person.portfolioLinks.map((link) => (
                  <li
                    key={link.label}
                    className="flex items-start justify-between gap-2 border-t border-rule pt-2.5"
                  >
                    <div>
                      <p className="font-medium text-ink">{link.label}</p>
                      <p className="font-mono text-ink-secondary">
                        {link.urlLabel}
                      </p>
                    </div>
                    <ExternalLink
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 text-ink-secondary"
                    />
                  </li>
                ))}
              </ul>
            </Surface>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export default function PersonProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading profile…
        </Surface>
      }
    >
      <PersonProfileContent params={params} />
    </Suspense>
  );
}
