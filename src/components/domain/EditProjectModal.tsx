"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AlertCircle, CheckCircle2, PencilLine, X } from "lucide-react";
import { updateProjectAction, type ActionSaveState } from "@/app/profile/actions";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import { buttonClasses } from "@/components/ui";
import type { ProjectMedium, ProjectReleaseStatus } from "@/modules/projects";

export interface EditProjectModalProps {
  readonly projectId: string;
  readonly projectSlug: string;
  readonly initialTitle: string;
  readonly initialMedium: ProjectMedium;
  readonly initialReleaseYear: number;
  readonly initialReleaseStatus: ProjectReleaseStatus;
  readonly initialVisibility?: "public" | "unlisted" | "confidential";
  readonly initialLogline: string;
  readonly initialDescription: string;
  readonly initialRuntimeOrFormat: string;
  readonly initialLinkLabel?: string;
  readonly initialLinkUrl?: string;
  readonly compact?: boolean;
  readonly onSaved?: () => void;
}

const INITIAL_STATE: ActionSaveState = { error: null, saved: false };

const RELEASE_STATUS_OPTIONS: readonly {
  readonly value: ProjectReleaseStatus;
  readonly label: string;
}[] = [
  { value: "in_production", label: "In Production" },
  { value: "post_production", label: "Post Production" },
  { value: "released", label: "Released" },
  { value: "archived", label: "Archived" },
];

export function EditProjectModal({
  projectId,
  projectSlug,
  initialTitle,
  initialMedium,
  initialReleaseYear,
  initialReleaseStatus,
  initialVisibility = "public",
  initialLogline,
  initialDescription,
  initialRuntimeOrFormat,
  initialLinkLabel = "Watch / Reference",
  initialLinkUrl = "",
  compact = false,
  onSaved,
}: EditProjectModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [state, formAction, isPending] = useActionState(
    updateProjectAction,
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
            ? "inline-flex items-center gap-1 rounded-full border border-rule bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            : buttonClasses({ variant: "secondary", size: "sm" })
        }
      >
        <PencilLine aria-hidden="true" className="size-3.5 text-accent" />
        <span>Edit Project</span>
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
        className="m-auto w-[min(40rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <div>
            <h2 id={headingId} className="font-serif text-xl text-ink">
              Edit Project Details
            </h2>
            <p className="text-xs text-ink-secondary">
              Updates canonical project title, headline/logline, description, format, and links.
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

        <form action={formAction} className="max-h-[80dvh] overflow-y-auto p-6 space-y-4">
          <input type="hidden" name="projectId" value={projectId} />
          <input type="hidden" name="projectSlug" value={projectSlug} />

          {state.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>Project details saved to Supabase!</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor={`edit-title-${projectId}`} className="block text-xs font-semibold text-ink">
              Project title
            </label>
            <input
              id={`edit-title-${projectId}`}
              name="title"
              type="text"
              required
              minLength={1}
              maxLength={200}
              defaultValue={initialTitle}
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`edit-logline-${projectId}`} className="block text-xs font-semibold text-ink">
              Headline / Logline
            </label>
            <textarea
              id={`edit-logline-${projectId}`}
              name="logline"
              rows={2}
              maxLength={500}
              defaultValue={initialLogline}
              placeholder="Primary one-sentence summary shown below the title"
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`edit-desc-${projectId}`} className="block text-xs font-semibold text-ink">
              Subheadline / Detailed overview
            </label>
            <textarea
              id={`edit-desc-${projectId}`}
              name="description"
              rows={3}
              maxLength={5000}
              defaultValue={initialDescription}
              placeholder="Production context, campaign scope, or crew notes"
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`edit-medium-${projectId}`} className="block text-xs font-semibold text-ink">
                Medium / Category
              </label>
              <select
                id={`edit-medium-${projectId}`}
                name="medium"
                defaultValue={initialMedium}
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
              <label htmlFor={`edit-year-${projectId}`} className="block text-xs font-semibold text-ink">
                Release year
              </label>
              <input
                id={`edit-year-${projectId}`}
                name="releaseYear"
                type="number"
                required
                min={1900}
                max={2100}
                defaultValue={initialReleaseYear}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor={`edit-status-${projectId}`} className="block text-xs font-semibold text-ink">
                Release status
              </label>
              <select
                id={`edit-status-${projectId}`}
                name="releaseStatus"
                defaultValue={initialReleaseStatus}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {RELEASE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`edit-vis-${projectId}`} className="block text-xs font-semibold text-ink">
                Visibility
              </label>
              <select
                id={`edit-vis-${projectId}`}
                name="visibility"
                defaultValue={initialVisibility}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="confidential">Confidential</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`edit-format-${projectId}`} className="block text-xs font-semibold text-ink">
                Format / Subtitle tag
              </label>
              <input
                id={`edit-format-${projectId}`}
                name="runtimeOrFormat"
                type="text"
                maxLength={120}
                defaultValue={initialRuntimeOrFormat}
                placeholder="e.g. Brand Film · 16:9"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`edit-link-label-${projectId}`} className="block text-xs font-semibold text-ink">
                Link label
              </label>
              <input
                id={`edit-link-label-${projectId}`}
                name="externalLabel"
                type="text"
                maxLength={80}
                defaultValue={initialLinkLabel}
                placeholder="e.g. IFFM 365 Streaming Premiere"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`edit-link-url-${projectId}`} className="block text-xs font-semibold text-ink">
                External URL (optional)
              </label>
              <input
                id={`edit-link-url-${projectId}`}
                name="externalUrl"
                type="url"
                defaultValue={initialLinkUrl}
                placeholder="https://…"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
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
              {isPending ? "Saving…" : "Save Project Changes"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
