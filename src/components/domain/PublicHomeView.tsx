import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  ORGANISATION_TYPE_LABELS,
} from "@/lib/labels";
import type { OpportunitiesDirectoryDataset } from "@/modules/opportunities/queries";
import type { OrganisationsDirectoryDataset } from "@/modules/organisations/queries";
import type { PeopleDirectoryResult } from "@/modules/people/queries";
import type { ProjectsDirectoryDataset } from "@/modules/projects/queries";
import { HeroProjectMarquee } from "@/components/domain/HeroProjectMarquee";
import {
  WipCreditLedgerInspector,
  WipHeroClaimInput,
  WipSlateWorkbench,
} from "@/components/domain/public-home/PublicHomeInteractiveSections";
import {
  Badge,
  buttonClasses,
  GlyphDivider,
  GlyphPosterArt,
  Surface,
  WipWordmark,
} from "@/components/ui";

export interface PublicHomeViewProps {
  readonly isSupabaseConfigured: boolean;
  readonly peopleRes: PeopleDirectoryResult;
  readonly projectsRes: ProjectsDirectoryDataset;
  readonly orgsRes: OrganisationsDirectoryDataset;
  readonly oppsRes: OpportunitiesDirectoryDataset;
}

const WIP_PILLARS = [
  {
    code: "01",
    name: "WIP Profile",
    desc: "One verifiable creative record indexed by work, roles, and craft—never follower counts.",
  },
  {
    code: "02",
    name: "WIP Credits",
    desc: "Log film, brand film, YouTube, and podcast work—with IMDb import and co-creator confirmation.",
  },
  {
    code: "03",
    name: "WIP Slates",
    desc: "Curate focused 3–5 project pitch links for agencies, directors, or brands in seconds.",
  },
  {
    code: "04",
    name: "Projects & Rates",
    desc: "Transparent project scopes, full crew attribution, and disclosed market benchmarks.",
  },
] as const;

export function PublicHomeView({
  isSupabaseConfigured,
  peopleRes,
  projectsRes,
  orgsRes,
  oppsRes,
}: PublicHomeViewProps) {
  const sortedPeople = [...peopleRes.records].sort((a, b) => {
    if (a.person.handle === "isachinsingh") return -1;
    if (b.person.handle === "isachinsingh") return 1;
    return b.credits.length - a.credits.length;
  });

  const leadPerson = sortedPeople[0]?.person ?? null;
  const featuredPeople = sortedPeople.slice(0, 4);

  const primaryShowcaseProjects = projectsRes.projects.filter(
    (p) => p.runtimeOrFormat !== "IMDb Credit Import",
  );
  const marqueeProjects =
    primaryShowcaseProjects.length > 0 ? primaryShowcaseProjects : projectsRes.projects;
  const featuredOrgs = orgsRes.organisations.slice(0, 3);
  const featuredOpportunities = oppsRes.opportunities.slice(0, 3);

  const buildProfileHref = isSupabaseConfigured ? "/signup" : "/profile";

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* 1. Cinema Viewfinder Editorial Hero */}
      <section aria-labelledby="main-heading">
        <div className="relative overflow-hidden rounded-[22px] border border-rule bg-surface p-6 sm:p-9 lg:p-10 shadow-[0_6px_28px_rgba(38,27,19,0.04)]">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="relative space-y-6 lg:col-span-6">
              <GlyphPosterArt className="pointer-events-none absolute -top-6 -left-4 -z-0 w-60 opacity-20" />

              <div className="relative z-10 inline-flex items-center gap-2.5 rounded-full border border-rule bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink-secondary">
                <WipWordmark size="xs" />
                <span aria-hidden="true" className="text-rule-strong">
                  ·
                </span>
                <span>Work In Progress.</span>
              </div>

              <div className="relative z-10 space-y-4">
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="type-display text-ink focus:outline-none"
                >
                  Clients get the campaign. Creators get the views.{" "}
                  <span className="italic text-accent">You get the credit.</span>
                </h1>
                <p className="type-lead">
                  Your work. Your people. Your story—on the record.
                </p>
              </div>

              <div className="relative z-10 space-y-3">
                <WipHeroClaimInput targetHref={buildProfileHref} />
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <Link
                    href="/projects"
                    className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent"
                  >
                    <span>Explore work archive</span>
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                  <span aria-hidden="true" className="text-rule-strong">
                    ·
                  </span>
                  <Link
                    href="/login"
                    className="font-medium text-ink-secondary hover:text-ink"
                  >
                    Already have a profile? Sign in
                  </Link>
                </div>
              </div>

              <p className="relative z-10 pt-1 font-mono text-xs text-ink-secondary">
                Film Credits on IMDb.{" "}
                <span className="font-semibold text-accent">
                  Video Credits on WIP.
                </span>
              </p>
            </div>

            {/* Framed Cinema Monitor Holding Live Vertical Project Marquee */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[18px] border border-[#32261E] bg-[#1B1410] p-3 shadow-[0_22px_54px_rgba(38,27,19,0.16)]">
                <div className="mb-2.5 flex items-center justify-between px-1.5 text-[11px] font-mono text-[#E8DFD1]/75">
                  <span className="inline-flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    <span>CREDITED ARCHIVE</span>
                  </span>
                  <span>{marqueeProjects.length} PRODUCTIONS</span>
                </div>
                <HeroProjectMarquee projects={marqueeProjects} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Architectural 4-Pillar Strip */}
      <section aria-label="Core capabilities on WIP">
        <div className="grid grid-cols-1 divide-y divide-rule rounded-[16px] border border-rule bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {WIP_PILLARS.map((pillar) => (
            <div key={pillar.code} className="p-5 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] text-ink-secondary">
                <span className="text-accent font-semibold">{pillar.code}</span>
                <span>WIP SYSTEM</span>
              </div>
              <h2 className="font-display text-xl font-medium text-ink">
                {pillar.name}
              </h2>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Production Credit Roll Inspector */}
      <WipCreditLedgerInspector
        projects={marqueeProjects}
        creditsByProjectId={projectsRes.creditsByProjectId}
        organisationsById={projectsRes.organisationsById}
      />

      {/* 4. Interactive Live WIP Slate Workbench */}
      <WipSlateWorkbench leadPerson={leadPerson} projects={marqueeProjects} />

      {/* 5. Dark Studio Band: Disclosed Rates & Open Briefs */}
      <section
        aria-labelledby="opps-showcase-heading"
        className="overflow-hidden rounded-[22px] border border-[#34271F] bg-[#1C1410] p-6 sm:p-9 text-[#FAF7EF] shadow-[0_18px_46px_rgba(38,27,19,0.16)]"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#E8B29F]">
              03 · Rates &amp; Open Briefs
            </p>
            <h2
              id="opps-showcase-heading"
              className="font-display text-3xl font-medium leading-[1.12] text-white sm:text-4xl"
            >
              Know what work pays before you quote.
            </h2>
            <p className="text-sm leading-relaxed text-white/75">
              Benchmark project scopes on WIP Projects while keeping personal
              rates private—and browse open commissions where paid work and
              unpaid collaborations are always cleanly separated.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#FAF7EF] px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-white"
              >
                <span>Benchmark rates</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
              <Link
                href="/opportunities"
                className="inline-flex items-center gap-2 rounded-[10px] border border-white/20 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/45"
              >
                <span>All opportunities</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {featuredOpportunities.map((opp) => (
              <article
                key={opp.id}
                className="flex flex-col justify-between gap-3 rounded-[14px] border border-white/12 bg-white/[0.04] p-4 sm:flex-row sm:items-center transition-colors hover:border-white/25"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        opp.compensationKind === "paid"
                          ? "rounded-full bg-[#3B592D] px-2.5 py-0.5 text-[10px] font-semibold text-[#E5F2DB]"
                          : "rounded-full bg-[#B64A35]/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#F7C6B9]"
                      }
                    >
                      {opp.compensationKind === "paid"
                        ? "Paid Engagement"
                        : "Collaboration"}
                    </span>
                    <span className="font-mono text-[11px] text-white/60">
                      {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat]} · Due{" "}
                      {opp.deadlineLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-medium text-white">
                    {opp.title}
                  </h3>
                  <p className="text-xs text-white/70">
                    {opp.issuerName} · {opp.locationLabel}
                  </p>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="font-mono text-xs font-semibold text-[#F5D275]">
                    {opp.compensationSummary}
                  </span>
                  <Link
                    href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10"
                  >
                    <span>View brief</span>
                    <ArrowRight aria-hidden="true" className="size-3" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Practitioners Contact Sheet */}
      <GlyphDivider />
      <section aria-labelledby="featured-people-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <h2 id="featured-people-heading" className="type-h2 text-ink">
              Featured Practitioners
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Editors, directors, cinematographers, and designers—presented by
              credited work, never follower counts.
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
              className="flex flex-col justify-between overflow-hidden rounded-[12px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_8px_22px_rgba(23,23,23,0.05)]"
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
                    <span className="font-mono text-xs text-ink-secondary">
                      {credits.length} credit{credits.length === 1 ? "" : "s"}
                    </span>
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

      {/* 7. Studios & Commissioning Brands */}
      <GlyphDivider />
      <section aria-labelledby="featured-orgs-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <h2 id="featured-orgs-heading" className="type-h2 text-ink">
              Studios, Agencies &amp; Commissioning Brands
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Production houses, post studios, creator publishers, and brands
              indexed by the projects they commission and credit.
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
                className="group flex flex-col justify-between rounded-[12px] border border-rule bg-surface p-5 shadow-[0_1px_2px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(23,23,23,0.05)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <Image
                      src={org.logoUrl}
                      alt={`${org.name} emblem`}
                      width={52}
                      height={52}
                      unoptimized
                      className="size-13 shrink-0 rounded-[8px] border border-rule object-contain p-1"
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
                  <span>
                    {count} credited project{count === 1 ? "" : "s"}
                  </span>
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

      {/* 8. Architectural Closing Frame */}
      <Surface className="relative overflow-hidden rounded-[20px] p-8 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent">
              Your work. Your people. Your story.
            </p>
            <h2 className="type-h2 text-ink">
              Doing too much work?{" "}
              <span className="italic text-accent">And getting no credit?</span>
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Every accepted credit on WIP stays under contributor control—with
              private rate controls, targeted WIP Slates, and verified studio
              links across your career.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={buildProfileHref}
                className={buttonClasses({ variant: "primary" })}
              >
                <span>Build your profile</span>
              </Link>
              <Link
                href="/login"
                className={buttonClasses({ variant: "secondary" })}
              >
                Sign in
              </Link>
            </div>
          </div>
          <GlyphPosterArt className="hidden lg:block w-72 shrink-0" />
        </div>
      </Surface>
    </div>
  );
}
