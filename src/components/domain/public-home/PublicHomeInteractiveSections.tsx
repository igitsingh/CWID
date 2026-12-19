"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  FileCheck2,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import type { OrganisationRecord } from "@/modules/organisations";
import type { PersonProfile } from "@/modules/people";
import type { ProjectRecord } from "@/modules/projects";
import { resolveCreditStatusDisplay } from "@/modules/projects/creditStatus";
import type { LiveCreditRecord } from "@/modules/projects/queries";
import { Badge, WipWordmark } from "@/components/ui";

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
      className="flex w-full max-w-lg flex-col gap-2 rounded-[14px] border border-rule-strong bg-surface p-1.5 shadow-[0_6px_22px_rgba(38,27,19,0.06)] sm:flex-row sm:items-center"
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
          className="min-w-0 flex-1 bg-transparent font-mono text-sm font-medium text-ink placeholder:text-ink-secondary/50 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] bg-ink px-5 py-2.5 text-sm font-semibold text-canvas transition-colors hover:bg-accent"
      >
        <span>Claim your WIP</span>
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Interactive Production Credit Roll Inspector                            */
/* -------------------------------------------------------------------------- */

export interface WipCreditLedgerInspectorProps {
  readonly projects: readonly ProjectRecord[];
  readonly creditsByProjectId: Readonly<Record<string, readonly LiveCreditRecord[]>>;
  readonly organisationsById: Readonly<Record<string, OrganisationRecord>>;
}

export function WipCreditLedgerInspector({
  projects,
  creditsByProjectId,
  organisationsById,
}: WipCreditLedgerInspectorProps) {
  const selectable = projects.slice(0, 4);
  const [selectedId, setSelectedId] = useState<string>(selectable[0]?.id ?? "");

  const activeProject =
    selectable.find((item) => item.id === selectedId) ?? selectable[0] ?? null;

  if (!activeProject) return null;

  const activeCredits = creditsByProjectId[activeProject.id] ?? [];
  const studioOrg = activeProject.commissioningOrganisationId
    ? organisationsById[activeProject.commissioningOrganisationId]
    : activeProject.productionOrganisationId
      ? organisationsById[activeProject.productionOrganisationId]
      : null;

  return (
    <section
      aria-labelledby="credit-ledger-heading"
      className="rounded-[20px] border border-rule bg-surface p-6 sm:p-8 shadow-[0_4px_20px_rgba(38,27,19,0.03)]"
    >
      <div className="flex flex-col gap-2 border-b border-rule pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
            01 · Verified Credit Ledger
          </p>
          <h2 id="credit-ledger-heading" className="type-h2 text-ink">
            Every frame has a crew. Select a production to inspect its record.
          </h2>
        </div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline shrink-0"
        >
          <span>Full project directory</span>
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Production Selector */}
        <div
          role="tablist"
          aria-label="Select a project credit ledger"
          className="lg:col-span-5 flex flex-col gap-2.5"
        >
          {selectable.map((project, index) => {
            const isSelected = project.id === activeProject.id;
            const crewCount = (creditsByProjectId[project.id] ?? []).length;
            return (
              <button
                key={project.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(project.id)}
                className={cn(
                  "flex items-start justify-between gap-4 rounded-[14px] border p-4 text-left transition-all",
                  isSelected
                    ? "border-ink bg-canvas shadow-[0_4px_14px_rgba(38,27,19,0.06)]"
                    : "border-rule bg-surface hover:border-rule-strong hover:bg-surface-muted/40",
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-ink-secondary">
                    <span className={cn(isSelected && "text-accent font-semibold")}>
                      0{index + 1}
                    </span>
                    <span>·</span>
                    <span>{PROJECT_MEDIUM_LABELS[project.medium]}</span>
                    <span>·</span>
                    <span>{project.releaseYear}</span>
                  </div>
                  <p className="truncate font-display text-lg font-medium text-ink">
                    {project.title}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-rule bg-surface px-2.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                  {crewCount} crew
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Live Production & Crew Attribution Card */}
        <div className="lg:col-span-7 overflow-hidden rounded-[16px] border border-rule bg-canvas/70">
          <div className="grid grid-cols-1 border-b border-rule sm:grid-cols-12">
            <div className="sm:col-span-5 border-b border-rule sm:border-b-0 sm:border-r bg-surface-muted">
              <Image
                src={activeProject.artworkUrl}
                alt={`${activeProject.title} still frame`}
                width={960}
                height={540}
                unoptimized
                className="h-full min-h-[160px] w-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 flex flex-col justify-between p-5 space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">
                    {PROJECT_MEDIUM_LABELS[activeProject.medium]}
                  </Badge>
                  <span className="font-mono text-xs text-ink-secondary">
                    {activeProject.releaseYear}
                    {activeProject.runtimeOrFormat
                      ? ` · ${activeProject.runtimeOrFormat}`
                      : ""}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-medium text-ink">
                  {activeProject.title}
                </h3>
                <p className="text-xs leading-relaxed text-ink-secondary line-clamp-2">
                  {activeProject.logline}
                </p>
              </div>

              {studioOrg ? (
                <p className="text-xs text-ink-secondary">
                  Studio / Brand:{" "}
                  <Link
                    href={`/organisations/${studioOrg.slug}`}
                    className="font-semibold text-ink hover:text-accent hover:underline"
                  >
                    {studioOrg.name}
                  </Link>
                </p>
              ) : null}
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-secondary">
                <FileCheck2 aria-hidden="true" className="size-3.5 text-accent" />
                <span>Verified Crew Roll</span>
              </span>
              <Link
                href={`/projects/${activeProject.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <span>Open project record</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {activeCredits.length === 0 ? (
              <p className="text-xs text-ink-secondary py-2">
                Credits linked to this production appear on contributor profiles.
              </p>
            ) : (
              <div className="divide-y divide-rule rounded-[12px] border border-rule bg-surface">
                {activeCredits.slice(0, 4).map((credit) => {
                  const statusDisplay = resolveCreditStatusDisplay({
                    status: credit.dbStatus,
                    acceptanceState: credit.acceptanceState,
                    confirmationState: credit.confirmationState,
                    isDisplayableAsConfirmed: credit.isDisplayableAsConfirmed,
                    sourceLabel: credit.sourceLabel,
                    isDemo: credit.isDemo,
                  });
                  return (
                    <div
                      key={credit.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        {credit.contributorHandle ? (
                          <Link
                            href={`/people/${credit.contributorHandle}`}
                            className="font-semibold text-ink hover:text-accent hover:underline"
                          >
                            {credit.contributorName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink">
                            {credit.contributorName}
                          </span>
                        )}
                        <span className="text-ink-secondary">
                          {" "}
                          · {credit.roleTitle}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium",
                          statusDisplay.showVerificationMark
                            ? "bg-positive-tint text-positive"
                            : "bg-surface-muted text-ink-secondary",
                        )}
                      >
                        {statusDisplay.showVerificationMark ? (
                          <ShieldCheck aria-hidden="true" className="size-3" />
                        ) : null}
                        <span>{statusDisplay.shortLabel}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Interactive Live WIP Slate Workbench                                    */
/* -------------------------------------------------------------------------- */

const SLATE_PRESETS = [
  {
    id: "brand",
    audience: "Brand & Agency Pitch",
    slug: "brand-films",
    headline: "Commercial & Brand Films",
    summary:
      "30-second commercial cuts, founder films, and brand campaigns curated from your full library.",
    matchNote: "Best when pitching brands, creative agencies, or retainers.",
  },
  {
    id: "narrative",
    audience: "Festival & Narrative",
    slug: "narrative-features",
    headline: "Narrative & Documentary",
    summary:
      "Long-form pacing, festival shorts, and documentary storytelling isolated cleanly from commercial ads.",
    matchNote: "Best when submitting to directors, showrunners, or festival labs.",
  },
  {
    id: "post",
    audience: "Offline & Finishing",
    slug: "post-finishing",
    headline: "Post-Production & Finishing",
    summary:
      "Editorial assembly, sound design, and color-graded deliverables arranged for studio heads.",
    matchNote: "Best when applying to post houses and production retainers.",
  },
] as const;

export interface WipSlateWorkbenchProps {
  readonly leadPerson: PersonProfile | null;
  readonly projects: readonly ProjectRecord[];
}

export function WipSlateWorkbench({
  leadPerson,
  projects,
}: WipSlateWorkbenchProps) {
  const [presetIndex, setPresetIndex] = useState(0);
  const [copiedDemo, setCopiedDemo] = useState(false);

  const preset = SLATE_PRESETS[presetIndex] ?? SLATE_PRESETS[0];
  const handle = leadPerson?.handle ?? "isachinsingh";
  const displayName = leadPerson?.displayName ?? "Sachin Singh";

  // Rotate real projects cleanly across presets so each slate displays authentic items
  const slateProjects: ProjectRecord[] =
    projects.length >= 3
      ? [0, 1, 2]
          .map((offset) => projects[(presetIndex + offset) % projects.length])
          .filter((item): item is ProjectRecord => Boolean(item))
      : projects.slice(0, 3);

  const previewUrl = `wip/people/${handle}/slates/${preset.slug}`;

  const handleCopyPreview = () => {
    setCopiedDemo(true);
    window.setTimeout(() => setCopiedDemo(false), 1800);
  };

  return (
    <section
      aria-labelledby="slate-workbench-heading"
      className="grid grid-cols-1 items-center gap-8 rounded-[20px] border border-rule bg-surface p-6 sm:p-8 lg:grid-cols-12 shadow-[0_4px_20px_rgba(38,27,19,0.03)]"
    >
      {/* Left Preset Controls */}
      <div className="space-y-5 lg:col-span-5">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
            02 · WIP Slates
          </p>
          <h2 id="slate-workbench-heading" className="type-h2 text-ink">
            One credit archive. Focused links for every pitch.
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Stop rebuilding custom PDF decks for each client. Select relevant
            credits from your profile and send one focused{" "}
            <span className="font-medium text-ink">WIP Slate</span>.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Preview pitch slate presets"
          className="space-y-2"
        >
          {SLATE_PRESETS.map((item, idx) => {
            const active = idx === presetIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPresetIndex(idx)}
                className={cn(
                  "flex w-full items-center justify-between rounded-[12px] border px-4 py-3 text-left transition-all",
                  active
                    ? "border-accent bg-accent-tint/55 text-ink"
                    : "border-rule bg-canvas/60 text-ink-secondary hover:border-rule-strong hover:text-ink",
                )}
              >
                <span className="text-sm font-semibold">{item.audience}</span>
                <span className="font-mono text-[11px] opacity-80">
                  /{item.slug}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-ink-secondary">{preset.matchNote}</p>
      </div>

      {/* Right Live Dark Slate Specimen Card */}
      <div className="lg:col-span-7">
        <div className="rounded-[18px] border border-[#3B2C22] bg-[#1F1611] p-5 sm:p-6 text-[#FAF7EF] shadow-[0_18px_44px_rgba(38,27,19,0.18)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <WipWordmark size="xs" className="[&_svg]:text-white" />
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#E6B8A8]">
                <Layers aria-hidden="true" className="size-3.5" />
                <span>PUBLIC SLATE</span>
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyPreview}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] text-white/90 transition-colors hover:border-white/30 hover:bg-white/10"
            >
              <span>{previewUrl}</span>
              {copiedDemo ? (
                <Check aria-hidden="true" className="size-3.5 text-emerald-400" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5 text-white/60" />
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h3 className="font-display text-2xl font-medium text-white">
                {preset.headline}
              </h3>
              <p className="mt-1 text-xs text-white/70 max-w-md">
                {preset.summary}
              </p>
            </div>
            <span className="font-mono text-[11px] text-white/60 shrink-0">
              Curated by {displayName}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {slateProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="group overflow-hidden rounded-[12px] border border-white/12 bg-white/5 transition-colors hover:border-[#E6B8A8]/50"
              >
                <Image
                  src={project.artworkUrl}
                  alt={project.title}
                  width={640}
                  height={360}
                  unoptimized
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="p-2.5">
                  <p className="truncate text-xs font-semibold text-white group-hover:text-[#E6B8A8]">
                    {project.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-white/60">
                    {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
