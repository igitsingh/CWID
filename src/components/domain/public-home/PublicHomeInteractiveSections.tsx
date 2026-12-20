"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import type { PersonProfile } from "@/modules/people";
import type { ProjectRecord } from "@/modules/projects";
import { resolveCreditStatusDisplay } from "@/modules/projects/creditStatus";
import type { LiveCreditRecord } from "@/modules/projects/queries";

/* -------------------------------------------------------------------------- */
/* 1. Interactive Hero Handle Claim Bar                                       */
/* -------------------------------------------------------------------------- */

export function WipHeroClaimInput({
  targetHref,
}: {
  readonly targetHref: string;
}) {
  const router = useRouter();
  const [draftHandle, setDraftHandle] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = draftHandle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "");
    if (cleaned && targetHref === "/signup") {
      router.push(`/signup?handle=${encodeURIComponent(cleaned)}`);
      return;
    }
    router.push(targetHref);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-lg flex-col gap-2 rounded-[14px] border border-[#CDBEAA] bg-[#FAF7EF] p-1.5 shadow-[0_8px_24px_rgba(38,27,19,0.08)] sm:flex-row sm:items-center"
    >
      <label htmlFor="wip-hero-handle" className="visually-hidden">
        Claim your WIP handle
      </label>
      <div className="flex min-w-0 flex-1 items-center gap-1 px-3 py-1.5">
        <span className="shrink-0 font-mono text-xs text-ink-secondary">
          wip/people/
        </span>
        <input
          id="wip-hero-handle"
          type="text"
          value={draftHandle}
          onChange={(e) => setDraftHandle(e.target.value)}
          placeholder="yourname"
          aria-label="Desired WIP handle"
          className="min-w-0 flex-1 bg-transparent font-mono text-sm font-medium text-ink placeholder:text-ink-secondary/45 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#C8462B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A6351D]"
      >
        <span>Start your WIP</span>
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Hero Tactile NLE Editing Timeline & Monitor Stage                       */
/* -------------------------------------------------------------------------- */

const TRACK_META = [
  { track: "V1", label: "PICTURE / EDIT", barClass: "bg-[#C8462B]" },
  { track: "C1", label: "COLOR / GRADE", barClass: "bg-[#26469A]" },
  { track: "A1", label: "SOUND / MIX", barClass: "bg-[#3B592D]" },
] as const;

const TIMECODES = [
  "00:04:18:12",
  "00:11:42:04",
  "00:19:07:21",
  "00:26:51:09",
] as const;

export interface WipHeroTimelineStageProps {
  readonly projects: readonly ProjectRecord[];
  readonly creditsByProjectId: Readonly<
    Record<string, readonly LiveCreditRecord[]>
  >;
}

export function WipHeroTimelineStage({
  projects,
  creditsByProjectId,
}: WipHeroTimelineStageProps) {
  const clips = projects.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeProject = clips[activeIdx] ?? clips[0] ?? null;
  if (!activeProject) return null;

  const credits = creditsByProjectId[activeProject.id] ?? [];
  const playheadPercent =
    clips.length > 1 ? 12 + (activeIdx / (clips.length - 1)) * 76 : 24;

  return (
    <div className="relative space-y-4">
      {/* Pinned Monitor Print Frame */}
      <div className="relative mx-auto max-w-[94%] sm:max-w-full">
        {/* Matte Drafting Tape Corner Strip */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-10 z-20 h-5 w-20 -rotate-3 rounded-[2px] border border-[#D4C39C]/70 bg-[#EFE3C4]/85 shadow-sm"
        />

        <div className="relative overflow-hidden rounded-[16px] border border-[#2D221B] bg-[#16110E] p-2.5 shadow-[0_24px_56px_rgba(38,27,19,0.22)]">
          {/* Top Cinema Monitor Telemetry */}
          <div className="mb-2 flex items-center justify-between px-1.5 font-mono text-[10px] text-[#E6DDD0]/80">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[#C8462B]" />
              <span>
                CUT {String(activeIdx + 1).padStart(2, "0")} {"//"}{" "}
                {PROJECT_MEDIUM_LABELS[activeProject.medium].toUpperCase()}
              </span>
            </span>
            <span>TC {TIMECODES[activeIdx % TIMECODES.length]}</span>
          </div>

          <Link
            href={`/projects/${activeProject.slug}`}
            className="group relative block overflow-hidden rounded-[10px] border border-white/10"
          >
            <Image
              src={activeProject.artworkUrl}
              alt={`${activeProject.title} frame`}
              width={1280}
              height={720}
              priority
              unoptimized
              className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-medium text-white sm:text-2xl">
                  {activeProject.title}
                </p>
                <p className="font-mono text-[11px] text-white/75">
                  {credits.length} credited contributor{credits.length === 1 ? "" : "s"} ·{" "}
                  {activeProject.releaseYear}
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm group-hover:bg-[#C8462B] transition-colors">
                <span>Inspect</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </div>

      {/* Multi-Track Interactive NLE Credit Timeline */}
      <div className="relative overflow-hidden rounded-[16px] border border-[#2D221B] bg-[#1D1612] p-3.5 text-[#FAF7EF] shadow-[0_14px_34px_rgba(38,27,19,0.16)]">
        {/* Timecode Ruler Header */}
        <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2 font-mono text-[10px] text-white/55">
          <span>TIMELINE // SCRUB PRODUCTIONS TO REVEAL CREDITS</span>
          <span className="text-[#F0B938]">24 FPS</span>
        </div>

        {/* Playhead Marker */}
        <div className="relative space-y-2">
          <div
            aria-hidden="true"
            style={{ left: `${playheadPercent}%` }}
            className="pointer-events-none absolute -top-2 bottom-0 z-10 w-[2px] bg-[#C8462B] transition-all duration-300"
          >
            <div className="-ml-[4px] size-2.5 rotate-45 bg-[#C8462B]" />
          </div>

          {/* Clickable Clip Selector Track (V1..A1 synced) */}
          <div
            role="tablist"
            aria-label="Scrub productions on WIP timeline"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
          >
            {clips.map((clip, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={clip.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "relative rounded-[8px] border px-2.5 py-2 text-left transition-all",
                    selected
                      ? "border-[#C8462B] bg-[#C8462B]/25 text-white shadow-sm"
                      : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25 hover:text-white",
                  )}
                >
                  <span className="block font-mono text-[9px] uppercase tracking-wider text-white/55">
                    CLIP 0{idx + 1}
                  </span>
                  <span className="block truncate text-[11px] font-semibold">
                    {clip.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Track Role Bars */}
          <div className="space-y-1.5 pt-1">
            {TRACK_META.map((row, idx) => {
              const matchedCredit = credits[idx] ?? credits[0] ?? null;
              const status = matchedCredit
                ? resolveCreditStatusDisplay({
                    status: matchedCredit.dbStatus,
                    acceptanceState: matchedCredit.acceptanceState,
                    confirmationState: matchedCredit.confirmationState,
                    isDisplayableAsConfirmed:
                      matchedCredit.isDisplayableAsConfirmed,
                    sourceLabel: matchedCredit.sourceLabel,
                    isDemo: matchedCredit.isDemo,
                  })
                : null;

              return (
                <div
                  key={row.track}
                  className="flex items-center gap-2 text-[11px]"
                >
                  <span className="w-6 shrink-0 font-mono text-[10px] font-semibold text-white/50">
                    {row.track}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[6px] border border-white/10 bg-white/[0.05] px-2.5 py-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className={cn("h-2.5 w-1.5 rounded-full shrink-0", row.barClass)}
                      />
                      <span className="font-mono text-[10px] text-white/60 shrink-0 hidden sm:inline">
                        {row.label}
                      </span>
                      {matchedCredit ? (
                        <span className="truncate font-medium text-white">
                          {matchedCredit.contributorName} ·{" "}
                          <span className="text-white/70">
                            {matchedCredit.roleTitle}
                          </span>
                        </span>
                      ) : (
                        <span className="truncate text-white/60">
                          {activeProject.title} crew slot
                        </span>
                      )}
                    </div>
                    {status ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-[#E8DFD1]">
                        {status.showVerificationMark ? (
                          <ShieldCheck aria-hidden="true" className="size-2.5 text-emerald-400" />
                        ) : null}
                        <span>{status.shortLabel}</span>
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Full-Bleed Letterboxed Cinematic Craft Stage                            */
/* -------------------------------------------------------------------------- */

const CRAFT_REELS = [
  {
    id: "editors",
    label: "video editors",
    spec: "REEL 01 // OFFLINE · COMMERCIAL · YOUTUBE",
  },
  {
    id: "directors",
    label: "directors",
    spec: "REEL 02 // BRAND FILMS · FEATURES · DOCS",
  },
  {
    id: "cinematographers",
    label: "cinematographers",
    spec: "REEL 03 // CAMERA DEPT · LIGHTING · VISUAL",
  },
  {
    id: "colorists",
    label: "colorists",
    spec: "REEL 04 // LOOK DEV · DI · FINISHING",
  },
  {
    id: "sound",
    label: "sound designers",
    spec: "REEL 05 // MIX · SCORE · PODCASTS",
  },
  {
    id: "producers",
    label: "producers",
    spec: "REEL 06 // LINE PRODUCING · STUDIOS",
  },
] as const;

export function WipCraftReelStage({
  projects,
}: {
  readonly projects: readonly ProjectRecord[];
}) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % CRAFT_REELS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const current = CRAFT_REELS[activeIdx] ?? CRAFT_REELS[0];
  const project =
    projects.length > 0 ? projects[activeIdx % projects.length] : null;

  return (
    <section
      aria-label="Crafts recognized on WIP"
      className="relative overflow-hidden rounded-[26px] bg-[#14100E] text-[#FAF7EF] shadow-[0_20px_52px_rgba(38,27,19,0.2)]"
    >
      {/* Top Cinema Letterbox Bar */}
      <div className="relative z-20 flex items-center justify-between border-b border-white/10 bg-black/75 px-6 py-2.5 font-mono text-[10px] tracking-[0.14em] text-white/65 sm:px-10">
        <span>{current.spec}</span>
        <span>ASPECT 2.39:1 // WIP ARCHIVE</span>
      </div>

      {/* Main Letterboxed Still Stage */}
      <div className="relative min-h-[380px] sm:min-h-[430px] flex flex-col justify-between p-6 sm:p-10">
        {project ? (
          <Image
            key={project.id}
            src={project.artworkUrl}
            alt={project.title}
            fill
            unoptimized
            className="object-cover object-center opacity-60 transition-opacity duration-700"
          />
        ) : null}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14100E]/92 via-[#14100E]/60 to-[#14100E]/35"
        />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-sans text-4xl font-bold tracking-[-0.03em] text-white sm:text-6xl leading-none">
              built for
            </p>
            <p className="mt-1 font-display italic text-4xl font-normal tracking-[-0.02em] text-[#F0B938] sm:text-6xl leading-[1.05]">
              {current.label}
            </p>
          </div>

          {project ? (
            <Link
              href={`/projects/${project.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 px-3.5 py-1.5 font-mono text-[11px] text-white/90 backdrop-blur-sm transition-colors hover:border-[#F0B938] hover:text-[#F0B938]"
            >
              <span>STILL: {project.title}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          ) : null}
        </div>

        <div className="relative z-10 mt-14 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-sans text-2xl font-bold tracking-[-0.02em] text-white sm:text-4xl max-w-xl leading-[1.12]">
            for anyone whose career lives in the{" "}
            <span className="font-display italic font-normal text-[#F0B938]">
              end roll
            </span>
            , not a PDF resume.
          </h2>

          <div
            role="tablist"
            aria-label="Preview creative craft"
            className="flex flex-wrap gap-1.5"
          >
            {CRAFT_REELS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                onClick={() => setActiveIdx(idx)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  idx === activeIdx
                    ? "bg-[#C8462B] text-white shadow-sm"
                    : "border border-white/20 bg-black/35 text-white/80 hover:border-white/50 hover:text-white",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Cinema Letterbox Strip */}
      <div className="relative z-20 flex items-center justify-between border-t border-white/10 bg-black/75 px-6 py-2 font-mono text-[10px] tracking-[0.12em] text-white/50 sm:px-10">
        <span>CREDITS OWNED BY CONTRIBUTORS</span>
        <span>WIP // WORK IN PROGRESS</span>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Vivid Terracotta WIP Slates Poster & Fanned Folder Deck                 */
/* -------------------------------------------------------------------------- */

const SLATE_FOLDERS = [
  {
    id: "brand",
    tab: "01 · BRAND FILMS",
    slug: "brand-films",
    title: "Commercial & Brand Films Slate",
    note: "Tailored for creative agencies, founders & brand marketing leads.",
  },
  {
    id: "narrative",
    tab: "02 · NARRATIVE CUTS",
    slug: "narrative-features",
    title: "Narrative & Documentary Slate",
    note: "Long-form editorial cuts, festival selections & documentary pacing.",
  },
  {
    id: "post",
    tab: "03 · POST & FINISHING",
    slug: "post-finishing",
    title: "Offline Edit & Finishing Retainer",
    note: "Full post workflow reels arranged for production houses & showrunners.",
  },
] as const;

export function WipSlatesDeckSection({
  leadPerson,
  projects,
}: {
  readonly leadPerson: PersonProfile | null;
  readonly projects: readonly ProjectRecord[];
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const active = SLATE_FOLDERS[selectedIdx] ?? SLATE_FOLDERS[0];
  const handle = leadPerson?.handle ?? "isachinsingh";
  const sharePath = `wip/people/${handle}/slates/${active.slug}`;

  const matchedProjects: ProjectRecord[] =
    projects.length >= 3
      ? [0, 1, 2]
          .map((offset) => projects[(selectedIdx + offset) % projects.length])
          .filter((item): item is ProjectRecord => Boolean(item))
      : projects.slice(0, 3);

  const handleCopy = () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-labelledby="slates-poster-heading"
      className="relative overflow-hidden rounded-[26px] bg-[#C4462A] p-6 text-white shadow-[0_18px_46px_rgba(196,70,42,0.22)] sm:p-10"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left Display Pitch Copy & Folder Selector */}
        <div className="space-y-5 lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-white">
            <Layers aria-hidden="true" className="size-3.5" />
            <span>WIP Slates</span>
          </span>

          <h2
            id="slates-poster-heading"
            className="font-sans text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl leading-[1.06]"
          >
            same work.
            <span className="block font-display italic font-normal text-[#FCE69D] mt-0.5">
              different room.
            </span>
          </h2>

          <p className="text-sm leading-relaxed text-white/85 sm:text-base">
            Sending the same portfolio link to every client? Group selected
            credits into focused pitch links in seconds—one for brand films, one
            for features, one for agencies.
          </p>

          <div
            role="tablist"
            aria-label="Choose slate preset"
            className="space-y-2 pt-1"
          >
            {SLATE_FOLDERS.map((folder, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={folder.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedIdx(idx)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[12px] border px-4 py-3 text-left transition-all",
                    isSelected
                      ? "border-[#FAF7EF] bg-[#1D1511] text-white shadow-md"
                      : "border-white/25 bg-black/15 text-white/85 hover:bg-black/25",
                  )}
                >
                  <span className="font-mono text-xs font-semibold tracking-wider">
                    {folder.tab}
                  </span>
                  <span className="font-mono text-[11px] text-white/65">
                    /{folder.slug}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Physical Slate Folder with Clapper Header */}
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-[20px] border-2 border-[#1A130F] bg-[#FAF7EF] text-ink shadow-[0_22px_52px_rgba(26,19,15,0.28)]">
            {/* Clapper Stripe Top Edge */}
            <div className="h-4 w-full wip-clapper-stripes border-b-2 border-[#1A130F]" />

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C4462A]">
                    {active.tab}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-medium text-ink">
                    {active.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-rule-strong bg-surface px-3 py-1.5 font-mono text-[11px] font-medium text-ink shadow-sm transition-colors hover:border-ink"
                >
                  <span>{sharePath}</span>
                  {copied ? (
                    <Check aria-hidden="true" className="size-3.5 text-positive" />
                  ) : (
                    <Copy aria-hidden="true" className="size-3.5 text-ink-secondary" />
                  )}
                </button>
              </div>

              <p className="text-xs leading-relaxed text-ink-secondary">
                {active.note}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {matchedProjects.map((project, idx) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="group overflow-hidden rounded-[12px] border border-rule bg-surface shadow-sm transition-all hover:-translate-y-0.5 hover:border-ink"
                  >
                    <Image
                      src={project.artworkUrl}
                      alt={project.title}
                      width={600}
                      height={340}
                      unoptimized
                      className="aspect-[16/9] w-full border-b border-rule object-cover"
                    />
                    <div className="p-2.5">
                      <p className="font-mono text-[10px] text-[#C4462A] font-semibold">
                        TAKE 0{idx + 1}
                      </p>
                      <p className="truncate text-xs font-semibold text-ink group-hover:text-accent">
                        {project.title}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
