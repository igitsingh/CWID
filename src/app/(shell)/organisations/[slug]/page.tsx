import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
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
import { AuthActionButton, Badge, Surface } from "@/components/ui";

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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Organisations Directory</span>
        </Link>
      </nav>

      {/* Organisation Identity Card */}
      <Surface className="p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Image
              src={org.logoUrl}
              alt={`${org.name} emblem`}
              width={104}
              height={104}
              priority
              unoptimized
              className="size-24 sm:size-26 shrink-0 rounded-[6px] border border-rule bg-surface object-contain p-2"
            />

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="outline">
                  {ORGANISATION_TYPE_LABELS[org.organisationType]}
                </Badge>
                <Badge tone="editorial">Demo Organisation</Badge>
              </div>
              <h1
                id="main-heading"
                tabIndex={-1}
                className="type-display text-ink focus:outline-none"
              >
                {org.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-4" />
                  <span>{org.headquartersLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                  <Globe aria-hidden="true" className="size-4" />
                  <span>{org.websiteLabel}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <AuthActionButton
              label="Inquire / Commission"
              variant="primary"
              actionTitle={`Contact ${org.name}`}
              actionSummary="Direct commissioning inquiries and WIP Studio organisation profile management require an authenticated WIP session."
            />
          </div>
        </div>

        <p className="mt-6 border-t border-rule pt-6 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
          {org.description}
        </p>
      </Surface>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Selected Projects */}
        <section
          aria-labelledby="org-projects-heading"
          className="space-y-4 lg:col-span-8"
        >
          <div className="flex items-baseline justify-between border-b border-rule pb-3">
            <h2 id="org-projects-heading" className="type-h2 text-ink">
              Selected Projects ({projects.length})
            </h2>
            <span className="text-xs text-ink-secondary">
              Individual credits remain contributor-owned
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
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
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="outline">
                          {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                          {project.releaseYear}
                        </Badge>
                        <Badge tone="accent">{roleLabel}</Badge>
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

                  <div className="border-t border-rule bg-surface-muted/40 px-5 py-3">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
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
                As a commissioning brand, {org.name} partners with external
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
                          width={44}
                          height={44}
                          unoptimized
                          className="size-11 shrink-0 rounded-[6px] border border-rule object-cover"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink group-hover:text-accent">
                            {person.displayName}
                          </p>
                          <p className="text-xs font-medium text-accent">
                            {member.roleTitle}
                          </p>
                          <p className="text-xs text-ink-secondary">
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
            <p className="text-xs text-ink-secondary">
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
                      width={44}
                      height={44}
                      unoptimized
                      className="size-11 shrink-0 rounded-[6px] border border-rule object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink group-hover:text-accent">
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
