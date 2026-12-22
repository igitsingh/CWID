import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  IndianRupee,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  AVAILABILITY_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  ORGANISATION_TYPE_LABELS,
  PROJECT_MEDIUM_LABELS,
} from "@/lib/labels";
import type { OpportunitiesDirectoryDataset } from "@/modules/opportunities/queries";
import type { OrganisationsDirectoryDataset } from "@/modules/organisations/queries";
import type { PeopleDirectoryResult } from "@/modules/people/queries";
import type { ProjectsDirectoryDataset } from "@/modules/projects/queries";
import {
  WipCraftReelStage,
  WipHeroClaimInput,
  WipHeroTimelineStage,
  WipPublicFullScreenHero,
  WipSlatesDeckSection,
} from "@/components/domain/public-home/PublicHomeInteractiveSections";
import { SkipLink } from "@/components/shell/SkipLink";
import { WorkspaceFooter } from "@/components/shell/WorkspaceFooter";
import { Badge, WipWordmark } from "@/components/ui";

export interface PublicHomeViewProps {
  readonly isSupabaseConfigured: boolean;
  readonly peopleRes: PeopleDirectoryResult;
  readonly projectsRes: ProjectsDirectoryDataset;
  readonly orgsRes: OrganisationsDirectoryDataset;
  readonly oppsRes: OpportunitiesDirectoryDataset;
}

const LOST_PROOF_SCRAPS = [
  { text: 'youtube.com/desc — "edited by ???"', tilt: "-rotate-2" },
  { text: "drive.google.com/final_FINAL_v9.mp4", tilt: "rotate-1" },
  { text: 'whatsapp: "can you send a PDF reel?"', tilt: "-rotate-1" },
  { text: "IMDb: commercial & digital work unlisted", tilt: "rotate-2" },
  { text: "ratecard_2022_old.pdf (48 MB)", tilt: "-rotate-1" },
] as const;

const MARKET_RATE_BENCHMARKS = [
  {
    scope: "Brand Film · Offline Edit",
    range: "₹85,000 – ₹1,80,000",
    cadence: "Per spot / project",
  },
  {
    scope: "Documentary Short · DI & Color",
    range: "₹55,000 – ₹1,20,000",
    cadence: "Per project",
  },
  {
    scope: "Creator Flagship Series · Cut & Mix",
    range: "₹45,000 – ₹95,000",
    cadence: "Per episode",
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

  const leadEntry = sortedPeople[0] ?? null;
  const featuredPeople = sortedPeople.slice(0, 4);

  const primaryShowcaseProjects = projectsRes.projects.filter(
    (p) => p.runtimeOrFormat !== "IMDb Credit Import",
  );
  const showcaseProjects =
    primaryShowcaseProjects.length > 0 ? primaryShowcaseProjects : projectsRes.projects;
  const featuredProjects = showcaseProjects.slice(0, 3);
  const featuredOrgs = orgsRes.organisations.slice(0, 3);
  const featuredOpportunities = oppsRes.opportunities.slice(0, 3);

  const buildProfileHref = isSupabaseConfigured ? "/signup" : "/profile";

  const peopleGridClass =
    featuredPeople.length === 2
      ? "grid grid-cols-1 gap-6 md:grid-cols-2"
      : featuredPeople.length === 3
        ? "grid grid-cols-1 gap-6 md:grid-cols-3"
        : "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className="min-block-size-[100dvh] bg-canvas text-ink">
      <SkipLink />

      {/* 0. FULL-SCREEN 100dvh HERO STAGE (No Side Menu, Dual Moving Tracks, Claim/Login UX) */}
      <WipPublicFullScreenHero
        projects={showcaseProjects}
        leadPerson={leadEntry?.person ?? null}
        signupHref={buildProfileHref}
      />

      <main className="w-full">
        {/* 1. EDIT SUITE NLE TIMELINE SHOWCASE — Full Screen Viewport */}
        <section
          id="wip-timeline-showcase"
          aria-labelledby="edit-suite-heading"
          className="relative flex min-h-[100dvh] w-full items-center overflow-hidden border-y border-[#D8CEBB] bg-gradient-to-b from-[#FBF4E4] via-[#F6EBCE] to-[#EFE0BE] wip-drafting-grid"
        >
          {/* Corner Registration Crop Marks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-6 left-6 size-5 border-t-2 border-l-2 border-ink/25"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-6 right-6 size-5 border-t-2 border-r-2 border-ink/25"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-6 size-5 border-b-2 border-l-2 border-ink/25"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 right-6 size-5 border-b-2 border-r-2 border-ink/25"
          />

          <div className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 px-6 py-16 sm:px-10 lg:grid-cols-12 lg:gap-14 lg:px-14">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-ink/15 bg-[#FAF7EF]/90 px-3.5 py-1.5 text-xs font-medium text-ink shadow-sm">
                <span className="size-2 rounded-full bg-[#C8462B]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
                  Work In Progress · Timeline
                </span>
              </div>

              <div className="space-y-4">
                <h2
                  id="edit-suite-heading"
                  className="font-sans text-3xl font-bold tracking-[-0.035em] text-ink sm:text-5xl leading-[1.04]"
                >
                  everyone sees
                  <br />
                  the campaign.
                  <span className="block font-display italic font-normal text-[#C8462B] mt-1">
                    nobody sees who cut it.
                  </span>
                </h2>
              <p className="text-base leading-relaxed text-ink/80 max-w-lg sm:text-lg">
                Clients get the campaign. Creators get the views.{" "}
                <span className="font-semibold text-ink">
                  WIP puts your credit directly on the work
                </span>
                —across films, brand spots, and digital series.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <WipHeroClaimInput targetHref={buildProfileHref} />
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1 font-semibold text-ink hover:text-[#C8462B]"
                >
                  <span>Browse credited work</span>
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
                <span aria-hidden="true" className="text-ink/30">
                  ·
                </span>
                <Link
                  href="/login"
                  className="font-medium text-ink/75 hover:text-ink"
                >
                  Already on WIP? Sign in
                </Link>
              </div>
            </div>

            <p className="font-mono text-xs font-medium text-ink/80 pt-1">
              Film Credits on IMDb.{" "}
              <span className="font-semibold text-[#C8462B]">
                Video Credits on WIP.
              </span>
            </p>
          </div>

          {/* Interactive Post-Production Monitor & NLE Timeline Stage */}
          <div className="lg:col-span-6">
            <WipHeroTimelineStage
              projects={showcaseProjects}
              creditsByProjectId={projectsRes.creditsByProjectId}
            />
          </div>
        </div>
      </section>

      {/* 2. FULL-BLEED LETTERBOXED CRAFT REEL */}
      <WipCraftReelStage projects={showcaseProjects} />

      {/* 3. CYANOTYPE BLUEPRINT BAND — Full Screen Viewport */}
      <section
        aria-labelledby="blueprint-heading"
        className="relative flex min-h-[100dvh] w-full items-center overflow-hidden bg-[#162752] wip-blueprint-grid text-white"
      >
        <div className="mx-auto w-full max-w-[1440px] px-6 py-16 sm:px-10 lg:px-14">
          <div className="flex flex-col gap-3 border-b border-white/15 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9BB7FF]">
              BLUEPRINT // WHY WIP EXISTS
            </p>
            <h2
              id="blueprint-heading"
              className="mt-1.5 font-sans text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl leading-[1.06]"
            >
              stop chasing screenshots.
              <span className="block font-display italic font-normal text-[#F5D275]">
                keep every credit pinned.
              </span>
            </h2>
          </div>
          <p className="text-sm text-white/75 max-w-md leading-relaxed">
            Your best edits live inside someone else’s upload. WIP links studios,
            projects, and contributors in one permanent studio pass.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Taped "Lost Proof" Scraps */}
          <div className="lg:col-span-6 space-y-3.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/60">
              Without a WIP record
            </p>
            <div className="space-y-3 py-2">
              {LOST_PROOF_SCRAPS.map((item) => (
                <div
                  key={item.text}
                  className={cn(
                    "relative inline-flex w-full max-w-md items-center gap-2.5 rounded-[10px] border border-white/20 bg-[#FAF7EF] px-4 py-3 text-sm font-medium text-ink shadow-[0_8px_20px_rgba(0,0,0,0.25)]",
                    item.tilt,
                  )}
                >
                  <X
                    aria-hidden="true"
                    className="size-4 shrink-0 text-[#C8462B]"
                  />
                  <span className="truncate line-through decoration-ink/45">
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Physical Master Production Slate Pass */}
          <div className="lg:col-span-6 flex justify-center">
            {leadEntry ? (
              <Link
                href={`/people/${leadEntry.person.handle}`}
                className="group relative block w-full max-w-[330px] rotate-1 overflow-hidden rounded-[18px] border-2 border-[#FAF7EF] bg-[#18120E] text-white shadow-[0_24px_56px_rgba(0,0,0,0.42)] transition-transform duration-300 hover:rotate-0"
              >
                {/* Classic Diagonal Production Slate Top Bar */}
                <div className="h-5 w-full wip-clapper-stripes border-b-2 border-[#FAF7EF]" />

                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] text-white/70">
                    <span className="inline-flex items-center gap-1.5">
                      <WipWordmark size="xs" className="[&_svg]:text-white" />
                      <span>· MASTER PASS</span>
                    </span>
                    <span className="rounded bg-[#3B592D] px-2 py-0.5 text-[#DFF0D3] font-semibold">
                      OPEN TO WORK
                    </span>
                  </div>

                  <div className="relative overflow-hidden rounded-[12px] border border-white/15">
                    <Image
                      src={leadEntry.person.avatarUrl}
                      alt={leadEntry.person.displayName}
                      width={520}
                      height={420}
                      unoptimized
                      className="aspect-[5/4] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    {/* Corner Credit Stamp */}
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-[#FAF7EF]/40 bg-[#18120E]/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#F0B938]">
                      <ShieldCheck aria-hidden="true" className="size-3" />
                      <span>{leadEntry.credits.length} CREDITS LOGGED</span>
                    </span>
                  </div>

                  <div className="space-y-1.5 border-t border-white/15 pt-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-display text-2xl font-medium text-white">
                        {leadEntry.person.displayName}
                      </p>
                      <span className="font-mono text-[11px] text-white/60">
                        @{leadEntry.person.handle}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#E8B29F]">
                      {leadEntry.person.primaryDiscipline}
                      {leadEntry.person.secondaryDisciplines[0]
                        ? ` · ${leadEntry.person.secondaryDisciplines[0]}`
                        : ""}
                    </p>
                  </div>
                </div>
              </Link>
            ) : null}
          </div>
          </div>
        </div>
      </section>

      {/* 4. VIVID TERRACOTTA POSTER — Interactive Fanned WIP Slates */}
      <WipSlatesDeckSection
        leadPerson={leadEntry?.person ?? null}
        projects={showcaseProjects}
      />

      {/* 5. MANILA CALL-SHEET BAND — Full Screen Viewport */}
      <section
        aria-labelledby="rates-briefs-heading"
        className="relative flex min-h-[100dvh] w-full items-center overflow-hidden border-y border-[#DDD0B6] bg-[#F3E9D2]"
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 px-6 py-16 sm:px-10 lg:grid-cols-12 lg:gap-12 lg:px-14">
          {/* Left: Market Rate Benchmarks */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-ink/20 bg-[#FAF7EF] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#2E4822]">
                <IndianRupee aria-hidden="true" className="size-3" />
                <span>Call Sheet // Rate Benchmarks</span>
              </span>
              <h2
                id="rates-briefs-heading"
                className="font-sans text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl leading-[1.08]"
              >
                not sure what to quote?
                <span className="block font-display italic font-normal text-[#2E4822] mt-0.5">
                  benchmark real shoots.
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-ink/75">
                Inspect real formats, crew roles, and market rates across WIP
                Projects before scoping your next brief—while your private
                numbers stay protected.
              </p>
            </div>

            <div className="space-y-2.5">
              {MARKET_RATE_BENCHMARKS.map((row) => (
                <div
                  key={row.scope}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-[#D4C5A6] bg-[#FAF7EF] px-4 py-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      {row.scope}
                    </p>
                    <p className="font-mono text-[10px] text-ink-secondary">
                      {row.cadence}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-[#2E4822]">
                    {row.range}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-canvas transition-colors hover:bg-[#2E4822]"
              >
                <span>Explore WIP Projects</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
              <Link
                href="/opportunities"
                className="inline-flex items-center gap-2 rounded-[10px] border border-ink/25 bg-[#FAF7EF] px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
              >
                <span>All open briefs</span>
              </Link>
            </div>
          </div>

          {/* Right: Pinned Deal Memos (Live Opportunities) */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-ink/65">
              <span>Live Production Deal Memos</span>
              <span>Paid &amp; Collab separated</span>
            </div>

            {featuredOpportunities.map((opp, idx) => (
              <article
                key={opp.id}
                className={cn(
                  "relative rounded-[16px] border border-[#D6C8AB] bg-[#FAF7EF] p-5 shadow-[0_6px_18px_rgba(38,27,19,0.06)] transition-transform hover:-translate-y-0.5",
                  idx === 1 && "sm:translate-x-2",
                )}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                  <div className="min-w-0 space-y-1.5 md:col-span-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
                          opp.compensationKind === "paid"
                            ? "bg-[#E2EDD8] text-[#2E4822]"
                            : "bg-[#FCE6DD] text-[#B64A35]",
                        )}
                      >
                        {opp.compensationKind === "paid"
                          ? "Paid Commission"
                          : "Open Collab"}
                      </span>
                      <span className="font-mono text-[11px] text-ink-secondary">
                        {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat]} · Due{" "}
                        {opp.deadlineLabel}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-medium text-ink">
                      {opp.title}
                    </h3>
                    <p className="text-xs text-ink-secondary">
                      {opp.issuerName} · {opp.locationLabel}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-row items-center justify-between gap-3 md:col-span-4 md:flex-col md:items-end md:text-right">
                    <span className="font-mono text-xs font-bold text-ink">
                      {opp.compensationSummary}
                    </span>
                    <Link
                      href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
                      className="inline-flex items-center gap-1 rounded-[8px] border border-ink/20 bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas"
                    >
                      <span>Open brief</span>
                      <ArrowRight aria-hidden="true" className="size-3" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. ADAPTIVE LIVE WORK ARCHIVE — Full Screen Viewport */}
      <section
        aria-labelledby="network-showcase-heading"
        className="flex min-h-[100dvh] w-full items-center bg-canvas"
      >
        <div className="mx-auto w-full max-w-[1440px] space-y-8 px-6 py-16 sm:px-10 lg:px-14">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3.5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              THE INDEX // ON WIP NOW
            </p>
            <h2 id="network-showcase-heading" className="mt-1 type-h2 text-ink">
              People, Productions &amp; Studios
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-medium text-accent">
            <Link
              href="/people"
              className="inline-flex items-center gap-1 hover:underline"
            >
              <span>People</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 hover:underline"
            >
              <span>Projects</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link
              href="/organisations"
              className="inline-flex items-center gap-1 hover:underline"
            >
              <span>Studios</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Adaptive Practitioner Spotlight (1 person -> full-width dossier; 2+ -> clean grid) */}
        {featuredPeople.length === 1 && leadEntry ? (
          <article className="overflow-hidden rounded-[20px] border border-rule bg-surface shadow-[0_6px_22px_rgba(38,27,19,0.04)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <Link
                href={`/people/${leadEntry.person.handle}`}
                className="block lg:col-span-4 border-b lg:border-b-0 lg:border-r border-rule bg-surface-muted"
              >
                <Image
                  src={leadEntry.person.avatarUrl}
                  alt={leadEntry.person.displayName}
                  width={640}
                  height={640}
                  unoptimized
                  className="aspect-[4/3] lg:aspect-auto lg:h-full w-full object-cover object-top"
                />
              </Link>
              <div className="lg:col-span-8 flex flex-col justify-between p-6 sm:p-8 space-y-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          leadEntry.person.availability === "open_to_work"
                            ? "accent"
                            : "outline"
                        }
                      >
                        {AVAILABILITY_LABELS[leadEntry.person.availability]}
                      </Badge>
                      <span className="font-mono text-xs text-ink-secondary">
                        @{leadEntry.person.handle}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-ink">
                      {leadEntry.credits.length} verified credits
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-3xl font-medium text-ink">
                      <Link
                        href={`/people/${leadEntry.person.handle}`}
                        className="hover:text-accent"
                      >
                        {leadEntry.person.displayName}
                      </Link>
                    </h3>
                    <p className="text-sm font-medium text-accent mt-0.5">
                      {leadEntry.person.primaryDiscipline}
                      {leadEntry.person.secondaryDisciplines.length > 0
                        ? ` · ${leadEntry.person.secondaryDisciplines.join(" · ")}`
                        : ""}
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-ink-secondary max-w-2xl">
                    {leadEntry.person.statement}
                  </p>
                </div>

                <div className="space-y-3 border-t border-rule pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                      <MapPin aria-hidden="true" className="size-3.5" />
                      <span>{leadEntry.person.locationLabel}</span>
                    </span>
                    <Link
                      href={`/people/${leadEntry.person.handle}`}
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-ink px-4 py-2 text-xs font-semibold text-canvas transition-colors hover:bg-accent"
                    >
                      <span>View public WIP profile</span>
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>

                  {leadEntry.credits.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
                      {leadEntry.credits.slice(0, 3).map((credit) => (
                        <Link
                          key={credit.id}
                          href={`/projects/${credit.projectSlug}`}
                          className="rounded-[10px] border border-rule bg-canvas/75 px-3 py-2 text-xs transition-colors hover:border-accent"
                        >
                          <p className="truncate font-semibold text-ink">
                            {credit.projectTitle}
                          </p>
                          <p className="truncate text-ink-secondary">
                            {credit.roleTitle}
                          </p>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </article>
        ) : (
          <div className={peopleGridClass}>
            {featuredPeople.map(({ person, credits }) => (
              <article
                key={person.id}
                className="flex flex-col justify-between overflow-hidden rounded-[14px] border border-rule bg-surface shadow-sm"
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
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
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
                        {credits.length} credits
                      </span>
                    </div>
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
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Featured Credited Productions */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {featuredProjects.map((project) => {
            const credits = projectsRes.creditsByProjectId[project.id] ?? [];
            return (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-rule bg-surface shadow-[0_2px_10px_rgba(38,27,19,0.03)] transition-all hover:-translate-y-0.5 hover:border-rule-strong"
              >
                <Image
                  src={project.artworkUrl}
                  alt={`${project.title} artwork`}
                  width={1200}
                  height={675}
                  unoptimized
                  className="aspect-[16/9] w-full border-b border-rule object-cover"
                />
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-ink-secondary">
                    <span className="font-medium text-accent">
                      {PROJECT_MEDIUM_LABELS[project.medium]}
                    </span>
                    <span className="font-mono">
                      {project.releaseYear} · {credits.length} crew
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-medium text-ink group-hover:text-accent">
                    {project.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-secondary line-clamp-2">
                    {project.logline}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Commissioning Brands & Studios */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredOrgs.map((org) => {
            const count = orgsRes.projectCountByOrgId[org.id] ?? 0;
            return (
              <Link
                key={org.id}
                href={`/organisations/${org.slug}`}
                className="group flex flex-col justify-between rounded-[14px] border border-rule bg-surface p-5 transition-all hover:border-rule-strong"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-canvas font-display text-lg font-medium text-ink">
                      {org.name.slice(0, 2).toUpperCase()}
                    </div>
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
        </div>
      </section>

      {/* 7. OBSIDIAN PRODUCTION END-SLATE CLOSING POSTER — Full Width */}
      <section
        aria-label="Join WIP"
        className="flex min-h-[82dvh] w-full flex-col justify-between overflow-hidden bg-[#14100E] text-[#FAF7EF]"
      >
        {/* Top Clapper-Stripe Accent */}
        <div className="h-6 w-full wip-clapper-stripes-accent border-b border-white/15" />

        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center space-y-6 px-6 py-16 text-center sm:px-12 lg:py-20">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-white/60">
            <span>SCENE: FINAL</span>
            <span>·</span>
            <span>TC 24:00:00:00</span>
            <span>·</span>
            <span className="text-[#F0B938]">CREDITS ON THE RECORD</span>
          </div>

          <h2 className="font-sans text-4xl font-bold tracking-[-0.03em] text-white sm:text-6xl max-w-3xl leading-[1.04]">
            your cut is finished.
            <span className="block font-display italic font-normal text-[#F0B938] mt-1">
              your credit shouldn’t be.
            </span>
          </h2>

          <p className="max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
            Join editors, directors, colorists, and studios building a permanent
            record where every project links to the crew who shipped it.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={buildProfileHref}
              className="inline-flex items-center gap-2 rounded-[12px] bg-[#C8462B] px-8 py-4 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#A83820]"
            >
              <span>Claim your WIP</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center rounded-[12px] border border-white/25 bg-white/5 px-6 py-4 text-sm font-semibold text-white transition-colors hover:border-white/50"
            >
              Sign in
            </Link>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1440px] px-6 pb-8 sm:px-10 lg:px-14 text-ink">
          <WorkspaceFooter />
        </div>
      </section>
      </main>
    </div>
  );
}
