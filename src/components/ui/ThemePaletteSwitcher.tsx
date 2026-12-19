"use client";

import { useState } from "react";
import { Crown, Lock, Palette, X } from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { WIP_PALETTES, type WipPalette } from "@/lib/wip-palettes";

export { WIP_PALETTES, type WipPalette };

export function ThemePaletteSwitcher() {
  const { isPro, activePaletteId, selectPalette, openUpgradeModal } = useAuthSession();
  const [open, setOpen] = useState(false);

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
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openUpgradeModal();
                  }}
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "w-full justify-center gap-1.5",
                  })}
                >
                  <Crown aria-hidden="true" className="size-3.5" />
                  <span>Upgrade to WIP Pro</span>
                </button>
              </div>
            ) : (
              WIP_PALETTES.map((palette) => {
                const selected = palette.id === activePaletteId;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => selectPalette(palette.id)}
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
