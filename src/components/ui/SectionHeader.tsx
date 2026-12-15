import type { ReactNode } from "react";
import { Badge } from "./Badge";
import { GlyphStamp } from "./GlyphMotif";

export interface SectionHeaderProps {
  readonly indexCode?: string;
  readonly title: string;
  readonly lead: string;
  readonly statusLabel?: string;
  readonly actions?: ReactNode;
}

/**
 * Editorial page header rendering the page's single <h1> (#main-heading).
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
      {indexCode || statusLabel ? (
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          {indexCode ? (
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary">
              <GlyphStamp glyph="w" className="h-2.5 text-accent" />
              <span>{indexCode}</span>
            </span>
          ) : null}
          {statusLabel ? <Badge tone="editorial">{statusLabel}</Badge> : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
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

        {actions ? (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
