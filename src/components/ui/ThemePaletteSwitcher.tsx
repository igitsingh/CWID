"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Crown, Lock, Palette, X } from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { buttonClasses } from "@/components/ui/Button";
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
  {
    id: "sand-teal",
    name: "Warm Sand & Deep Teal",
    vibe: "Documentary · Coastal unit",
    vars: {
      "--bg-canvas": "#F5EFE6",
      "--bg-surface": "#FCF9F4",
      "--bg-surface-muted": "#EAE1D3",
      "--bg-surface-hover": "#DED2BF",
      "--text-primary": "#132A2E",
      "--text-secondary": "#465E63",
      "--text-muted": "#72888C",
      "--border-subtle": "#DDD3C4",
      "--border-strong": "#BFB29F",
      "--accent-primary": "#0F766E",
      "--accent-hover": "#115E59",
      "--accent-tint": "#E1F2EF",
    },
  },
  {
    id: "paper-vermilion",
    name: "Newsprint & Vermilion",
    vibe: "Editorial magazine · Print",
    vars: {
      "--bg-canvas": "#FBF9F5",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#F0ECE4",
      "--bg-surface-hover": "#E5DFD3",
      "--text-primary": "#141414",
      "--text-secondary": "#525252",
      "--text-muted": "#7A7A7A",
      "--border-subtle": "#E4DFD5",
      "--border-strong": "#C7C0B3",
      "--accent-primary": "#D92D20",
      "--accent-hover": "#B42318",
      "--accent-tint": "#FCEAE8",
    },
  },
  {
    id: "mist-plum",
    name: "Lavender Mist & Plum",
    vibe: "Motion · Gen-Z creative",
    vars: {
      "--bg-canvas": "#F5F3F8",
      "--bg-surface": "#FCFBFE",
      "--bg-surface-muted": "#EAE5F2",
      "--bg-surface-hover": "#DDD5EA",
      "--text-primary": "#1E1629",
      "--text-secondary": "#564A66",
      "--text-muted": "#827594",
      "--border-subtle": "#DFD8EA",
      "--border-strong": "#C3B7D6",
      "--accent-primary": "#6D28D9",
      "--accent-hover": "#5B21B6",
      "--accent-tint": "#EDE9FE",
    },
  },
  {
    id: "midnight-gold",
    name: "Midnight Navy & Gold",
    vibe: "Festival · Production house",
    vars: {
      "--bg-canvas": "#0F172A",
      "--bg-surface": "#17223B",
      "--bg-surface-muted": "#1E2C4D",
      "--bg-surface-hover": "#273861",
      "--text-primary": "#F8FAFC",
      "--text-secondary": "#CBD5E1",
      "--text-muted": "#94A3B8",
      "--border-subtle": "#263556",
      "--border-strong": "#3B4F7A",
      "--accent-primary": "#D97706",
      "--accent-hover": "#F59E0B",
      "--accent-tint": "#2E2414",
    },
  },
  {
    id: "charcoal-coral",
    name: "Charcoal & Electric Coral",
    vibe: "Video platform · Night edit",
    vars: {
      "--bg-canvas": "#161618",
      "--bg-surface": "#202024",
      "--bg-surface-muted": "#2B2B30",
      "--bg-surface-hover": "#36363D",
      "--text-primary": "#F4F4F5",
      "--text-secondary": "#B4B4BC",
      "--text-muted": "#82828C",
      "--border-subtle": "#2E2E34",
      "--border-strong": "#484852",
      "--accent-primary": "#F43F5E",
      "--accent-hover": "#FB7185",
      "--accent-tint": "#331820",
    },
  },
  {
    id: "monochrome-ink",
    name: "Monochrome Gallery",
    vibe: "Pure Swiss · High contrast",
    vars: {
      "--bg-canvas": "#F7F7F7",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#EBEBEB",
      "--bg-surface-hover": "#DFDFDF",
      "--text-primary": "#0A0A0A",
      "--text-secondary": "#525252",
      "--text-muted": "#737373",
      "--border-subtle": "#E2E2E2",
      "--border-strong": "#BDBDBD",
      "--accent-primary": "#171717",
      "--accent-hover": "#000000",
      "--accent-tint": "#EBEBEB",
    },
  },
  {
    id: "tangerine-cream",
    name: "Electric Tangerine & Cream",
    vibe: "Modern · Energetic studio",
    vars: {
      "--bg-canvas": "#FFF7F0",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#FFEAD9",
      "--bg-surface-hover": "#FFD9BC",
      "--text-primary": "#1E140E",
      "--text-secondary": "#614738",
      "--text-muted": "#8F705E",
      "--border-subtle": "#F5D9C4",
      "--border-strong": "#E6B896",
      "--accent-primary": "#EA580C",
      "--accent-hover": "#C2410C",
      "--accent-tint": "#FFEDD5",
    },
  },
  {
    id: "mint-pine",
    name: "Mint Pop & Deep Pine",
    vibe: "Fresh · Modern agency",
    vars: {
      "--bg-canvas": "#ECFDF5",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#D1FAE5",
      "--bg-surface-hover": "#A7F3D0",
      "--text-primary": "#062C22",
      "--text-secondary": "#285E4E",
      "--text-muted": "#518576",
      "--border-subtle": "#BBEAD5",
      "--border-strong": "#86D4B2",
      "--accent-primary": "#059669",
      "--accent-hover": "#047857",
      "--accent-tint": "#D1FAE5",
    },
  },
  {
    id: "sky-midnight",
    name: "Sky Cyan & Midnight",
    vibe: "Crisp · Digital & motion",
    vars: {
      "--bg-canvas": "#F0F9FF",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#E0F2FE",
      "--bg-surface-hover": "#BAE6FD",
      "--text-primary": "#0B2530",
      "--text-secondary": "#375B6B",
      "--text-muted": "#628696",
      "--border-subtle": "#CBE6F5",
      "--border-strong": "#96CCE8",
      "--accent-primary": "#0284C7",
      "--accent-hover": "#0369A1",
      "--accent-tint": "#E0F2FE",
    },
  },
  {
    id: "sunburst-indigo",
    name: "Sunburst Butter & Indigo",
    vibe: "Playful · Editorial zine",
    vars: {
      "--bg-canvas": "#FEFCE8",
      "--bg-surface": "#FFFFFF",
      "--bg-surface-muted": "#FEF08A",
      "--bg-surface-hover": "#FDE047",
      "--text-primary": "#1E1B4B",
      "--text-secondary": "#4338CA",
      "--text-muted": "#6366F1",
      "--border-subtle": "#F5E69C",
      "--border-strong": "#E5CE6B",
      "--accent-primary": "#4F46E5",
      "--accent-hover": "#4338CA",
      "--accent-tint": "#E0E7FF",
    },
  },
  {
    id: "cyber-violet",
    name: "Deep Violet & Neon Pink",
    vibe: "Night mode · Creator club",
    vars: {
      "--bg-canvas": "#130B24",
      "--bg-surface": "#1D1236",
      "--bg-surface-muted": "#291A4A",
      "--bg-surface-hover": "#36235E",
      "--text-primary": "#F5F3FF",
      "--text-secondary": "#C4B5FD",
      "--text-muted": "#8B5CF6",
      "--border-subtle": "#322159",
      "--border-strong": "#4C3582",
      "--accent-primary": "#EC4899",
      "--accent-hover": "#F472B6",
      "--accent-tint": "#3B1739",
    },
  },
  {
    id: "teal-cyan-dark",
    name: "Deep Teal & Electric Cyan",
    vibe: "Bold dark · Post & VFX",
    vars: {
      "--bg-canvas": "#071E22",
      "--bg-surface": "#0E2D33",
      "--bg-surface-muted": "#163D45",
      "--bg-surface-hover": "#1F4E58",
      "--text-primary": "#ECFEFF",
      "--text-secondary": "#A5F3FC",
      "--text-muted": "#67E8F9",
      "--border-subtle": "#1B464F",
      "--border-strong": "#2A6875",
      "--accent-primary": "#06B6D4",
      "--accent-hover": "#22D3EE",
      "--accent-tint": "#123A42",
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
  const { isPro } = useAuthSession();
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState(() => {
    if (typeof window === "undefined") return "buttercream";
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return WIP_PALETTES.some((p) => p.id === saved) && saved ? saved : "buttercream";
  });

  useEffect(() => {
    const found = WIP_PALETTES.find((p) => p.id === activeId);
    if (found) {
      applyPalette(found);
    }
  }, [activeId]);

  function selectPalette(palette: WipPalette) {
    setActiveId(palette.id);
    applyPalette(palette);
    window.localStorage.setItem(STORAGE_KEY, palette.id);
  }

  return (
    <div className="relative">
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-[16px] border border-rule-strong bg-surface p-3 shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
          <div className="flex items-center justify-between border-b border-rule pb-2 mb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink">
                Profile Theme
              </span>
              <span className="rounded-full bg-accent-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
                Pro
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close theme picker"
              className="rounded-full p-1 text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>

          <div className="max-h-[60dvh] overflow-y-auto space-y-1.5 pr-1">
            {!isPro ? (
              <div className="rounded-[12px] border border-rule bg-surface-muted p-3 space-y-2.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <Lock aria-hidden="true" className="size-3.5 text-accent" />
                  <span>WIP Pro Feature</span>
                </div>
                <p className="text-ink-secondary leading-relaxed">
                  Custom profile themes are available on <strong>WIP Pro</strong>. Upgrade your
                  account to unlock all 18 editorial &amp; studio color palettes.
                </p>
                <Link
                  href="/pro"
                  onClick={() => setOpen(false)}
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "w-full justify-center gap-1.5",
                  })}
                >
                  <Crown aria-hidden="true" className="size-3.5" />
                  <span>See WIP Pro benefits</span>
                </Link>
              </div>
            ) : (
              WIP_PALETTES.map((palette) => {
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
              })
            )}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
      >
        <Palette aria-hidden="true" className="size-3.5 text-accent" />
        <span>change theme</span>
      </button>
    </div>
  );
}
