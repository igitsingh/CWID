import Link from "next/link";
import { GlyphStamp, WipWordmark } from "@/components/ui";
import { WIP_SECTIONS } from "@/lib/navigation";

export function WorkspaceFooter() {
  return (
    <footer className="overflow-hidden rounded-[22px] border border-rule bg-surface shadow-[0_4px_20px_rgba(38,27,19,0.04)]">
      <div className="flex w-full flex-col gap-6 px-6 py-8 sm:px-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3 max-w-lg">
          <WipWordmark size="sm" showMeaning />
          <p className="text-sm leading-relaxed text-ink-secondary">
            A verified work network for film, video, and digital production—uniting{" "}
            <span className="font-display italic text-ink">
              WIP Profile, WIP Credits, WIP Slates, WIP Projects &amp; Rates, and
              WIP Opportunities.
            </span>
          </p>
        </div>

        <nav aria-label="Footer sections" className="flex flex-wrap gap-x-6 gap-y-2.5">
          {WIP_SECTIONS.map((section) => (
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
      <div className="border-t border-rule bg-canvas/70">
        <div className="flex w-full flex-col gap-2 px-6 py-3.5 text-xs text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="inline-flex items-center gap-2">
            <GlyphStamp glyph="trio" className="h-2.5" />
            <span>WIP — Work In Progress. · Verified Work Identity</span>
          </span>
          <span className="font-display italic text-ink/80">
            one verified record for every project you ship
          </span>
        </div>
      </div>
    </footer>
  );
}
