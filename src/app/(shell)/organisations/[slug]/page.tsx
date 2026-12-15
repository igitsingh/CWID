import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Globe, MapPin } from "lucide-react";
import {
  DEMO_ORGANISATIONS,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
  getOrganisationBySlug,
  getPersonById,
  getProfessionalsForOrganisation,
  getProjectsForOrganisation,
} from "@/data/demo";
import {
  AuthActionButton,
  Badge,
  StatusNotice,
  Surface,
} from "@/components/ui";

export function generateStaticParams() {
  return DEMO_ORGANISATIONS.map((org) => ({ slug: org.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const org = getOrganisationBySlug(slug);
  if (!org) return { title: "Organisation Not Found" };
  return {
    title: org.name,
    description: org.focusSummary,
  };
}

export default async function OrganisationProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = getOrganisationBySlug(slug);
  if (!org) {
    notFound();
  }

  const projects = getProjectsForOrganisation(org.id);
  const associatedProfessionals = getProfessionalsForOrganisation(org.id);

  return (
    <div className="space-y-10">
      <nav aria-label="Breadcrumb">
        <Link
          href="/organisations"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>Back to Organisations Directory</span>
        </Link>
      </nav>

      {/* Organisation Header */}
      <header className="border-b border-rule pb-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Image
              src={org.logoUrl}
              alt={`${org.name} emblem`}
              width={96}
              height={96}
              unoptimized
              className="size-24 shrink-0 rounded-[2px] border border-rule object-cover"
            />

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="editorial">Demonstration Organisation</Badge>
                <Badge tone="outline">
                  {ORGANISATION_TYPE_LABELS[org.organisationType]}
                </Badge>
              </div>
              <h1
                id="main-heading"
                tabIndex={-1}
                className="type-display text-ink focus:outline-none"
              >
                {org.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-3.5" />
                  <span>{org.headquartersLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Globe aria-hidden="true" className="size-3.5" />
                  <span>{org.websiteLabel} (Demo)</span>
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <AuthActionButton
              label="Inquire / Commission"
              variant="primary"
              actionTitle={`Contact ${org.name}`}
              actionSummary="Direct commissioning inquiries and organisation verification claims require an authenticated CWID session, arriving with Supabase Auth in Milestone 3."
            />
          </div>
        </div>

        <p className="mt-6 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
          {org.description}
        </p>
      </header>

      <StatusNotice title="Contributor Credit Independence">
        Projects listed below record {org.name}&apos;s commissioning,
        production, or studio role. Individual contributor credits on those
        projects remain independently owned and governed by each person.
      </StatusNotice>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Selected Projects */}
        <section
          aria-labelledby="org-projects-heading"
          className="space-y-4 lg:col-span-8"
        >
          <div className="flex items-baseline justify-between border-b border-rule pb-2">
            <h2 id="org-projects-heading" className="type-h2 text-ink">
              Selected Projects ({projects.length})
            </h2>
            <span className="font-mono text-xs text-ink-muted">
              Shared work records
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {projects.map((project) => {
              const roleLabel =
                project.commissioningOrganisationId === org.id &&
                project.productionOrganisationId === org.id
                  ? "Commissioner & Production"
                  : project.commissioningOrganisationId === org.id
                    ? "Client / Commissioner"
                    : project.productionOrganisationId === org.id
                      ? "Production"
                      : "Associated Studio";

              return (
                <article
                  key={project.id}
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
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="outline">
                          {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                          {project.releaseYear}
                        </Badge>
                        <Badge tone="accent">{roleLabel}</Badge>
                      </div>
                      <h3 className="font-display text-lg font-medium text-ink">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="hover:text-accent"
                        >
                          {project.title}
                        </Link>
                      </h3>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {project.logline}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-rule px-5 py-3">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
                    >
                      <span>View project credits</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Sidebar: Team & Associated Professionals */}
        <aside className="space-y-6 lg:col-span-4">
          <Surface className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">
              Organisation Team ({org.team.length})
            </h2>
            {org.team.length === 0 ? (
              <p className="text-xs leading-relaxed text-ink-secondary">
                As a commissioning brand, {org.name} works with external
                production houses and freelance crews rather than maintaining an
                internal production roster in this demo set.
              </p>
            ) : (
              <ul className="divide-y divide-rule border-t border-rule">
                {org.team.map((member) => {
                  const person = getPersonById(member.personId);
                  if (!person) return null;
                  return (
                    <li key={member.personId} className="py-3">
                      <Link
                        href={`/people/${person.handle}`}
                        className="group flex items-center gap-3"
                      >
                        <Image
                          src={person.avatarUrl}
                          alt={person.displayName}
                          width={40}
                          height={40}
                          unoptimized
                          className="size-10 shrink-0 rounded-[2px] border border-rule object-cover"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink group-hover:text-accent">
                            {person.displayName}
                          </p>
                          <p className="text-xs text-accent">
                            {member.roleTitle}
                          </p>
                          <p className="font-mono text-[0.6875rem] text-ink-muted">
                            {member.department}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Surface>

          <Surface tone="muted" className="p-5 space-y-3">
            <h2 className="type-h3 text-ink">
              Associated Professionals ({associatedProfessionals.length})
            </h2>
            <p className="text-xs text-ink-muted">
              Credited collaborators across {org.name}&apos;s projects.
            </p>
            <ul className="divide-y divide-rule border-t border-rule">
              {associatedProfessionals.map((person) => (
                <li key={person.id} className="py-3">
                  <Link
                    href={`/people/${person.handle}`}
                    className="group flex items-center gap-3"
                  >
                    <Image
                      src={person.avatarUrl}
                      alt={person.displayName}
                      width={40}
                      height={40}
                      unoptimized
                      className="size-10 shrink-0 rounded-[2px] border border-rule object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink group-hover:text-accent">
                        {person.displayName}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {person.primaryDiscipline} · {person.locationLabel}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Surface>
        </aside>
      </div>
    </div>
  );
}
