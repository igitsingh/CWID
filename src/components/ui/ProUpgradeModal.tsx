"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  CheckCircle2,
  CircleDollarSign,
  Crown,
  Folder,
  LayoutGrid,
  TrendingUp,
  X,
} from "lucide-react";

export interface ProUpgradeModalProps {
  readonly open: boolean;
  readonly isPro: boolean;
  readonly onClose: () => void;
  readonly onUpgradeToPro: (cycle: "monthly" | "yearly") => Promise<void>;
  readonly onSwitchToFree?: () => Promise<void>;
}

const PRO_BENEFITS = [
  {
    title: "earn more",
    icon: CircleDollarSign,
    bgClass: "bg-[#EDF2FA]",
    lines: ["apply to curated gigs", "from around the world"],
  },
  {
    title: "store more",
    icon: Folder,
    bgClass: "bg-[#FCEFF2]",
    lines: ["10 gb storage", "5,000 vault & credit items"],
  },
  {
    title: "show more",
    icon: LayoutGrid,
    bgClass: "bg-[#FDF1E6]",
    lines: ["50 live slates", "18 custom profile themes"],
  },
  {
    title: "know more",
    icon: TrendingUp,
    bgClass: "bg-[#F9F8E6]",
    lines: ["real time analytics,", "profile views & reach"],
  },
] as const;

export function ProUpgradeModal({
  open,
  isPro,
  onClose,
  onUpgradeToPro,
  onSwitchToFree,
}: ProUpgradeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [updating, setUpdating] = useState(false);
  const [justUpgraded, setJustUpgraded] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleClose() {
    setJustUpgraded(false);
    onClose();
  }

  async function handleUpgrade() {
    if (updating) return;
    setUpdating(true);
    try {
      await onUpgradeToPro(billingCycle);
      setJustUpgraded(true);
    } finally {
      setUpdating(false);
    }
  }

  async function handleSwitchFree() {
    if (!onSwitchToFree || updating) return;
    setUpdating(true);
    try {
      await onSwitchToFree();
      setJustUpgraded(false);
    } finally {
      setUpdating(false);
    }
  }

  const priceLabel = billingCycle === "monthly" ? "₹799/month" : "₹6,999/year";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={handleClose}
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
          handleClose();
        }
      }}
      className="m-auto w-[min(35.5rem,calc(100dvw-2rem))] rounded-[24px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_28px_70px_rgba(38,27,19,0.24)]"
    >
      <div className="relative p-6 sm:p-8 space-y-5">
        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close upgrade modal"
          className="absolute right-5 top-5 rounded-full p-1.5 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <X aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
        </button>

        {/* Top Editorial Headline + Served Fresh Stamp */}
        <div className="flex items-start justify-between gap-4 pr-7">
          <div>
            <h2 id={headingId} className="leading-[1.08]">
              <span className="inline-block bg-[#BFD9F5] px-1.5 py-0.5 text-[1.75rem] font-extrabold tracking-tight text-[#1E150F]">
                ready for
              </span>
              <span className="mt-1 block font-serif italic text-[1.95rem] font-normal tracking-tight text-ink">
                the full buffet?
              </span>
            </h2>
            <p className="mt-2 text-xs sm:text-[13px] text-ink-secondary">
              you&apos;ve started building something great. pro helps you take it to the next level!
            </p>
          </div>

          {/* Tilted "served fresh!" oval stamp */}
          <div
            aria-hidden="true"
            className="hidden sm:flex shrink-0 -rotate-6 items-center justify-center rounded-[999px] border-2 border-dashed border-[#C74A2B]/80 px-4 py-2.5 text-center shadow-[inset_0_0_0_1px_rgba(199,74,43,0.18)]"
          >
            <span className="font-serif italic text-sm font-semibold tracking-tight text-[#C74A2B]">
              served fresh!
            </span>
          </div>
        </div>

        {/* 2x2 Pastel Benefits Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PRO_BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-[14px] ${item.bgClass} p-4 text-[#261B13] space-y-2`}
              >
                <Icon aria-hidden="true" className="size-4.5 text-[#3B2E25]" strokeWidth={1.75} />
                <div>
                  <p className="text-[13px] font-bold text-[#1E150F]">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-snug text-[#5D5045]">
                    {item.lines[0]}
                    <br />
                    {item.lines[1]}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirmation Banner if active */}
        {justUpgraded ? (
          <div className="flex items-center gap-2 rounded-[12px] border border-positive/40 bg-positive-tint/60 px-4 py-2.5 text-xs font-medium text-ink">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
            <span>WIP Pro is now active on your account — all limits &amp; themes unlocked!</span>
          </div>
        ) : null}

        {/* Primary CTA + Footer */}
        {isPro ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-accent/25 bg-accent-tint/50 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                <Crown aria-hidden="true" className="size-4" />
                <span>WIP Pro is active on your account</span>
              </div>
              <Link
                href="/pro"
                onClick={handleClose}
                className="text-xs font-semibold text-ink underline hover:text-accent"
              >
                View Pro features
              </Link>
            </div>

            <div className="flex items-center justify-between text-xs text-ink-secondary">
              {onSwitchToFree ? (
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => void handleSwitchFree()}
                  className="underline hover:text-ink disabled:opacity-60"
                >
                  {updating ? "updating..." : "switch back to free plan"}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={handleClose}
                className="font-medium hover:text-ink"
              >
                done
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-0.5">
            <button
              type="button"
              disabled={updating}
              onClick={() => void handleUpgrade()}
              className="w-full rounded-[12px] bg-[#26160C] px-5 py-3 text-center text-xs sm:text-[13px] font-semibold text-[#FAF7EF] transition-colors hover:bg-[#3A2315] disabled:opacity-60"
            >
              {updating
                ? "activating wip pro..."
                : `become a pro member · ${priceLabel}`}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
              <p>
                cancel anytime ·{" "}
                <button
                  type="button"
                  onClick={() =>
                    setBillingCycle((prev) => (prev === "monthly" ? "yearly" : "monthly"))
                  }
                  className="underline hover:text-ink"
                >
                  {billingCycle === "monthly"
                    ? "switch to yearly, save 27%"
                    : "switch to monthly billing"}
                </button>
              </p>

              <button
                type="button"
                onClick={handleClose}
                className="hover:text-ink"
              >
                maybe later
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
