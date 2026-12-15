import type { ReactNode } from "react";
import { Badge } from "./Badge";

export interface SectionHeaderProps {
  readonly indexCode: string;
  readonly title: string;
  readonly lead: string;
  readonly statusLabel?: string;
  readonly actions?: ReactNode;
}

/**
 * Consistent editorial header for CWID top-level pages.
 * Renders the page's single <h1> and targets #main-heading for skip navigation.
 */
export function SectionHeader({
  indexCode,
  title,
  lead,
  statusLabel,
  actions,
}: SectionHeaderProps) {
  return (
    <header className="border-b border-rule pb-8">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
          {indexCode}
        </span>
        {statusLabel ? <Badge tone="outline">{statusLabel}</Badge> : null}
      </div>

      <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <h1
            id="main-heading"
            tabIndex={-1}
            className="type-display text-ink focus:outline-none"
          >
            {title}
          </h1>
          <p className="type-lead">{lead}</p>
        </div>

        {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
      </div>
    </header>
  );
}
