"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AlertCircle, CheckCircle2, Plus, X } from "lucide-react";
import {
  createProjectWithCreditAction,
  type CreateProjectCreditState,
} from "@/app/profile/actions";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import { buttonClasses } from "@/components/ui";

const INITIAL_STATE: CreateProjectCreditState = { error: null, saved: false };

export function AddProjectCreditModal({ onSaved }: { readonly onSaved?: () => void }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [state, formAction, isPending] = useActionState(
    createProjectWithCreditAction,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.saved) {
      onSaved?.();
      router.refresh();
      const timer = window.setTimeout(() => {
        dialogRef.current?.close();
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [onSaved, router, state.saved]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
      >
        <Plus aria-hidden="true" className="size-3.5 text-accent" />
        <span>Add Project</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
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
            dialog.close();
          }
        }}
        className="m-auto w-[min(36rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <div>
            <h2 id={headingId} className="font-serif text-xl text-ink">
              Publish Project &amp; WIP Credit
            </h2>
            <p className="text-xs text-ink-secondary">
              Creates a canonical WIP Project and your contributor-owned credit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <form action={formAction} className="p-6 space-y-4">
          {state.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>Project &amp; credit saved to Supabase!</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="proj-title" className="block text-xs font-semibold text-ink">
              Project title
            </label>
            <input
              id="proj-title"
              name="title"
              type="text"
              required
              minLength={2}
              maxLength={180}
              placeholder="e.g. An Alien's Guide to New India"
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="proj-medium" className="block text-xs font-semibold text-ink">
                Medium
              </label>
              <select
                id="proj-medium"
                name="medium"
                defaultValue="brand_film"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {Object.entries(PROJECT_MEDIUM_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-year" className="block text-xs font-semibold text-ink">
                Release year
              </label>
              <input
                id="proj-year"
                name="releaseYear"
                type="number"
                required
                min={1950}
                max={2100}
                defaultValue={new Date().getFullYear()}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="credit-role" className="block text-xs font-semibold text-ink">
                Your credit role
              </label>
              <input
                id="credit-role"
                name="roleTitle"
                type="text"
                required
                minLength={2}
                maxLength={140}
                placeholder="e.g. Editor"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="credit-dept" className="block text-xs font-semibold text-ink">
                Department
              </label>
              <input
                id="credit-dept"
                name="department"
                type="text"
                required
                minLength={2}
                maxLength={100}
                defaultValue="Editorial"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-logline" className="block text-xs font-semibold text-ink">
              Project logline
            </label>
            <input
              id="proj-logline"
              name="logline"
              type="text"
              maxLength={400}
              placeholder="Concise one-line overview of the project"
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="credit-note" className="block text-xs font-semibold text-ink">
              Your contribution note
            </label>
            <textarea
              id="credit-note"
              name="contributionNote"
              rows={2}
              maxLength={2000}
              placeholder="Describe what you delivered on this project…"
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-link" className="block text-xs font-semibold text-ink">
              Reference / Watch URL (optional)
            </label>
            <input
              id="proj-link"
              name="externalUrl"
              type="url"
              placeholder="https://…"
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-rule pt-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={buttonClasses({ variant: "ghost", size: "sm" })}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              {isPending ? "Publishing…" : "Publish Project & Credit"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
