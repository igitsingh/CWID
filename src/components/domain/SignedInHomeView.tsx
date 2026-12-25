"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Briefcase,
  CheckCircle2,
  Layers,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { initialsFromName } from "@/components/auth/AuthSessionProvider";
import { AddProjectCreditModal } from "@/components/domain/AddProjectCreditModal";
import {
  readRecentVisitsForUser,
  type RecentVisitEntry,
} from "@/components/domain/RecentVisitTracker";
import { SignedInHeroSection } from "@/components/domain/SignedInHeroSection";
import { SlateBuilderModal } from "@/components/domain/SlateBuilderModal";
import { WipProjectsBanner } from "@/components/domain/WipProjectsBanner";
import { Badge, buttonClasses, CopyLinkButton } from "@/components/ui";
import { WipWordmark } from "@/components/ui/WipWordmark";
import {
  AVAILABILITY_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  PROJECT_MEDIUM_LABELS,
} from "@/lib/labels";
import type { SignedInHomeDataset } from "@/modules/home/types";

const EMPTY_RECENT: readonly RecentVisitEntry[] = [];

function subscribeRecentStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

/**
 * Architectural stacked pitch-slate UI preview card for the WIP Slates banner.
 */
function WipSlatesSpecimenPreview({
  handle,
  activeSlates,
}: {
  readonly handle: string | null;
  readonly activeSlates: readonly { id: string; title: string; slug: string }[];
}) {
  const rows =
    activeSlates.length > 0
      ? activeSlates.slice(0, 2).map((s) => ({
          label: s.title,
          path: handle ? `/${handle}/${s.slug}` : `/slates/${s.slug}`,
        }))
      : [
          { label: "Brand Films Slate", path: "/slates/brand-films" },
          { label: "Narrative Features Slate", path: "/slates/features" },
        ];

  return (
    <div
      aria-hidden="true"
      className="w-64 shrink-0 space-y-2 rounded-[14px] border border-[#DFA092] bg-[#FAF7EF]/92 p-3 shadow-[0_8px_20px_rgba(38,27,19,0.08)]"
    >
      <div className="flex items-center justify-between border-b border-rule pb-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7A2819]">
          Pitch Links
        </span>
        <span className="rounded-full bg-[#F7DDD6] px-2 py-0.5 text-[10px] font-semibold text-[#7A2819]">
          Ready to share
        </span>
      </div>
      {rows.map((item, idx) => (
        <div
          key={item.path}
          className="flex items-center justify-between gap-2 rounded-[9px] border border-rule bg-surface px-2.5 py-2"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {item.label}
            </p>
            <p className="truncate font-mono text-[10px] text-ink-secondary">
              {item.path}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[10px] font-medium text-[#B64A35]">
            0{idx + 1}
          </span>
        </div>
      ))}
    </div>
  );
}

export function SignedInHomeView({
  data,
}: {
  readonly data: SignedInHomeDataset;
}) {
  const router = useRouter();
  const displayName = data.profile?.displayName ?? data.fallbackDisplayName;
  const handle = data.profile?.handle ?? null;
  const discipline = data.profile?.primaryDiscipline ?? "Creative Practitioner";
  const availabilityLabel = data.profile
    ? (AVAILABILITY_LABELS[data.profile.availability] ?? "Selective availability")
    : "Setup pending";

  const recentVisits = useSyncExternalStore(
    subscribeRecentStorage,
    () => readRecentVisitsForUser(data.userId),
    () => EMPTY_RECENT,
  );

  const leadProject = data.ownProjects[0] ?? null;
  const secondaryProjects = data.ownProjects.slice(1, 3);
  const activeSlates = data.slates.slice(0, 2);
  const attentionCount = data.attentionItems.length;

  return (
    <div className="space-y-7 py-1">
      {/* 0. CINEMATIC STUDIO HERO WALL */}
      <SignedInHeroSection data={data} />

      {/* 1. WIP SLATES CREATIVE BANNER */}
      <section
        aria-label="WIP Slates pitch showcase"
        className="overflow-hidden rounded-[20px] border border-[#DFA092] bg-[linear-gradient(105deg,#FDF6F3_0%,#F5D3C9_55%,#C7513B_100%)] px-6 py-5 sm:px-8 sm:py-6 shadow-[0_6px_22px_rgba(182,74,53,0.08)]"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#DFA092] bg-[#F7DDD6] px-2.5 py-1 text-[11px] font-semibold text-[#7A2819]">
              <WipWordmark
                size="xs"
                className="inline-flex [&_svg]:h-2.5 [&_svg]:text-current"
              />
              <span>slates</span>
            </span>

            <h2 className="text-2xl sm:text-[1.7rem] font-semibold leading-[1.16] tracking-tight text-[#24130F]">
              Sending the same portfolio to every client?
              <br />
              Pitch smarter with{" "}
              <span className="inline-flex items-baseline gap-1.5">
                <WipWordmark
                  size="sm"
                  className="inline-flex translate-y-[1px] [&_svg]:h-[1.05rem] [&_svg]:text-current"
                />
                <span className="font-display italic font-normal">Slates.</span>
              </span>
            </h2>

            <p className="text-xs sm:text-sm text-[#5C3128]">
              Group selected credits into focused links—one for brand films, one for features, one for agencies.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {handle ? (
                <SlateBuilderModal
                  handle={handle}
                  creditOptions={data.slateCreditOptions}
                  triggerLabel="Make a WIP Slate"
                  triggerClassName="inline-flex items-center gap-2 rounded-[10px] bg-[#26160C] px-4 py-2.5 text-xs font-semibold text-[#FAF7EF] transition-colors hover:bg-[#3A2315]"
                  onSaved={() => router.refresh()}
                />
              ) : (
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-[10px] bg-[#26160C] px-4 py-2.5 text-xs font-semibold text-[#FAF7EF] transition-colors hover:bg-[#3A2315]"
                >
                  Finish profile to create a Slate
                </Link>
              )}

              {handle && activeSlates[0] ? (
                <Link
                  href={`/people/${handle}/slates/${activeSlates[0].slug}`}
                  className="text-xs font-semibold text-[#4A1C13] underline decoration-[#4A1C13]/40 underline-offset-4 hover:text-[#24130F]"
                >
                  open &ldquo;{activeSlates[0].title}&rdquo; ↗
                </Link>
              ) : null}
            </div>
          </div>

          <div className="hidden sm:flex items-center justify-end pr-2 md:pr-4">
            <WipSlatesSpecimenPreview handle={handle} activeSlates={activeSlates} />
          </div>
        </div>
      </section>

      {/* 2. WIP PROJECTS RATE-BENCHMARKING BANNER */}
      <WipProjectsBanner showDirectoryCta />

      {/* 3. ALIGNED STUDIO DESK BENTO */}
      <section aria-labelledby="studio-desk-heading" className="space-y-3">
        {/* Shared Full-Width Header Bar so all 3 columns below share exact top & bottom edges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display italic text-lg text-ink">
            your studio desk
          </p>
          <div className="flex items-center gap-2">
            {handle ? <AddProjectCreditModal onSaved={() => router.refresh()} /> : null}
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
            >
              <span>Explore</span>
              <ArrowUpRight aria-hidden="true" className="size-3 text-ink-secondary" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
          {/* Col 1: Espresso Identity Card */}
          <aside className="lg:col-span-4 flex flex-col justify-between rounded-[20px] bg-[#261912] p-5 text-[#FAF7EF] shadow-[0_12px_30px_rgba(38,27,19,0.13)] gap-4">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400" />
                  <span>{availabilityLabel.toLowerCase()}</span>
                </span>
                {handle ? (
                  <Link
                    href={`/people/${handle}`}
                    className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-white/90 transition-colors hover:bg-white/20"
                  >
                    @{handle}
                  </Link>
                ) : null}
              </div>

              <div className="flex items-center gap-3.5">
                {data.profile?.avatarUrl ? (
                  <Image
                    src={data.profile.avatarUrl}
                    alt={displayName}
                    width={58}
                    height={58}
                    priority
                    unoptimized
                    className="size-14.5 shrink-0 rounded-[14px] border border-white/15 object-cover object-top"
                  />
                ) : (
                  <div className="flex size-14.5 shrink-0 items-center justify-center rounded-[14px] border border-white/15 bg-white/10 font-display text-xl font-medium text-[#FAF7EF]">
                    {initialsFromName(displayName)}
                  </div>
                )}

                <div className="min-w-0">
                  <h2
                    id="studio-desk-heading"
                    className="truncate text-[1.45rem] leading-[1.12] font-semibold tracking-tight text-[#FAF7EF]"
                  >
                    {displayName.toLowerCase()}
                  </h2>
                  <p className="mt-0.5 truncate font-display italic text-[15px] text-[#F0D3C6]">
                    {discipline.toLowerCase()}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/65">
                    {data.activeCreditsCount} credit{data.activeCreditsCount === 1 ? "" : "s"}
                    {data.slates.length > 0
                      ? ` · ${data.slates.length} slate${data.slates.length === 1 ? "" : "s"}`
                      : ""}
                  </p>
                </div>
              </div>

              {data.profile?.headline ? (
                <p className="line-clamp-2 text-xs leading-relaxed text-white/80">
                  {data.profile.headline}
                </p>
              ) : null}
            </div>

            <div className="space-y-3">
              {handle ? (
                <div className="grid grid-cols-2 gap-2">
                  <CopyLinkButton
                    path={`/people/${handle}`}
                    label="Copy WIP link"
                    copiedLabel="Link copied"
                    variant="primary"
                    size="sm"
                    className="w-full justify-center rounded-full border-0 bg-accent text-white hover:bg-accent-hover"
                  />
                  <Link
                    href="/profile"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 py-2 text-xs font-medium text-[#FAF7EF] transition-colors hover:bg-white/[0.12]"
                  >
                    <User aria-hidden="true" className="size-3.5" />
                    <span>My profile</span>
                  </Link>
                </div>
              ) : (
                <Link
                  href="/onboarding"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                >
                  <span>Complete your WIP profile</span>
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px]">
                {attentionCount > 0 ? (
                  <Link
                    href="/notifications"
                    className="inline-flex items-center gap-1.5 font-medium text-[#F5B09E] hover:text-white"
                  >
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                    <span>
                      {attentionCount} item{attentionCount === 1 ? "" : "s"} need attention
                    </span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-white/65">
                    <CheckCircle2 aria-hidden="true" className="size-3.5 text-emerald-400" />
                    <span>All caught up</span>
                  </span>
                )}

                <div className="flex items-center gap-3 text-white/70">
                  <Link href="/messages" className="hover:text-white">
                    Messages
                  </Link>
                  <Link href="/notifications" className="hover:text-white">
                    Alerts
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Col 2: Spotlight Work Card (stretched cleanly to match Col 1 & Col 3) */}
          <div className="lg:col-span-5 flex min-w-0">
            {leadProject ? (
              <Link
                href={`/projects/${leadProject.slug}`}
                className="group flex w-full flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_8px_22px_rgba(38,27,19,0.08)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative flex-1 min-h-[190px] w-full overflow-hidden bg-black">
                  <Image
                    src={leadProject.artworkUrl}
                    alt={leadProject.title}
                    width={1280}
                    height={720}
                    priority
                    unoptimized
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#1E140E]/90 via-transparent to-transparent"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-black/65 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/90 backdrop-blur-md">
                    {leadProject.roleTitle ?? "Featured Credit"}
                  </span>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                      {PROJECT_MEDIUM_LABELS[leadProject.medium]} · {leadProject.releaseYear}
                    </p>
                    <h2 className="truncate font-display text-xl font-medium text-white group-hover:text-[#F0D3C6]">
                      {leadProject.title}
                    </h2>
                  </div>
                  <span className="inline-flex size-7.5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors group-hover:bg-accent group-hover:border-accent">
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </span>
                </div>
              </Link>
            ) : (
              <div className="flex w-full flex-col justify-between rounded-[20px] border border-dashed border-rule-strong bg-surface p-6">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    <Sparkles aria-hidden="true" className="size-3" />
                    <span>Start your record</span>
                  </span>
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Put your first project on WIP.
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Add a campaign, film, or shoot you contributed to—or browse existing projects to claim your credit.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {handle ? <AddProjectCreditModal onSaved={() => router.refresh()} /> : null}
                  <Link href="/projects" className={buttonClasses({ variant: "secondary", size: "sm" })}>
                    Browse projects
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Col 3: Slates + More Work (aligned flush top & bottom with Col 1 & Col 2) */}
          <div className="lg:col-span-3 flex flex-col gap-3 min-w-0">
            <div className="flex-1 flex flex-col justify-between rounded-[18px] border border-rule bg-surface p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                  <Layers aria-hidden="true" className="size-3.5 text-accent" />
                  <span>Your Slates</span>
                </span>
                <Link href="/profile" className="text-[11px] font-medium text-ink-secondary hover:text-accent">
                  Manage →
                </Link>
              </div>

              {activeSlates.length > 0 && handle ? (
                <div className="space-y-2">
                  {activeSlates.map((slate) => (
                    <div
                      key={slate.id}
                      className="flex items-center justify-between gap-2 rounded-[11px] border border-rule bg-canvas px-3 py-2 transition-colors hover:border-rule-strong"
                    >
                      <Link
                        href={`/people/${handle}/slates/${slate.slug}`}
                        className="min-w-0 flex-1"
                      >
                        <p className="truncate text-xs font-semibold text-ink hover:text-accent">
                          {slate.title}
                        </p>
                        <p className="truncate text-[10px] text-ink-secondary">
                          {slate.shareMode === "public" ? "Public pitch slate" : "Shared via link"}
                        </p>
                      </Link>
                      <CopyLinkButton
                        path={`/people/${handle}/slates/${slate.slug}`}
                        label="Copy"
                        copiedLabel="Copied"
                        variant="secondary"
                        size="sm"
                        className="rounded-full px-2.5 py-1 text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-[10px] border border-rule bg-canvas px-3 py-2.5 text-xs text-ink-secondary">
                  Bundle selected projects into a pitchable Slate above.
                </p>
              )}
            </div>

            <div className="rounded-[18px] border border-rule bg-surface-muted/75 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                  {secondaryProjects.length > 0 ? "More work" : "Recent"}
                </span>
                <Link href="/profile" className="text-[11px] font-medium text-ink-secondary hover:text-accent">
                  All credits →
                </Link>
              </div>

              {secondaryProjects.length > 0 ? (
                <div className="space-y-1.5">
                  {secondaryProjects.map((proj) => (
                    <Link
                      key={proj.id}
                      href={`/projects/${proj.slug}`}
                      className="flex items-center justify-between gap-2 rounded-[10px] bg-surface px-3 py-2 text-xs transition-colors hover:bg-canvas"
                    >
                      <span className="truncate font-medium text-ink">{proj.title}</span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-secondary">
                        {proj.releaseYear} ↗
                      </span>
                    </Link>
                  ))}
                </div>
              ) : recentVisits.length > 0 ? (
                <div className="space-y-1.5">
                  {recentVisits.slice(0, 2).map((entry) => (
                    <Link
                      key={entry.href}
                      href={entry.href}
                      className="flex items-center justify-between gap-2 rounded-[10px] bg-surface px-3 py-2 text-xs transition-colors hover:bg-canvas"
                    >
                      <span className="truncate font-medium text-ink">{entry.title}</span>
                      <span className="shrink-0 text-[10px] text-ink-secondary">
                        {entry.kind} ↗
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">
                  Visited projects and profiles appear here.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROGRESSIVE ATTENTION QUEUE — Only rendered when items need action */}
      {attentionCount > 0 ? (
        <section
          aria-label="Items needing your attention"
          className="rounded-[18px] border border-accent/25 bg-accent-tint/35 p-4.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell aria-hidden="true" className="size-4 text-accent" />
              <h2 className="text-sm font-semibold text-ink">
                Needs your attention ({attentionCount})
              </h2>
            </div>
            <Link href="/notifications" className="text-xs font-medium text-accent hover:underline">
              Open notifications →
            </Link>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2">
            {data.attentionItems.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-[12px] border border-rule bg-surface px-4 py-2.5 text-xs transition-colors hover:border-rule-strong"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 truncate text-ink-secondary">{item.detail}</p>
                </div>
                <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. OPEN BRIEFS & COLLABORATIONS */}
      <section aria-label="Open opportunities and collaborations" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-2.5">
          <div className="flex items-center gap-2">
            <Briefcase aria-hidden="true" className="size-4 text-accent" />
            <h2 className="type-h3 text-ink">Open briefs &amp; collaborations</h2>
          </div>
          <Link href="/opportunities" className="text-xs font-medium text-accent hover:underline">
            Explore all opportunities →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {data.openOpportunities.map((opp) => (
            <Link
              key={opp.id}
              href={`/opportunities?selected=${encodeURIComponent(opp.slug)}`}
              className="group flex flex-col justify-between rounded-[16px] border border-rule bg-surface p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-rule-strong hover:shadow-[0_8px_22px_rgba(38,27,19,0.05)]"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={opp.compensationKind === "paid" ? "accent" : "editorial"}>
                    {opp.compensationKind === "paid" ? "Paid" : "Collaboration"}
                  </Badge>
                  <span className="text-[11px] text-ink-secondary">
                    {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat] ?? "Brief"}
                  </span>
                </div>
                <h3 className="font-display text-lg font-medium leading-snug text-ink group-hover:text-accent">
                  {opp.title}
                </h3>
                <p className="text-xs text-ink-secondary">
                  {opp.issuerName} · {opp.locationLabel}
                </p>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-rule pt-2.5 text-[11px] text-ink-secondary">
                <span className="font-mono">Due {opp.deadlineLabel}</span>
                <span className="font-medium text-accent">View brief →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. DISCOVER WORK & PEOPLE */}
      <section aria-label="Discover projects and people" className="space-y-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-2.5">
            <h2 className="type-h3 text-ink">Projects &amp; campaigns on WIP</h2>
            <Link href="/projects" className="text-xs font-medium text-accent hover:underline">
              Browse all projects →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {data.discoverProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-rule bg-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-rule-strong hover:shadow-[0_8px_22px_rgba(38,27,19,0.05)]"
              >
                <div>
                  <div className="overflow-hidden border-b border-rule bg-surface-muted">
                    <Image
                      src={project.artworkUrl}
                      alt={project.title}
                      width={960}
                      height={540}
                      unoptimized
                      className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="font-mono text-[11px] text-ink-secondary">
                      {PROJECT_MEDIUM_LABELS[project.medium] ?? "Project"} · {project.releaseYear}
                    </p>
                    <h3 className="font-display text-lg font-medium text-ink group-hover:text-accent">
                      {project.title}
                    </h3>
                    {project.logline ? (
                      <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                        {project.logline}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-2.5">
            <h2 className="type-h3 text-ink">Creators &amp; crew on WIP</h2>
            <Link href="/people" className="text-xs font-medium text-accent hover:underline">
              Browse all people →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.discoverPeople.map(({ person, credits }) => (
              <Link
                key={person.id}
                href={`/people/${person.handle}`}
                className="group flex items-center gap-3.5 rounded-[16px] border border-rule bg-surface p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-rule-strong hover:shadow-[0_6px_18px_rgba(38,27,19,0.05)]"
              >
                <Image
                  src={person.avatarUrl}
                  alt={person.displayName}
                  width={56}
                  height={56}
                  unoptimized
                  className="size-14 shrink-0 rounded-[12px] border border-rule object-cover object-top"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink group-hover:text-accent">
                    {person.displayName}
                  </p>
                  <p className="truncate text-xs font-medium text-accent">
                    {person.primaryDiscipline}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 truncate text-[11px] text-ink-secondary">
                    <MapPin aria-hidden="true" className="size-3 shrink-0" />
                    <span className="truncate">{person.locationLabel}</span>
                    <span>· {credits.length}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
