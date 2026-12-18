"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AlertCircle, CheckCircle2, PencilLine, X } from "lucide-react";
import { updateSelfCreditAction, type ActionSaveState } from "@/app/profile/actions";
import { buttonClasses } from "@/components/ui";
import type { CreditVisibility } from "@/modules/projects";

export interface EditCreditModalProps {
  readonly creditId: string;
  readonly projectSlug?: string;
  readonly projectTitle: string;
  readonly initialRoleTitle: string;
  readonly initialDepartment: string;
  readonly initialContributionNote: string;
  readonly initialVisibility: CreditVisibility;
  readonly isConfirmed?: boolean;
  readonly compact?: boolean;
  readonly onSaved?: () => void;
}

const INITIAL_STATE: ActionSaveState = { error: null, saved: false };

export function EditCreditModal({
  creditId,
  projectSlug = "",
  projectTitle,
  initialRoleTitle,
  initialDepartment,
  initialContributionNote,
  initialVisibility,
  isConfirmed = false,
  compact = true,
  onSaved,
}: EditCreditModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [state, formAction, isPending] = useActionState(
    updateSelfCreditAction,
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
        className={
          compact
            ? "inline-flex items-center gap-1 rounded-full border border-rule bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            : buttonClasses({ variant: "secondary", size: "sm" })
        }
      >
        <PencilLine aria-hidden="true" className="size-3 text-accent" />
        <span>Edit Credit</span>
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
        className="m-auto w-[min(34rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <div>
            <h2 id={headingId} className="font-serif text-xl text-ink">
              Edit Your Credit
            </h2>
            <p className="text-xs text-ink-secondary truncate max-w-[24rem]">
              {projectTitle} · Contributor-owned credit record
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
          <input type="hidden" name="creditId" value={creditId} />
          <input type="hidden" name="projectSlug" value={projectSlug} />

          {isConfirmed ? (
            <div className="rounded-[10px] border border-accent/35 bg-accent-tint/40 px-3.5 py-2.5 text-xs text-ink">
              Editing your contribution statement or visibility preserves independent confirmation. Changing Role Title or Department resets status to Accepted Credit until re-confirmed.
            </div>
          ) : null}

          {state.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>Credit updated in Supabase!</span>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`credit-role-${creditId}`} className="block text-xs font-semibold text-ink">
                Role title
              </label>
              <input
                id={`credit-role-${creditId}`}
                name="roleTitle"
                type="text"
                required
                minLength={2}
                maxLength={140}
                defaultValue={initialRoleTitle}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`credit-dept-${creditId}`} className="block text-xs font-semibold text-ink">
                Department
              </label>
              <input
                id={`credit-dept-${creditId}`}
                name="department"
                type="text"
                required
                minLength={2}
                maxLength={100}
                defaultValue={initialDepartment}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`credit-note-${creditId}`} className="block text-xs font-semibold text-ink">
              Contribution statement
            </label>
            <textarea
              id={`credit-note-${creditId}`}
              name="contributionNote"
              rows={3}
              maxLength={2000}
              defaultValue={initialContributionNote}
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`credit-vis-${creditId}`} className="block text-xs font-semibold text-ink">
              Visibility
            </label>
            <select
              id={`credit-vis-${creditId}`}
              name="visibility"
              defaultValue={initialVisibility}
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="public">Public (visible across WIP)</option>
              <option value="network_only">Network only (connected peers)</option>
              <option value="private">Private (only you)</option>
            </select>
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
              {isPending ? "Saving…" : "Save Credit"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
