"use client";

import Link from "next/link";
import { useId, useRef } from "react";
import { Lock, X } from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { Badge } from "./Badge";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./Button";

export interface AuthActionButtonProps {
  readonly label: string;
  readonly actionTitle: string;
  readonly actionSummary: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly className?: string;
}

/**
 * Honest authentication-gate trigger using a native modal <dialog>.
 * Prevents dead buttons or fake submissions while keeping Milestone 2 free of backend auth.
 */
export function AuthActionButton({
  label,
  actionTitle,
  actionSummary,
  variant = "secondary",
  size = "md",
  className,
}: AuthActionButtonProps) {
  const { isConfigured, user, profile } = useAuthSession();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  function openModal() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }

  function closeModal() {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className={buttonClasses({ variant, size, className })}
      >
        {label}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        onClick={(event) => {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;
          if (outside) closeModal();
        }}
        className="m-auto w-[min(32rem,calc(100dvw-2rem))] rounded-[6px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_20px_50px_rgba(23,23,23,0.18)]"
      >
        <div className="border-b border-rule bg-surface-muted px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Lock aria-hidden="true" className="size-4 text-accent" strokeWidth={1.7} />
            <Badge tone="editorial">
              {user
                ? profile
                  ? `@${profile.handle}`
                  : "Onboarding Needed"
                : isConfigured
                  ? "WIP Account Required"
                  : "Authentication Setup"}
            </Badge>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close dialog"
            className="touch-target inline-flex items-center justify-center rounded-[2px] border border-rule p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <h1 id={headingId} className="type-h2 text-ink">
            {actionTitle}
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary">
            {actionSummary}
          </p>
          <div className="rounded-[6px] border border-rule bg-canvas p-4 text-xs leading-relaxed text-ink-secondary">
            {user ? (
              profile ? (
                <>
                  You are signed in as <strong className="text-ink">@{profile.handle}</strong>. Live
                  database actions for credits, messaging, and opportunity applications roll out in
                  Stage 3 and Stage 4.
                </>
              ) : (
                <>
                  Your account is authenticated, but your <strong className="text-ink">@handle</strong>{" "}
                  has not been claimed yet. Complete onboarding to activate your WIP Profile.
                </>
              )
            ) : isConfigured ? (
              <>
                Sign in or create a WIP identity to claim your handle, verify project credits, and
                collaborate across WIP.
              </>
            ) : (
              <>
                WIP is running in <strong>demonstration mode</strong> until{" "}
                <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are
                connected. You can still inspect the sign-in flow or preview the demo profile.
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {user && !profile ? (
              <Link
                href="/onboarding"
                onClick={closeModal}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Complete onboarding
              </Link>
            ) : !user ? (
              <>
                <Link
                  href="/login"
                  onClick={closeModal}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={closeModal}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  Create WIP profile
                </Link>
              </>
            ) : (
              <button
                type="button"
                autoFocus
                onClick={closeModal}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Got it
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
