import type { ReactNode } from "react";
import {
  DefinitionList,
  SectionHeader,
  StatusNotice,
  Surface,
  type DefinitionEntry,
} from "@/components/ui";

export interface SectionBlueprintProps {
  readonly indexCode: string;
  readonly title: string;
  readonly lead: string;
  readonly entityFocus: string;
  readonly scopeNote: string;
  readonly contractEntries: readonly DefinitionEntry[];
  readonly governanceRules: readonly string[];
  readonly nextMilestoneItems: readonly string[];
  readonly children?: ReactNode;
}

/**
 * Reusable Milestone 1 placeholder architecture view for CWID's core sections.
 * Presents domain responsibilities, privacy boundaries, and schema contracts
 * without inventing backend behavior or fabricated analytics.
 */
export function SectionBlueprint({
  indexCode,
  title,
  lead,
  entityFocus,
  scopeNote,
  contractEntries,
  governanceRules,
  nextMilestoneItems,
  children,
}: SectionBlueprintProps) {
  return (
    <div className="space-y-10">
      <SectionHeader
        indexCode={indexCode}
        title={title}
        lead={lead}
        statusLabel="Milestone 1 · Placeholder Route"
      />

      <StatusNotice title={`Structural Placeholder — ${entityFocus}`}>
        {scopeNote}
      </StatusNotice>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <Surface className="p-6 sm:p-8 lg:col-span-7">
          <div className="space-y-6">
            <div>
              <p className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-ink-muted">
                Domain Contract
              </p>
              <h2 className="type-h2 mt-1.5 text-ink">{entityFocus}</h2>
            </div>

            <DefinitionList items={contractEntries} columns={2} />
          </div>
        </Surface>

        <div className="space-y-6 lg:col-span-5">
          <Surface tone="muted" className="p-6">
            <h2 className="type-h3 text-ink">Core Invariants &amp; Privacy</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-secondary">
              {governanceRules.map((rule) => (
                <li key={rule} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 bg-accent"
                  />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </Surface>

          <Surface className="p-6">
            <h2 className="type-h3 text-ink">Deferred to Next Milestones</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink-secondary">
              {nextMilestoneItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 border border-rule-strong"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Surface>
        </div>
      </div>

      {children ? <section className="space-y-4">{children}</section> : null}
    </div>
  );
}
