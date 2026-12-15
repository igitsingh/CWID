import { GlyphStamp, WipWordmark } from "@/components/ui";

export default function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-4 px-6"
    >
      <WipWordmark size="lg" />
      <div className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-ink-secondary">
        <GlyphStamp glyph="trio" className="h-2.5 animate-pulse" />
        <span>Work In Progress · Loading</span>
      </div>
    </div>
  );
}
