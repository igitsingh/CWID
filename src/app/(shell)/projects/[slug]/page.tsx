import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import {
  DEMO_PROJECTS,
  PROJECT_MEDIUM_LABELS,
  getCreditsForProject,
  getOrganisationById,
  getPersonById,
  getPortfolioForProject,
  getProjectBySlug,
} from "@/data/demo";
import type { CreditRecord } from "@/modules/projects";
import { AuthActionButton, Badge, Surface } from "@/components/ui";

export function generateStaticParams() {
  return DEMO_PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project Not Found" };
  return {
    title: `${project.title} (${project.releaseYear})`,
    description: project.logline,
  };
}

function formatCompensation(comp: CreditRecord["compensation"]): string {
  if (!comp.disclosed) return "Compensation kept private by contributor";
  const labels: Record<
    Exclude<CreditRecord["compensation"], { disclosed: false }>["arrangement"],
    string
  > = {
    paid_commission: "Paid commission",
    salaried_staff: "Salaried staff",
    revenue_share: "Revenue share",
    pro_bono_collaborative: "Collaborative / Pro bono",
  };
  return comp.note
    ? `${labels[comp.arrangement]} (${comp.note})`
    : labels[comp.arrangement];
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const credits = getCreditsForProject(project.id);
  const portfolioEntries = getPortfolioForProject(project.id);

  const commissioningOrg = project.commissioningOrganisationId
    ? getOrganisationById(project.commissioningOrganisationId)
    : null;
  const productionOrg = project.productionOrganisationId
    ? getOrganisationById(project.productionOrganisationId)
    : null;
  const associatedOrgs = project.associatedOrganisationIds
    .map((id) => getOrganisationById(id))
    .filter((o): o is NonNullable<typeof o> => Boolean(o));

  const departments = Array.from(
    credits.reduce<Map<string, CreditRecord[]>>((map, credit) => {
      const existing = map.get(credit.department) ?? [];
      existing.push(credit);
      map.set(credit.department, existing);
      return map;
    }, new Map()),
  );

  return (
    <div className="space-y-12">
      <nav aria-label="Breadcrumb">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Projects Directory</span>
        </Link>
      </nav>

      {/* Editorial Project Hero */}
      <Surface className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 flex items-center bg-[#18120E] border-b border-rule lg:border-b-0 lg:border-e">
            <Image
              src={project.artworkUrl}
              alt={`${project.title} project artwork`}
              width={1920}
              height={1080}
              priority
              unoptimized
              className="block w-full h-auto"
            />
          </div>

          <div className="p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="editorial">
                  {PROJECT_MEDIUM_LABELS[project.medium]}
                </Badge>
                <Badge tone="outline">{project.releaseYear}</Badge>
                <span className="font-mono text-xs text-ink-secondary">
                  {project.runtimeOrFormat}
                </span>
              </div>

              <h1
                id="main-heading"
                tabIndex={-1}
                className="type-display text-ink focus:outline-none"
              >
                {project.title}
              </h1>

              <p className="text-base font-medium leading-relaxed text-ink">
                {project.logline}
              </p>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {project.description}
              </p>
            </div>

            <div className="space-y-5 border-t border-rule pt-5">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-ink-secondary">
                    Client / Commissioner
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {commissioningOrg ? (
                      <Link
                        href={`/organisations/${commissioningOrg.slug}`}
                        className="text-accent hover:underline"
                      >
                        {commissioningOrg.name}
                      </Link>
                    ) : (
                      "Independent"
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-ink-secondary">
                    Production
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {productionOrg ? (
                      <Link
                        href={`/organisations/${productionOrg.slug}`}
                        className="text-accent hover:underline"
                      >
                        {productionOrg.name}
                      </Link>
                    ) : (
                      "Independent crew"
                    )}
                  </dd>
                </div>

                {associatedOrgs.length > 0 ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-ink-secondary">
                      Associated Studios &amp; Partners
                    </dt>
                    <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                      {associatedOrgs.map((org) => (
                        <Link
                          key={org.id}
                          href={`/organisations/${org.slug}`}
                          className="text-accent hover:underline"
                        >
                          {org.name}
                        </Link>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <AuthActionButton
                label="Propose Credit or Request Amendment"
                variant="primary"
                className="w-full sm:w-auto"
                actionTitle="Propose a Credit on This Project"
                actionSummary="Submitting credit invitations or amendment requests requires an authenticated WIP session. Accepted WIP Credits remain under each contributor's individual control."
              />
            </div>
          </div>
        </div>
      </Surface>

      {/* Contributor Credits Organised by Department */}
      <section aria-labelledby="contributors-heading" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <div>
            <h2 id="contributors-heading" className="type-h2 text-ink">
              Credits by Department ({credits.length})
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Each contributor controls their own role description, visibility,
              and optional compensation disclosure. Self-attested and accepted
              credits represent valid contributor-owned experience; independently
              confirmed labels reflect cross-party or organisation sign-off
              (demonstration records).
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {departments.map(([department, deptCredits]) => (
            <div key={department} className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary">
                {department} ({deptCredits.length})
              </h3>
              <div className="divide-y divide-rule overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)]">
                {deptCredits.map((credit) => {
                  const person = getPersonById(credit.contributorId);

                  return (
                    <article
                      key={credit.id}
                      className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-center"
                    >
                      <div className="flex items-center gap-3.5 lg:col-span-4">
                        {person ? (
                          <Link
                            href={`/people/${person.handle}`}
                            className="shrink-0"
                          >
                            <Image
                              src={person.avatarUrl}
                              alt={person.displayName}
                              width={52}
                              height={52}
                              unoptimized
                              className="size-13 rounded-[6px] border border-rule object-cover"
                            />
                          </Link>
                        ) : null}
                        <div className="min-w-0">
                          <h4 className="text-base font-semibold text-ink">
                            <Link
                              href={`/people/${credit.contributorHandle}`}
                              className="hover:text-accent hover:underline"
                            >
                              {credit.contributorName}
                            </Link>
                          </h4>
                          <p className="text-sm font-medium text-accent">
                            {credit.roleTitle}
                          </p>
                        </div>
                      </div>

                      <div className="lg:col-span-5">
                        <p className="text-sm leading-relaxed text-ink-secondary">
                          {credit.contributionNote}
                        </p>
                      </div>

                      <div className="flex flex-col gap-1.5 lg:col-span-3 lg:items-end">
                        <div className="flex flex-wrap gap-1.5 lg:justify-end">
                          <Badge
                            tone={
                              credit.confirmationState === "confirmed"
                                ? "accent"
                                : credit.acceptanceState === "accepted"
                                  ? "editorial"
                                  : "outline"
                            }
                          >
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                            <span>
                              {credit.confirmationState === "confirmed"
                                ? "Independently Confirmed (Demo)"
                                : credit.confirmationState === "self_attested"
                                  ? "Self-attested (Demo)"
                                  : credit.acceptanceState === "accepted"
                                    ? "Accepted Credit (Demo)"
                                    : credit.acceptanceState === "disputed"
                                      ? "Disputed"
                                      : "Proposed (Demo)"}
                            </span>
                          </Badge>
                          <Badge tone="outline">
                            {credit.visibility.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                          <Lock aria-hidden="true" className="size-3 shrink-0" />
                          <span>{formatCompensation(credit.compensation)}</span>
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Project Record vs Credit Record vs Portfolio Entry */}
      <section aria-labelledby="triad-heading" className="space-y-4">
        <div className="border-b border-rule pb-3">
          <h2 id="triad-heading" className="type-h2 text-ink">
            Record Structure &amp; Portfolio Curations
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            WIP keeps the shared project record, each contributor&apos;s
            accepted credit, and individual portfolio framing cleanly separated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Surface className="p-6 space-y-2">
            <Badge tone="outline">1 · Shared Project Record</Badge>
            <h3 className="type-h3 text-ink">{project.title}</h3>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Canonical work metadata ({PROJECT_MEDIUM_LABELS[project.medium]},{" "}
              {project.releaseYear}) connecting {credits.length} independent
              contributors and associated organisations.
            </p>
          </Surface>

          <Surface className="p-6 space-y-2">
            <Badge tone="outline">2 · Individual Credit Records</Badge>
            <h3 className="type-h3 text-ink">Contributor-Owned</h3>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Each contributor governs their own role description, visibility,
              and compensation disclosure—never silently overwritten by{" "}
              {commissioningOrg?.name ?? productionOrg?.name ?? "a project owner"}.
            </p>
          </Surface>

          <Surface tone="muted" className="p-6 space-y-2.5">
            <Badge tone="outline">
              3 · Portfolio Entries ({portfolioEntries.length})
            </Badge>
            <h3 className="type-h3 text-ink">Personal Showcases</h3>
            {portfolioEntries.length === 0 ? (
              <p className="text-sm text-ink-secondary">
                No contributors have curated this project as a featured
                portfolio case study in the demo dataset.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {portfolioEntries.map((entry) => {
                  const owner = getPersonById(entry.ownerPersonId);
                  if (!owner) return null;
                  return (
                    <li key={entry.id} className="border-t border-rule pt-2">
                      <p className="font-semibold text-ink">
                        {entry.customHeading}
                      </p>
                      <p className="mt-0.5 text-ink-secondary">
                        Curated by{" "}
                        <Link
                          href={`/people/${owner.handle}`}
                          className="font-medium text-accent hover:underline"
                        >
                          {owner.displayName}
                        </Link>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Surface>
        </div>
      </section>
    </div>
  );
}
