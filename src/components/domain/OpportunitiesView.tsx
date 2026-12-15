"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Calendar, MapPin, RotateCcw, X } from "lucide-react";
import {
  DEMO_OPPORTUNITIES,
  ENGAGEMENT_FORMAT_LABELS,
  getOpportunityBySlug,
} from "@/data/demo";
import type {
  CompensationKind,
  EngagementFormat,
  OpportunityRecord,
} from "@/modules/opportunities";
import {
  AuthActionButton,
  Badge,
  Button,
  SelectField,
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

export function OpportunitiesView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedSlug = searchParams.get("selected");

  const [query, setQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState<"all" | EngagementFormat>("all");
  const [compensationFilter, setCompensationFilter] = useState<"all" | CompensationKind>("all");
  const [arrangementFilter, setArrangementFilter] = useState<"all" | "on_site" | "hybrid" | "remote">("all");
  const [sortBy, setSortBy] = useState<"deadline_asc" | "title_asc">("deadline_asc");
  const [modalOpp, setModalOpp] = useState<OpportunityRecord | null>(null);

  const activeOpp =
    (selectedSlug ? getOpportunityBySlug(selectedSlug) : undefined) ?? modalOpp;

  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const dialogHeadingId = useId();

  useEffect(() => {
    if (selectedSlug && getOpportunityBySlug(selectedSlug)) {
      if (detailDialogRef.current && !detailDialogRef.current.open) {
        detailDialogRef.current.showModal();
      }
    }
  }, [selectedSlug]);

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

    const list = DEMO_OPPORTUNITIES.filter((opp) => {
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
  }, [arrangementFilter, compensationFilter, formatFilter, query, sortBy]);

  const paidList = filteredOpportunities.filter(
    (o) => o.compensationKind === "paid",
  );
  const collabList = filteredOpportunities.filter(
    (o) => o.compensationKind === "unpaid_collaboration",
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

  function renderOpportunityRow(opp: OpportunityRecord) {
    const issuerHref =
      opp.issuerKind === "organisation"
        ? `/organisations/${opp.issuerSlug}`
        : `/people/${opp.issuerSlug}`;

    return (
      <article
        key={opp.id}
        className="flex flex-col gap-5 rounded-[2px] border border-rule bg-surface p-6 transition-colors hover:border-rule-strong lg:flex-row lg:items-start lg:justify-between"
      >
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={opp.compensationKind === "paid" ? "accent" : "editorial"}
            >
              {opp.compensationKind === "paid"
                ? "Paid Engagement"
                : "Unpaid Creative Collaboration"}
            </Badge>
            <Badge tone="outline">
              {ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat]}
            </Badge>
            <Badge tone="neutral">
              {opp.locationModel.replace("_", "-")}
            </Badge>
          </div>

          <h3 className="font-display text-2xl font-medium text-ink">
            <button
              type="button"
              onClick={() => openOpportunity(opp)}
              className="text-start hover:text-accent"
            >
              {opp.title}
            </button>
          </h3>

          <p className="text-sm leading-relaxed text-ink-secondary">
            {opp.scopeSummary}
          </p>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 pt-1 text-xs sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted">
                Issued by
              </dt>
              <dd className="mt-0.5 font-medium text-ink">
                <Link href={issuerHref} className="text-accent hover:underline">
                  {opp.issuerName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted">
                Location &amp; Arrangement
              </dt>
              <dd className="mt-0.5 text-ink">
                {opp.locationLabel} ({opp.locationModel.replace("_", "-")})
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted">
                Compensation Disclosure
              </dt>
              <dd className="mt-0.5 font-medium text-ink">
                {opp.compensationSummary}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col items-start gap-3 shrink-0 lg:items-end">
          <div className="text-xs text-ink-muted lg:text-end">
            <p className="font-mono uppercase tracking-wider text-[0.6875rem]">
              Application Deadline
            </p>
            <p className="mt-0.5 font-mono text-sm font-medium text-ink">
              {opp.deadlineLabel}
            </p>
            <p className="mt-0.5">{opp.timelineWindow}</p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => openOpportunity(opp)}
          >
            <span>View full scope</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Button>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-8">
      <Surface tone="muted" className="p-5 sm:p-6 space-y-5">
        <search>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <label
                htmlFor="opps-search"
                className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted"
              >
                Search roles, organisations, or scope
              </label>
              <input
                id="opps-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Colorist, Retainer, Bristol, YouTube…"
                className="min-block-size-[2.5rem] w-full rounded-[2px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted hover:border-rule-strong focus:border-accent"
              />
            </div>

            <SelectField
              label="Engagement Format"
              value={formatFilter}
              onChange={(e) =>
                setFormatFilter(e.target.value as "all" | EngagementFormat)
              }
              options={[
                { value: "all", label: "All formats" },
                ...ENGAGEMENT_FORMATS,
              ]}
            />

            <SelectField
              label="Compensation Model"
              value={compensationFilter}
              onChange={(e) =>
                setCompensationFilter(e.target.value as "all" | CompensationKind)
              }
              options={[
                { value: "all", label: "Paid & Collaborations" },
                { value: "paid", label: "Paid Employment & Commissions" },
                { value: "unpaid_collaboration", label: "Unpaid Creative Collaborations" },
              ]}
            />

            <SelectField
              label="Work Arrangement"
              value={arrangementFilter}
              onChange={(e) =>
                setArrangementFilter(
                  e.target.value as "all" | "on_site" | "hybrid" | "remote",
                )
              }
              options={[
                { value: "all", label: "Any arrangement" },
                { value: "on_site", label: "On-site" },
                { value: "hybrid", label: "Hybrid" },
                { value: "remote", label: "Remote" },
              ]}
            />
          </div>
        </search>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <p role="status" aria-live="polite" className="text-xs text-ink-secondary">
            Showing <strong>{filteredOpportunities.length}</strong> of{" "}
            {DEMO_OPPORTUNITIES.length} demonstration opportunities
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="opps-sort"
                className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted"
              >
                Sort
              </label>
              <select
                id="opps-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "deadline_asc" | "title_asc")
                }
                className="rounded-[2px] border border-rule bg-surface px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="deadline_asc">Deadline (Soonest)</option>
                <option value="title_asc">Title (A–Z)</option>
              </select>
            </div>

            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw aria-hidden="true" className="size-3.5" />
                <span>Reset</span>
              </Button>
            ) : null}
          </div>
        </div>
      </Surface>

      {filteredOpportunities.length === 0 ? (
        <Surface className="p-8 text-center space-y-3">
          <h2 className="type-h3 text-ink">No matching opportunities</h2>
          <p className="text-sm text-ink-secondary">
            Try resetting the format, compensation, or work-arrangement filters.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Show all opportunities
            </Button>
          </div>
        </Surface>
      ) : (
        <div className="space-y-10">
          {paidList.length > 0 ? (
            <section aria-labelledby="paid-opps-heading" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2">
                <div>
                  <h2 id="paid-opps-heading" className="type-h2 text-ink">
                    Paid Employment, Commissions &amp; Crew Calls ({paidList.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Scoped engagements with explicit day rates, salaries, retainers, or commissioning budgets.
                  </p>
                </div>
                <Badge tone="accent">Paid</Badge>
              </div>
              <div className="space-y-4">
                {paidList.map(renderOpportunityRow)}
              </div>
            </section>
          ) : null}

          {collabList.length > 0 ? (
            <section aria-labelledby="collab-opps-heading" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2">
                <div>
                  <h2 id="collab-opps-heading" className="type-h2 text-ink">
                    Unpaid Creative Collaborations ({collabList.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Explicitly separated from paid employment: independent co-productions and equal-credit / revenue-share collaborations.
                  </p>
                </div>
                <Badge tone="editorial">Unpaid / Co-Owned</Badge>
              </div>
              <div className="space-y-4">
                {collabList.map(renderOpportunityRow)}
              </div>
            </section>
          ) : null}
        </div>
      )}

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
        className="m-auto w-[min(42rem,calc(100dvw-2rem))] rounded-[2px] border border-rule-strong bg-surface p-0 text-ink shadow-none"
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
                className="touch-target inline-flex items-center justify-center rounded-[2px] border border-rule p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.6} />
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
                    className="font-medium text-accent hover:underline"
                  >
                    {activeOpp.issuerName}
                  </Link>
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-4 border-y border-rule py-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-mono uppercase tracking-wider text-ink-muted">
                    Compensation Disclosure
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {activeOpp.compensationSummary}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono uppercase tracking-wider text-ink-muted">
                    Location &amp; Arrangement
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink">
                    <MapPin aria-hidden="true" className="size-3.5 text-ink-muted" />
                    <span>
                      {activeOpp.locationLabel} ·{" "}
                      {activeOpp.locationModel.replace("_", "-")}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono uppercase tracking-wider text-ink-muted">
                    Production Timeline
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {activeOpp.timelineWindow}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono uppercase tracking-wider text-ink-muted">
                    Deadline
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-ink">
                    <Calendar aria-hidden="true" className="size-3.5 text-ink-muted" />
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
                        className="mt-2 size-1.5 shrink-0 bg-accent"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
                <span className="font-mono text-[0.7rem] text-ink-muted">
                  Demonstration brief · No live submission backend yet
                </span>
                <div className="flex items-center gap-2.5">
                  <Button variant="ghost" size="sm" onClick={closeOpportunity}>
                    Close
                  </Button>
                  <AuthActionButton
                    label="Apply / Express Interest"
                    variant="primary"
                    size="sm"
                    actionTitle={`Apply for "${activeOpp.title}"`}
                    actionSummary="Submitting applications and attaching Portfolio Entries requires an authenticated CWID account, arriving in Milestone 3 with Supabase Auth and PostgreSQL."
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
