import { cn } from "@/lib/cn";
import { FLEGREI_WIP_PATHS } from "./WipWordmark";

export interface GlyphStampProps {
  readonly glyph?: "w" | "i" | "p" | "trio";
  readonly className?: string;
}

/**
 * Miniature solid geometric stamp derived directly from the Flegrei WIP glyphs:
 * - w: twin-peak crown notch
 * - i: solid monolith pillar
 * - p: counterless semicircular arch
 * - trio: all three glyphs in warm brand cadence
 */
export function GlyphStamp({ glyph = "trio", className }: GlyphStampProps) {
  if (glyph === "w") {
    return (
      <svg
        viewBox="0 0 123 105"
        aria-hidden="true"
        className={cn("h-3 w-auto shrink-0 fill-current", className)}
      >
        <path d={FLEGREI_WIP_PATHS.w} />
      </svg>
    );
  }

  if (glyph === "i") {
    return (
      <svg
        viewBox="0 0 35 101"
        aria-hidden="true"
        className={cn("h-3 w-auto shrink-0 fill-current", className)}
      >
        <path d="M0 0 H35 V101 H0 Z" />
      </svg>
    );
  }

  if (glyph === "p") {
    return (
      <svg
        viewBox="0 0 79 101"
        aria-hidden="true"
        className={cn("h-3 w-auto shrink-0 fill-current", className)}
      >
        <path d="M0 0 H42 C66 0 79 14 79 36 C79 56 64 70 34 71 V101 H0 Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 270 105"
      aria-hidden="true"
      className={cn("h-3 w-auto shrink-0", className)}
    >
      <path d={FLEGREI_WIP_PATHS.w} className="fill-ink" />
      <path d={FLEGREI_WIP_PATHS.i} className="fill-rule-strong" />
      <path d={FLEGREI_WIP_PATHS.p} className="fill-accent" />
    </svg>
  );
}

/**
 * Editorial section divider anchored by geometric Flegrei W · I · P block rhythm.
 */
export function GlyphDivider({ className }: { readonly className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex items-center gap-4 py-1", className)}
    >
      <GlyphStamp glyph="trio" className="h-3.5" />
      <div className="h-px flex-1 bg-rule" />
      <div className="flex items-center gap-1.5 text-rule-strong">
        <GlyphStamp glyph="w" className="h-2.5" />
        <GlyphStamp glyph="i" className="h-2.5" />
        <GlyphStamp glyph="p" className="h-2.5 text-accent/70" />
      </div>
    </div>
  );
}

/**
 * Large architectural ruler-and-compass glyph composition for hero & poster cards.
 */
export function GlyphPosterArt({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 320 140"
      aria-hidden="true"
      className={cn("select-none", className)}
    >
      {/* Subtle ruler-and-compass drafting guides */}
      <line x1="0" y1="20" x2="320" y2="20" stroke="#E9E2D3" strokeWidth="1" />
      <line x1="0" y1="121" x2="320" y2="121" stroke="#E9E2D3" strokeWidth="1" />
      <circle cx="252" cy="56" r="52" fill="none" stroke="#E9E2D3" strokeWidth="1" />

      {/* Exact Flegrei W, I, P geometric monoliths */}
      <g transform="translate(24, 20)">
        <path d={FLEGREI_WIP_PATHS.w} fill="#261B13" />
        <path d={FLEGREI_WIP_PATHS.i} fill="#E9E2D3" />
        <path d={FLEGREI_WIP_PATHS.p} fill="#B64A35" />
      </g>
    </svg>
  );
}
