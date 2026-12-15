import Link from "next/link";
import { buttonClasses, GlyphPosterArt, Surface, WipWordmark } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-4 py-16">
      <Surface className="max-w-lg w-full overflow-hidden rounded-[20px] p-8 sm:p-10 space-y-5 relative">
        <div className="flex items-center justify-between gap-4">
          <WipWordmark size="md" showMeaning />
        </div>
        <GlyphPosterArt className="w-44 opacity-80" />
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">
            404 · Record Not Found
          </p>
          <h1 className="type-h2 text-ink">
            This page or creative record does not exist.
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary">
            The profile, project, organisation, or route you requested may have
            moved or is not publicly listed on WIP.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/" className={buttonClasses({ variant: "primary" })}>
            Return to WIP Home
          </Link>
          <Link href="/search" className={buttonClasses({ variant: "secondary" })}>
            Search WIP
          </Link>
        </div>
      </Surface>
    </div>
  );
}
