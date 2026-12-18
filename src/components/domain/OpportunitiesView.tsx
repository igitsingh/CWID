"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  MapPin,
  RotateCcw,
  X,
} from "lucide-react";
import { ENGAGEMENT_FORMAT_LABELS } from "@/lib/labels";
import type {
  CompensationKind,
  EngagementFormat,
  OpportunityRecord,
} from "@/modules/opportunities";

export interface OpportunitiesViewProps {
  readonly initialOpportunities: readonly OpportunityRecord[];
  readonly dataSource: "supabase" | "demo";
}
import { cn } from "@/lib/cn";
import {
  AuthActionButton,
  Badge,
  Button,
  GlyphStamp,
  Surface,
} from "@/components/ui";

const ENGAGEMENT_FORMATS: readonly { value: EngagementFormat; label: string }[] = [
  { value: "freelance_gig", label: "Freelance Gig" },
  { value: "project_commission", label: "Project Commission" },
  { value: "retainer", label: "Retainer" },
  { value: "full_time_employment", label: "Full-Time Employment" },
  { value: "production_crew_call", label: "Production Crew Call" },
  { value: "creator_collaboration", label: "Creator Collaboration" },
];

export function OpportunitiesView({
  initialOpportunities,
  dataSource,
}: OpportunitiesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedSlug = searchParams.get("selected");

  const [query, setQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState<"all" | EngagementFormat>("all");
  const [compensationFilter, setCompensationFilter] = useState<
    "all" | CompensationKind
  >("all");
  const [arrangementFilter, setArrangementFilter] = useState<
    "all" | "on_site" | "hybrid" | "remote"
  >("all");
  const [sortBy, setSortBy] = useState<"deadline_asc" | "title_asc">("deadline_asc");
  const [modalOpp, setModalOpp] = useState<OpportunityRecord | null>(null);

  const selectedOpp = useMemo(
    () =>
      selectedSlug
        ? initialOpportunities.find((opp) => opp.slug === selectedSlug)
        : undefined,
    [initialOpportunities, selectedSlug],
  );

  const activeOpp = selectedOpp ?? modalOpp;

  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const dialogHeadingId = useId();

  useEffect(() => {
    if (selectedSlug && selectedOpp) {
      if (detailDialogRef.current && !detailDialogRef.current.open) {
        detailDialogRef.current.showModal();
      }
    }
  }, [selectedOpp, selectedSlug]);

  function openOpportunity(opp: OpportunityRecord) {
    setModalOpp(opp);
    if (detailDialogRef.current && !detailDialogRef.current.open) {
      detailDialogRef.current.showModal();
    }
  }

  function closeOpportunity() {
    if (detailDialogRef.current?.open) {
      detailDialogRef.current.close();
    }
    setModalOpp(null);
    if (selectedSlug) {
      router.replace("/opportunities", { scroll: false });
    }
  }

  const filteredOpportunities = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = initialOpportunities.filter((opp) => {
      if (formatFilter !== "all" && opp.engagementFormat !== formatFilter) {
        return false;
      }
      if (
        compensationFilter !== "all" &&
        opp.compensationKind !== compensationFilter
      ) {
        return false;
      }
      if (
        arrangementFilter !== "all" &&
        opp.locationModel !== arrangementFilter
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          opp.title,
          opp.issuerName,
          ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat],
          opp.locationLabel,
          opp.scopeSummary,
          opp.compensationSummary,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "deadline_asc") {
        return a.deadlineIso.localeCompare(b.deadlineIso);
      }
      return a.title.localeCompare(b.title);
    });
  }, [arrangementFilter, compensationFilter, formatFilter, initialOpportunities, query, sortBy]);

  const paidList = filteredOpportunities.filter(
    (opp) => opp.compensationKind === "paid",
  );
  const collabList = filteredOpportunities.filter(
    (opp) => opp.compensationKind === "unpaid_collaboration",
  );

  const hasFilters =
    query.trim() !== "" ||
    formatFilter !== "all" ||
    compensationFilter !== "all" ||
    arrangementFilter !== "all";

  function resetFilters() {
    setQuery("");
    setFormatFilter("all");
    setCompensationFilter("all");
    setArrangementFilter("all");
    setSortBy("deadline_asc");
  }

  function renderOpportunityCard(opp: OpportunityRecord) {
    const isPaid = opp.compensationKind === "paid";

    return (
      <article
        key={opp.id}
        className="flex flex-col justify-between rounded-[16px] border border-rule bg-surface p-5 shadow-[0_3px_14px_rgba(38,27,19,0.03)] transition-all hover:border-rule-strong hover:shadow-[0_8px_22px_rgba(38,27,19,0.06)]"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-semibold leading-snug text-ink">
              <button
                type="button"
                onClick={() => openOpportunity(opp)}
                className="text-left transition-colors hover:text-accent"
              >
                {opp.title}
              </button>
            </h3>
          </div>

          <p className="text-xs text-ink-secondary">
            {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat].toLowerCase()} ·{" "}
            {opp.locationModel.replace("_", "-")} · {opp.locationLabel}
          </p>

          <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
            {opp.scopeSummary}
          </p>

          <div>
            <button
              type="button"
              onClick={() => openOpportunity(opp)}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <span>read more</span>
              <ArrowRight aria-hidden="true" className="size-3" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-rule/70 pt-3.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {opp.compensationSummary}
            </p>
            <p className="text-[11px] text-ink-secondary">
              {opp.issuerName} · due {opp.deadlineLabel}
            </p>
          </div>

          {isPaid ? (
            <button
              type="button"
              onClick={() => openOpportunity(opp)}
              className="shrink-0 rounded-[9px] bg-[#3B2213] px-4 py-1.5 text-xs font-medium text-[#FDFBF6] transition-colors hover:bg-[#26150D]"
            >
              apply
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openOpportunity(opp)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[9px] bg-positive-tint px-3 py-1.5 text-xs font-medium text-positive transition-colors hover:brightness-95"
            >
              <span className="size-1.5 rounded-full bg-positive" aria-hidden="true" />
              <span>collaborate</span>
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-7 xl:grid-cols-12 xl:items-start">
      {/* Main Left Feed */}
      <div className="xl:col-span-9 space-y-6">
        {/* Sunlit Warm Editorial Hero Header */}
        <header className="space-y-3">
          <h1
            id="main-heading"
            tabIndex={-1}
            className="text-[1.85rem] sm:text-[2.25rem] font-semibold leading-[1.12] tracking-tight text-ink focus:outline-none"
          >
            apply to briefs &amp; grow your wip record
            <span className="block font-display italic font-normal text-ink/85">
              doing work that gets credited
            </span>
          </h1>

          <div className="inline-flex items-center gap-2.5 rounded-[10px] border border-rule bg-surface-muted px-3.5 py-2 text-xs text-ink">
            <GlyphStamp glyph="trio" className="h-2.5" />
            <span>
              clear compensation terms &amp; contributor-owned wip credits on every brief.
            </span>
          </div>
        </header>

        {/* Clean Compact Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter by compensation type"
            className="inline-flex items-center gap-1 rounded-full bg-surface-subtle p-1"
          >
            {(
              [
                { value: "all", label: `all briefs (${initialOpportunities.length})` },
                { value: "paid", label: "paid briefs" },
                { value: "unpaid_collaboration", label: "collaborations" },
              ] as const
            ).map((pill) => {
              const active = compensationFilter === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => setCompensationFilter(pill.value)}
                  className={cn(
                    "rounded-full px-3.5 py-1 text-xs font-medium transition-all",
                    active
                      ? "bg-[#3B2213] text-[#FDFBF6] shadow-sm"
                      : "text-ink-secondary hover:text-ink",
                  )}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              id="opps-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="filter by role or city…"
              className="rounded-full border border-rule bg-surface px-3.5 py-1.5 text-xs text-ink placeholder:text-ink-secondary focus:border-accent"
            />
            <select
              aria-label="Engagement format"
              value={formatFilter}
              onChange={(e) =>
                setFormatFilter(e.target.value as "all" | EngagementFormat)
              }
              className="rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              <option value="all">all formats</option>
              {ENGAGEMENT_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label.toLowerCase()}
                </option>
              ))}
            </select>
            <select
              aria-label="Work arrangement"
              value={arrangementFilter}
              onChange={(e) =>
                setArrangementFilter(
                  e.target.value as "all" | "on_site" | "hybrid" | "remote",
                )
              }
              className="rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              <option value="all">any location</option>
              <option value="on_site">on-site</option>
              <option value="hybrid">hybrid</option>
              <option value="remote">remote</option>
            </select>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-accent hover:bg-surface-muted"
              >
                <RotateCcw aria-hidden="true" className="size-3" />
                <span>reset</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* 2-Column Spacious Grid */}
        {filteredOpportunities.length === 0 ? (
          <Surface className="rounded-[16px] p-10 text-center space-y-3">
            <h2 className="type-h3 text-ink">no matching briefs</h2>
            <p className="text-sm text-ink-secondary">
              try resetting one of your filters above.
            </p>
            <div>
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                show all opportunities
              </Button>
            </div>
          </Surface>
        ) : (
          <div className="space-y-8">
            {paidList.length > 0 ? (
              <section aria-labelledby="paid-opps-heading" className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2
                    id="paid-opps-heading"
                    className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                  >
                    open briefs ({paidList.length})
                  </h2>
                  <span className="text-xs text-ink-secondary">
                    paid employment, commissions &amp; crew calls
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {paidList.map(renderOpportunityCard)}
                </div>
              </section>
            ) : null}

            {collabList.length > 0 ? (
              <section aria-labelledby="collab-opps-heading" className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2
                    id="collab-opps-heading"
                    className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                  >
                    creative collaborations ({collabList.length})
                  </h2>
                  <span className="text-xs text-ink-secondary">
                    unpaid co-productions &amp; equal-credit teams
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {collabList.map(renderOpportunityCard)}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      {/* Right Contextual Status Rail (Matches bb.bio sidebar rhythm) */}
      <aside className="xl:col-span-3 space-y-4 xl:sticky xl:top-6">
        <div className="flex items-center gap-3 rounded-[16px] border border-rule bg-surface p-4 shadow-[0_3px_14px_rgba(38,27,19,0.03)]">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-positive-tint text-positive">
            <Check aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink">you&apos;re ready to apply</p>
            <p className="text-[11px] text-ink-secondary">
              {filteredOpportunities.length} open briefs matching view
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[16px] border border-rule bg-surface shadow-[0_3px_14px_rgba(38,27,19,0.03)]">
          <div className="relative w-full overflow-hidden bg-[#18120E]">
            <Image
              src="/media/projects/kiln-and-harbour.jpg"
              alt="How WIP briefs work"
              width={1920}
              height={1080}
              unoptimized
              className="block w-full h-auto"
            />
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 backdrop-blur-md">
              <GlyphStamp glyph="w" className="h-2.5 text-white" />
            </span>
          </div>
          <div className="p-4 space-y-2 text-xs text-ink-secondary">
            <p className="font-display text-base font-medium text-ink">
              how wip opportunities work
            </p>
            <p className="leading-relaxed">
              Every brief separates paid engagements from unpaid collaborations up
              front and anchors accepted roles directly to your WIP Credits record.
            </p>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              <span>preview your wip profile</span>
              <ArrowRight aria-hidden="true" className="size-3" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Opportunity Detail Modal (<dialog>) */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby={dialogHeadingId}
        onClose={() => {
          if (selectedSlug) {
            router.replace("/opportunities", { scroll: false });
          }
        }}
        onClick={(event) => {
          const dialog = detailDialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;
          if (outside) closeOpportunity();
        }}
        className="m-auto w-[min(42rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.2)]"
      >
        {activeOpp ? (
          <div>
            <div className="flex items-center justify-between gap-4 border-b border-rule bg-surface-muted px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={
                    activeOpp.compensationKind === "paid" ? "accent" : "editorial"
                  }
                >
                  {activeOpp.compensationKind === "paid"
                    ? "Paid Engagement"
                    : "Unpaid Creative Collaboration"}
                </Badge>
                <Badge tone="outline">
                  {ENGAGEMENT_FORMAT_LABELS[activeOpp.engagementFormat]}
                </Badge>
              </div>
              <button
                type="button"
                autoFocus
                onClick={closeOpportunity}
                aria-label="Close opportunity detail"
                className="touch-target inline-flex items-center justify-center rounded-full border border-rule bg-surface p-1.5 text-ink-secondary hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.7} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <h1 id={dialogHeadingId} className="type-h2 text-ink">
                  {activeOpp.title}
                </h1>
                <p className="mt-1.5 text-sm text-ink-secondary">
                  Issued by{" "}
                  <Link
                    href={
                      activeOpp.issuerKind === "organisation"
                        ? `/organisations/${activeOpp.issuerSlug}`
                        : `/people/${activeOpp.issuerSlug}`
                    }
                    onClick={closeOpportunity}
                    className="font-semibold text-accent hover:underline"
                  >
                    {activeOpp.issuerName}
                  </Link>
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-4 border-y border-rule py-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-ink-secondary">
                    Compensation Disclosure
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {activeOpp.compensationSummary}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-ink-secondary">
                    Location &amp; Arrangement
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink">
                    <MapPin aria-hidden="true" className="size-3.5 text-ink-secondary" />
                    <span>
                      {activeOpp.locationLabel} ·{" "}
                      {activeOpp.locationModel.replace("_", "-")}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-ink-secondary">
                    Production Timeline
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {activeOpp.timelineWindow}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-ink-secondary">Deadline</dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-ink">
                    <Calendar aria-hidden="true" className="size-3.5 text-ink-secondary" />
                    <span>{activeOpp.deadlineLabel}</span>
                  </dd>
                </div>
              </dl>

              <div className="space-y-2">
                <h2 className="type-h3 text-ink">Scope</h2>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {activeOpp.scopeSummary}
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="type-h3 text-ink">Key Deliverables</h2>
                <ul className="space-y-1.5 text-sm text-ink-secondary">
                  {activeOpp.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
                <span className="text-xs text-ink-secondary">
                  {dataSource === "supabase" ? "Live WIP brief" : "Demonstration brief"} · Auth required to apply
                </span>
                <div className="flex items-center gap-2.5">
                  <Button variant="ghost" size="sm" onClick={closeOpportunity}>
                    close
                  </Button>
                  <AuthActionButton
                    label="apply / express interest"
                    variant="primary"
                    size="sm"
                    actionTitle={`Apply for "${activeOpp.title}"`}
                    actionSummary="Submitting applications and attaching Portfolio Entries requires an authenticated WIP account."
                  />
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
