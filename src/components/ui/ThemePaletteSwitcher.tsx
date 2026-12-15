"use client";

import { useEffect, useState } from "react";
import { Palette, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface WipPalette {
  readonly id: string;
  readonly name: string;
  readonly vibe: string;
  readonly vars: {
    readonly "--bg-canvas": string;
    readonly "--bg-surface": string;
    readonly "--bg-surface-muted": string;
    readonly "--bg-surface-hover": string;
    readonly "--text-primary": string;
    readonly "--text-secondary": string;
    readonly "--text-muted": string;
    readonly "--border-subtle": string;
    readonly "--border-strong": string;
    readonly "--accent-primary": string;
    readonly "--accent-hover": string;
    readonly "--accent-tint": string;
  };
}

export const WIP_PALETTES: readonly WipPalette[] = [
  {
    id: "buttercream",
    name: "Buttercream & Espresso",
    vibe: "Current · Warm editorial",
    vars: {
      "--bg-canvas": "#FAF7EF",
      "--bg-surface": "#FDFBF6",
      "--bg-surface-muted": "#F3EDE0",
      "--bg-surface-hover": "#EDE5D4",
      "--text-primary": "#261B13",
      "--text-secondary": "#66584C",
      "--text-muted": "#928374",
      "--border-subtle": "#E6DFD1",
      "--border-strong": "#CFC4B0",
      "--accent-primary": "#B64A35",
      "--accent-hover": "#9D3C29",
      "--accent-tint": "#F5E5DF",
    },
  },
  {
    id: "alabaster-cobalt",
    name: "Alabaster & Cobalt",
    vibe: "Swiss archive · Clean cinema",
    vars: {
      "--bg-canvas": "#F4F6F9",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#E9EEF5",
      "--bg-surface-hover": "#DCE4F0",
      "--text-primary": "#111827",
      "--text-secondary": "#4B5563",
      "--text-muted": "#6B7280",
      "--border-subtle": "#DDE3EC",
      "--border-strong": "#B8C4D6",
      "--accent-primary": "#1D4ED8",
      "--accent-hover": "#1E40AF",
      "--accent-tint": "#E8EFFD",
    },
  },
  {
    id: "sage-forest",
    name: "Sage Linen & Forest",
    vibe: "Kinfolk · Craft & studio",
    vars: {
      "--bg-canvas": "#F2F4EF",
      "--bg-surface": "#FAFBF8",
      "--bg-surface-muted": "#E5EAE0",
      "--bg-surface-hover": "#D9E0D2",
      "--text-primary": "#18241C",
      "--text-secondary": "#4C5E52",
      "--text-muted": "#728478",
      "--border-subtle": "#D6DDD0",
      "--border-strong": "#B4C0AC",
      "--accent-primary": "#2D6A4F",
      "--accent-hover": "#1B4332",
      "--accent-tint": "#E3EFE8",
    },
  },
  {
    id: "darkroom-amber",
    name: "Cinema Darkroom & Amber",
    vibe: "Post house · Grading suite",
    vars: {
      "--bg-canvas": "#141312",
      "--bg-surface": "#1E1C1A",
      "--bg-surface-muted": "#292623",
      "--bg-surface-hover": "#35302C",
      "--text-primary": "#F4EFE6",
      "--text-secondary": "#B9B0A4",
      "--text-muted": "#8A8176",
      "--border-subtle": "#2E2A26",
      "--border-strong": "#4A433D",
      "--accent-primary": "#E07A5F",
      "--accent-hover": "#EA9077",
      "--accent-tint": "#33221D",
    },
  },
  {
    id: "obsidian-lime",
    name: "Obsidian & Acid Lime",
    vibe: "Modern Gen-Z · Bold studio",
    vars: {
      "--bg-canvas": "#0E0F12",
      "--bg-surface": "#16181D",
      "--bg-surface-muted": "#20232B",
      "--bg-surface-hover": "#2A2E39",
      "--text-primary": "#F5F6F8",
      "--text-secondary": "#A9B0BE",
      "--text-muted": "#747B89",
      "--border-subtle": "#262A34",
      "--border-strong": "#3C4252",
      "--accent-primary": "#84CC16",
      "--accent-hover": "#A3E635",
      "--accent-tint": "#1F2B14",
    },
  },
  {
    id: "clay-oxblood",
    name: "Blush Clay & Oxblood",
    vibe: "Gallery · Luxury campaign",
    vars: {
      "--bg-canvas": "#F8F3F1",
      "--bg-surface": "#FFFDFC",
      "--bg-surface-muted": "#EFE5E2",
      "--bg-surface-hover": "#E6D7D3",
      "--text-primary": "#261719",
      "--text-secondary": "#664C50",
      "--text-muted": "#92767B",
      "--border-subtle": "#E5D8D5",
      "--border-strong": "#CBB6B1",
      "--accent-primary": "#8C2D3B",
      "--accent-hover": "#70212D",
      "--accent-tint": "#F4E3E6",
    },
  },
];

const STORAGE_KEY = "wip_preview_palette";

function applyPalette(palette: WipPalette) {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(palette.vars)) {
    root.style.setProperty(key, value);
  }
}

export function ThemePaletteSwitcher() {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState("buttercream");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    const found = WIP_PALETTES.find((p) => p.id === saved);
    if (found) {
      setActiveId(found.id);
      applyPalette(found);
    }
  }, []);

  function selectPalette(palette: WipPalette) {
    setActiveId(palette.id);
    applyPalette(palette);
    window.localStorage.setItem(STORAGE_KEY, palette.id);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open ? (
        <div className="mb-2 w-72 rounded-[16px] border border-rule-strong bg-surface p-3 shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
          <div className="flex items-center justify-between border-b border-rule pb-2 mb-2.5">
            <span className="text-xs font-semibold text-ink">
              WIP Color Combinations
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close color switcher"
              className="rounded-full p-1 text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            {WIP_PALETTES.map((palette) => {
              const selected = palette.id === activeId;
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => selectPalette(palette)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left transition-colors",
                    selected
                      ? "border-ink bg-surface-muted"
                      : "border-transparent hover:bg-surface-muted/70",
                  )}
                >
                  <span className="flex shrink-0 items-center -space-x-1">
                    <span
                      className="size-4 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.vars["--bg-canvas"] }}
                    />
                    <span
                      className="size-4 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.vars["--text-primary"] }}
                    />
                    <span
                      className="size-4 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.vars["--accent-primary"] }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink">
                      {palette.name}
                    </span>
                    <span className="block truncate text-[10px] text-ink-secondary">
                      {palette.vibe}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-rule-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink shadow-[0_8px_24px_rgba(0,0,0,0.14)] transition-transform hover:scale-[1.02]"
      >
        <Palette aria-hidden="true" className="size-3.5 text-accent" />
        <span>try colors</span>
      </button>
    </div>
  );
}
