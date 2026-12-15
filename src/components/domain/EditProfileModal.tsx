"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AlertCircle, CheckCircle2, PencilLine, X } from "lucide-react";
import { updateProfileAction, type UpdateProfileState } from "@/app/profile/actions";
import { buttonClasses } from "@/components/ui";
import type { AvailabilityStatus } from "@/lib/supabase/database.types";

export interface EditProfileModalProps {
  readonly initialDisplayName: string;
  readonly initialHeadline: string;
  readonly initialStatement: string;
  readonly initialAvailability: AvailabilityStatus;
}

const INITIAL_STATE: UpdateProfileState = { error: null, saved: false };

const AVAILABILITY_OPTIONS: readonly {
  readonly value: AvailabilityStatus;
  readonly label: string;
}[] = [
  { value: "open_to_work", label: "Open to work" },
  { value: "selective", label: "Selective availability" },
  { value: "booked", label: "Booked" },
  { value: "unspecified", label: "Prefer not to display" },
];

export function EditProfileModal({
  initialDisplayName,
  initialHeadline,
  initialStatement,
  initialAvailability,
}: EditProfileModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.saved) {
      router.refresh();
      const timer = window.setTimeout(() => {
        dialogRef.current?.close();
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [state.saved, router]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-[12px] border border-white/20 bg-white/[0.06] py-2 text-xs font-medium text-[#FAF7EF] transition-colors hover:bg-white/[0.12]"
      >
        <PencilLine aria-hidden="true" className="size-3.5" />
        <span>Edit Profile</span>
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
          <h2 id={headingId} className="font-serif text-xl text-ink">
            Edit WIP Profile
          </h2>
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
              <span>Profile saved to Supabase!</span>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="edit-display-name" className="block text-xs font-semibold text-ink">
                Display name
              </label>
              <input
                id="edit-display-name"
                name="displayName"
                type="text"
                required
                minLength={2}
                defaultValue={initialDisplayName}
                className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-availability" className="block text-xs font-semibold text-ink">
                Availability
              </label>
              <select
                id="edit-availability"
                name="availability"
                defaultValue={initialAvailability}
                className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-headline" className="block text-xs font-semibold text-ink">
              Headline
            </label>
            <input
              id="edit-headline"
              name="headline"
              type="text"
              maxLength={140}
              defaultValue={initialHeadline}
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-statement" className="block text-xs font-semibold text-ink">
              Bio / Practice statement
            </label>
            <textarea
              id="edit-statement"
              name="statement"
              rows={3}
              maxLength={500}
              defaultValue={initialStatement}
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              {isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
