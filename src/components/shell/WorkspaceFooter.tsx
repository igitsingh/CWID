import Link from "next/link";
import { CWID_SECTIONS } from "@/lib/navigation";

export function WorkspaceFooter() {
  return (
    <footer className="border-t border-rule bg-surface">
      <div className="mx-auto flex w-full max-w-[84rem] flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-10">
        <div className="space-y-2.5 max-w-md">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-xl font-semibold tracking-tight text-ink">
              CWID
            </span>
            <span className="text-xs font-medium text-ink-secondary">
              Creative Work &amp; Identity Database
            </span>
          </div>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Your work. Your identity. A professional network built around
            projects, contributor-owned credits, and real collaborations across
            the creative economy.
          </p>
        </div>

        <nav aria-label="Footer sections" className="flex flex-wrap gap-x-6 gap-y-2.5">
          {CWID_SECTIONS.map((section) => (
            <Link
              key={section.id}
              href={section.href}
              className="text-sm font-medium text-ink-secondary transition-colors hover:text-accent"
            >
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-rule bg-canvas/60">
        <div className="mx-auto flex w-full max-w-[84rem] flex-col gap-2 px-4 py-3.5 text-xs text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <span>Demonstration Environment · Fictional sample records</span>
          <span>Work over followers · Equal recognition for every craft</span>
        </div>
      </div>
    </footer>
  );
}
