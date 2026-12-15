import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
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

  // Group credits by department preserving insertion order
  const departments = Array.from(
    credits.reduce<Map<string, CreditRecord[]>>((map, credit) => {
      const existing = map.get(credit.department) ?? [];
      existing.push(credit);
      map.set(credit.department, existing);
      return map;
    }, new Map()),
  );

  return (
    <div className="space-y-10">
      <nav aria-label="Breadcrumb">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>Back to Projects Database</span>
        </Link>
      </nav>

      {/* Project Header & Artwork */}
      <header className="grid grid-cols-1 gap-8 border-b border-rule pb-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-6">
          <Image
            src={project.artworkUrl}
            alt={`${project.title} project artwork`}
            width={800}
            height={500}
            unoptimized
            className="aspect-[16/10] w-full rounded-[2px] border border-rule object-cover"
          />
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="editorial">Demonstration Project Record</Badge>
            <Badge tone="outline">
              {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
            </Badge>
            <Badge tone="neutral">{project.runtimeOrFormat}</Badge>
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

          <dl className="grid grid-cols-1 gap-4 border-t border-rule pt-4 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">
                Client / Commissioning Organisation
              </dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                {commissioningOrg ? (
                  <Link
                    href={`/organisations/${commissioningOrg.slug}`}
                    className="text-accent hover:underline"
                  >
                    {commissioningOrg.name}
                  </Link>
                ) : (
                  "Independent / Self-commissioned"
                )}
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">
                Production Organisation
              </dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                {productionOrg ? (
                  <Link
                    href={`/organisations/${productionOrg.slug}`}
                    className="text-accent hover:underline"
                  >
                    {productionOrg.name}
                  </Link>
                ) : (
                  "Independent crew unit"
                )}
              </dd>
            </div>

            {associatedOrgs.length > 0 ? (
              <div className="sm:col-span-2">
                <dt className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">
                  Other Associated Organisations
                </dt>
                <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {associatedOrgs.map((org) => (
                    <Link
                      key={org.id}
                      href={`/organisations/${org.slug}`}
                      className="font-medium text-accent hover:underline"
                    >
                      {org.name}
                    </Link>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="pt-2">
            <AuthActionButton
              label="Propose Credit or Request Amendment"
              variant="primary"
              actionTitle="Propose a Credit on This Project"
              actionSummary="Submitting credit invitations or proposing amendments requires an authenticated CWID session. Accepted credits belong to the contributor and cannot be silently altered by project creators."
            />
          </div>
        </div>
      </header>

      {/* Contributor List Organised by Department */}
      <section aria-labelledby="contributors-heading" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <div>
            <h2 id="contributors-heading" className="type-h2 text-ink">
              Contributor Credits by Department ({credits.length})
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Each contributor controls their own role description, visibility,
              and optional compensation disclosure. Confirmation statuses below
              reflect demonstration records.
            </p>
          </div>
          <Badge tone="outline">CreditRecord Layer</Badge>
        </div>

        <div className="space-y-6">
          {departments.map(([department, deptCredits]) => (
            <div key={department} className="space-y-3">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
                {department} ({deptCredits.length})
              </h3>
              <div className="divide-y divide-rule border border-rule bg-surface">
                {deptCredits.map((credit) => {
                  const person = getPersonById(credit.contributorId);

                  return (
                    <article
                      key={credit.id}
                      className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-start"
                    >
                      <div className="flex items-start gap-3.5 lg:col-span-4">
                        {person ? (
                          <Link
                            href={`/people/${person.handle}`}
                            className="shrink-0"
                          >
                            <Image
                              src={person.avatarUrl}
                              alt={person.displayName}
                              width={48}
                              height={48}
                              unoptimized
                              className="size-12 rounded-[2px] border border-rule object-cover"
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

                      <div className="flex flex-col gap-2 lg:col-span-3 lg:items-end">
                        <div className="flex flex-wrap gap-1.5 lg:justify-end">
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
                                ? "Accepted · Demo"
                                : "Pending Confirmation · Demo"}
                            </span>
                          </Badge>
                          <Badge tone="outline">
                            {credit.visibility.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="inline-flex items-center gap-1.5 font-mono text-[0.72rem] text-ink-muted">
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

      {/* Preserving Distinction: Project Record vs Credit Record vs Portfolio Entry */}
      <section aria-labelledby="triad-heading" className="space-y-4">
        <div className="border-b border-rule pb-2">
          <h2 id="triad-heading" className="type-h2 text-ink">
            How This Project Appears Across CWID Layers
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            CWID separates the shared Project Record, individual Credit Records,
            and personal Portfolio Entries so one contributor&apos;s framing never
            overwrites another&apos;s work record.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Surface className="p-5 space-y-2">
            <Badge tone="outline">1 · Project Record</Badge>
            <h3 className="type-h3 text-ink">{project.title}</h3>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Canonical metadata ({PROJECT_MEDIUM_LABELS[project.medium]},{" "}
              {project.releaseYear}) shared neutrally by all {credits.length}{" "}
              linked contributors and associated organisations.
            </p>
          </Surface>

          <Surface className="p-5 space-y-2">
            <Badge tone="outline">2 · Credit Records ({credits.length})</Badge>
            <h3 className="type-h3 text-ink">Contributor-Owned Attribution</h3>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Each of the {credits.length} credits above is independently owned.
              Neither {commissioningOrg?.name ?? "a client"} nor{" "}
              {productionOrg?.name ?? "a producer"} can silently edit an
              accepted credit.
            </p>
          </Surface>

          <Surface tone="muted" className="p-5 space-y-2.5">
            <Badge tone="outline">
              3 · Portfolio Entries ({portfolioEntries.length})
            </Badge>
            <h3 className="type-h3 text-ink">Personal Curations</h3>
            {portfolioEntries.length === 0 ? (
              <p className="text-xs leading-relaxed text-ink-secondary">
                No contributors have highlighted this project as a featured
                portfolio case study in the demonstration set yet.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {portfolioEntries.map((entry) => {
                  const owner = getPersonById(entry.ownerPersonId);
                  if (!owner) return null;
                  return (
                    <li key={entry.id} className="border-t border-rule pt-2">
                      <p className="font-medium text-ink">{entry.customHeading}</p>
                      <p className="mt-0.5 text-ink-secondary">
                        Curated by{" "}
                        <Link
                          href={`/people/${owner.handle}`}
                          className="text-accent hover:underline"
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
