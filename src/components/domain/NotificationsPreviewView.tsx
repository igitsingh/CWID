"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { AuthActionButton, Badge, StatusNotice, Surface } from "@/components/ui";

interface DemoNotice {
  readonly id: string;
  readonly category: "credit" | "project";
  readonly badge: string;
  readonly title: string;
  readonly detail: string;
  readonly actionHref: string;
  readonly actionLabel: string;
}

const DEMO_NOTICES: readonly DemoNotice[] = [
  {
    id: "notif-1",
    category: "credit",
    badge: "Credit Consent · Demo",
    title: "Pending credit invitation on Afterlight (Season 1)",
    detail:
      "Kenji Takahashi has a proposed credit as Main Title Sequence Designer. Contributors review and confirm role descriptions before publication.",
    actionHref: "/projects/afterlight",
    actionLabel: "Inspect credit on Afterlight",
  },
  {
    id: "notif-2",
    category: "credit",
    badge: "Governance Rule · Demo",
    title: "Accepted credits remain locked on EMPLOYER BRANDING FOR TRING APPS",
    detail:
      "Contributor credits for Sachin Singh, Sarthak Modi, and Shiv are accepted on EMPLOYER BRANDING FOR TRING APPS. Future role edits require explicit contributor consent.",
    actionHref: "/projects/build-with-purpose",
    actionLabel: "View project ledger",
  },
  {
    id: "notif-3",
    category: "project",
    badge: "Opportunity Deadline · Demo",
    title: "Colorist & DaVinci Conform Artist brief closes 30 Dec 2026",
    detail:
      "Kestrel Post & Finishing listed a 3-week hybrid conform and grade engagement.",
    actionHref: "/opportunities?selected=colorist-davinci-conform-artist",
    actionLabel: "Open opportunity brief",
  },
];

export function NotificationsPreviewView() {
  const [filter, setFilter] = useState<"all" | "credit" | "project">("all");
  const visible = DEMO_NOTICES.filter(
    (item) => filter === "all" || item.category === filter,
  );

  return (
    <div className="space-y-6">
      <StatusNotice title="Operational Signals Only (Auth-Gated)">
        WIP notifications cover credit invitations, amendment consent requests,
        and project/opportunity updates—never engagement bait or profile-view
        teasers. Live notification feeds arrive once Supabase Auth is connected.
      </StatusNotice>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter notification preview">
          {[
            { value: "all", label: `All (${DEMO_NOTICES.length})` },
            { value: "credit", label: "Credit Governance" },
            { value: "project", label: "Projects & Opportunities" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value as "all" | "credit" | "project")}
              aria-pressed={filter === tab.value}
              className={`rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === tab.value
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-rule bg-surface text-ink-secondary hover:border-rule-strong hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <AuthActionButton
          label="Sign in for Personal Alerts"
          variant="secondary"
          size="sm"
          actionTitle="Personal Credit & Project Alerts"
          actionSummary="Signing in with Supabase Auth in Milestone 3 will connect your personal credit invitations and amendment approvals here."
        />
      </div>

      <Surface className="divide-y divide-rule">
        {visible.map((notice) => (
          <article
            key={notice.id}
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1.5 max-w-2xl">
              <Badge tone={notice.category === "credit" ? "editorial" : "accent"}>
                {notice.badge}
              </Badge>
              <h2 className="text-base font-semibold text-ink">
                {notice.title}
              </h2>
              <p className="text-sm text-ink-secondary">{notice.detail}</p>
            </div>

            <Link
              href={notice.actionHref}
              className="inline-flex items-center gap-1 shrink-0 font-mono text-xs font-medium text-accent hover:underline"
            >
              <span>{notice.actionLabel}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </article>
        ))}
      </Surface>
    </div>
  );
}
