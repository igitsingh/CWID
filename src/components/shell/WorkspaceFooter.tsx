import Link from "next/link";
import { CWID_SECTIONS } from "@/lib/navigation";

/**
 * Restrained institutional footer summarizing CWID's core proposition
 * and linking to the eight architectural sections.
 */
export function WorkspaceFooter() {
  return (
    <footer className="border-t border-rule bg-surface">
      <div className="mx-auto flex w-full max-w-[82rem] flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-10">
        <div className="space-y-2 max-w-md">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-lg font-semibold tracking-tight text-ink">
              CWID
            </span>
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-muted">
              Creative Work &amp; Identity Database
            </span>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Your work. Your identity. A professional network built around
            verifiable creative collaboration, contributor-owned credits, and
            individual privacy control.
          </p>
        </div>

        <nav aria-label="Footer sections" className="flex flex-wrap gap-x-5 gap-y-2">
          {CWID_SECTIONS.map((section) => (
            <Link
              key={section.id}
              href={section.href}
              className="text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
            >
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-rule">
        <div className="mx-auto flex w-full max-w-[82rem] flex-col gap-2 px-4 py-3 text-[0.75rem] text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <span>Milestone 2 · Product Prototype (Demonstration Environment)</span>
          <span>Work over followers · Equal recognition for every craft</span>
        </div>
      </div>
    </footer>
  );
}
