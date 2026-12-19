"use client";

import { useEffect, useId, useRef } from "react";
import { Check, Crown, Lock, Palette, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { WIP_PALETTES } from "@/lib/wip-palettes";

export interface ThemeStudioDialogProps {
  readonly open: boolean;
  readonly isPro: boolean;
  readonly activePaletteId: string;
  readonly onSelectPalette: (paletteId: string) => void;
  readonly onClose: () => void;
  readonly onOpenUpgrade: () => void;
}

/**
 * Centered Theme Studio modal accessible globally from the sidebar profile riseup.
 */
export function ThemeStudioDialog({
  open,
  isPro,
  activePaletteId,
  onSelectPalette,
  onClose,
  onOpenUpgrade,
}: ThemeStudioDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onClose}
      onClick={(event) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          onClose();
        }
      }}
      className="m-auto w-[min(36rem,calc(100dvw-2rem))] rounded-[22px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
    >
      <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
        <div className="flex items-center gap-2.5">
          <Palette aria-hidden="true" className="size-4.5 text-accent" />
          <h2 id={headingId} className="font-serif text-xl text-ink">
            Theme Studio
          </h2>
          <span className="rounded-full bg-accent-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
            18 Palettes
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close theme studio"
          className="rounded-full p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="max-h-[68dvh] overflow-y-auto p-6">
        {!isPro ? (
          <div className="rounded-[16px] border border-rule bg-surface-muted/70 p-6 space-y-4 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-accent-tint text-accent">
              <Lock aria-hidden="true" className="size-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-ink">
                Unlock 18 Editorial &amp; Studio Palettes
              </h3>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-ink-secondary">
                Customize your WIP workspace and public showcase with Cinema Darkroom, Swiss
                Alabaster, Sage Linen, and 15 more curated themes on WIP Pro.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUpgrade();
                }}
                className={buttonClasses({ variant: "primary", size: "sm", className: "gap-1.5" })}
              >
                <Crown aria-hidden="true" className="size-3.5" />
                <span>Upgrade to WIP Pro</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Keep Buttercream
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {WIP_PALETTES.map((palette) => {
              const selected = palette.id === activePaletteId;
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => onSelectPalette(palette.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-[12px] border px-3.5 py-3 text-left transition-colors",
                    selected
                      ? "border-ink bg-surface-muted shadow-sm"
                      : "border-rule bg-surface hover:bg-surface-muted/70",
                  )}
                >
                  <span className="flex shrink-0 items-center -space-x-1">
                    <span
                      className="size-4.5 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.vars["--bg-canvas"] }}
                    />
                    <span
                      className="size-4.5 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.vars["--text-primary"] }}
                    />
                    <span
                      className="size-4.5 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.vars["--accent-primary"] }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink">
                      {palette.name}
                    </span>
                    <span className="block truncate text-[11px] text-ink-secondary">
                      {palette.vibe}
                    </span>
                  </span>
                  {selected ? (
                    <Check aria-hidden="true" className="size-4 shrink-0 text-accent" />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}
