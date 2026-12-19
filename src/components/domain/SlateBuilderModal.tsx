"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Layers, PencilLine, Plus, X } from "lucide-react";
import { saveSlateAction, type SlateSaveState } from "@/app/profile/actions";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import { buttonClasses } from "@/components/ui";
import type { ProfileSlateRecord } from "@/modules/people/slates";
import type { ProjectRecord } from "@/modules/projects";
import type { LiveCreditRecord } from "@/modules/projects/queries";

export interface SlateBuilderCreditOption {
  readonly credit: LiveCreditRecord;
  readonly project: ProjectRecord;
}

export interface SlateBuilderModalProps {
  readonly handle: string;
  readonly creditOptions: readonly SlateBuilderCreditOption[];
  readonly existingSlate?: ProfileSlateRecord;
  readonly compact?: boolean;
  readonly triggerLabel?: string;
  readonly triggerClassName?: string;
  readonly onSaved?: () => void;
}

const INITIAL_STATE: SlateSaveState = { error: null, saved: false };

function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function SlateBuilderModal({
  handle,
  creditOptions,
  existingSlate,
  compact = false,
  triggerLabel,
  triggerClassName,
  onSaved,
}: SlateBuilderModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [state, formAction, isPending] = useActionState(
    saveSlateAction,
    INITIAL_STATE,
  );

  const [title, setTitle] = useState(existingSlate?.title ?? "");
  const [slug, setSlug] = useState(existingSlate?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(existingSlate));

  const initialSelectedMap = new Map(
    (existingSlate?.items ?? []).map((item) => [item.creditId, item.customNote]),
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

  function openModal() {
    if (existingSlate) {
      setTitle(existingSlate.title);
      setSlug(existingSlate.slug);
      setSlugManuallyEdited(true);
    } else {
      setTitle("");
      setSlug("");
      setSlugManuallyEdited(false);
    }
    dialogRef.current?.showModal();
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className={
          triggerClassName ??
          (existingSlate
            ? compact
              ? "inline-flex items-center gap-1 rounded-full border border-rule bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              : buttonClasses({ variant: "secondary", size: "sm" })
            : "inline-flex items-center gap-1.5 rounded-full bg-[#3B2213] px-4 py-2 text-xs font-semibold text-[#FDFBF6] transition-colors hover:bg-accent")
        }
      >
        {existingSlate ? (
          <>
            <PencilLine aria-hidden="true" className="size-3 text-accent" />
            <span>{triggerLabel ?? "Edit Slate"}</span>
          </>
        ) : triggerLabel ? (
          <span>{triggerLabel}</span>
        ) : (
          <>
            <Plus aria-hidden="true" className="size-3.5" />
            <span>Build New Slate</span>
          </>
        )}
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
        className="m-auto w-[min(44rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent-tint text-accent">
              <Layers aria-hidden="true" className="size-4" />
            </span>
            <div>
              <h2 id={headingId} className="font-serif text-xl text-ink">
                {existingSlate ? "Edit WIP Slate" : "Create a Focused WIP Slate"}
              </h2>
              <p className="text-xs text-ink-secondary">
                Share only the exact credits relevant to one collaborator or brief.
              </p>
            </div>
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

        <form action={formAction} className="max-h-[82dvh] overflow-y-auto p-6 space-y-5">
          <input type="hidden" name="slateId" value={existingSlate?.id ?? ""} />
          <input type="hidden" name="isActive" value="true" />

          {state.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>WIP Slate saved!</span>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`slate-title-${existingSlate?.id ?? "new"}`} className="block text-xs font-semibold text-ink">
                Slate title
              </label>
              <input
                id={`slate-title-${existingSlate?.id ?? "new"}`}
                name="title"
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (!slugManuallyEdited) {
                    setSlug(slugifyTitle(next));
                  }
                }}
                placeholder="e.g. Feature Film Work"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`slate-focus-${existingSlate?.id ?? "new"}`} className="block text-xs font-semibold text-ink">
                Focus tag (optional)
              </label>
              <input
                id={`slate-focus-${existingSlate?.id ?? "new"}`}
                name="focusLabel"
                type="text"
                maxLength={120}
                defaultValue={existingSlate?.focusLabel ?? ""}
                placeholder="e.g. Narrative Features & Drama"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`slate-slug-${existingSlate?.id ?? "new"}`} className="block text-xs font-semibold text-ink">
                Shareable URL slug
              </label>
              <div className="flex items-center rounded-[10px] border border-rule-strong bg-canvas px-3 py-2 text-xs">
                <span className="truncate font-mono text-ink-secondary">
                  /people/{handle}/slates/
                </span>
                <input
                  id={`slate-slug-${existingSlate?.id ?? "new"}`}
                  name="slug"
                  type="text"
                  required
                  minLength={3}
                  maxLength={64}
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(slugifyTitle(e.target.value));
                  }}
                  placeholder="feature-film-work"
                  className="min-w-0 flex-1 bg-transparent font-mono text-ink focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`slate-mode-${existingSlate?.id ?? "new"}`} className="block text-xs font-semibold text-ink">
                Visibility &amp; access
              </label>
              <select
                id={`slate-mode-${existingSlate?.id ?? "new"}`}
                name="shareMode"
                defaultValue={existingSlate?.shareMode ?? "unlisted"}
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="unlisted">Unlisted link only (hidden from main profile)</option>
                <option value="public">Public (listed on profile + share link)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`slate-pitch-${existingSlate?.id ?? "new"}`} className="block text-xs font-semibold text-ink">
              Personal pitch note (optional)
            </label>
            <textarea
              id={`slate-pitch-${existingSlate?.id ?? "new"}`}
              name="pitchNote"
              rows={2}
              maxLength={1200}
              defaultValue={existingSlate?.pitchNote ?? ""}
              placeholder="A brief note for the producer or collaborator — e.g. Sharing only my narrative editorial credits relevant to your upcoming feature."
              className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <p className="text-xs font-semibold text-ink">
                Select credits to include in this Slate ({creditOptions.length} available)
              </p>
              <span className="text-[11px] text-ink-secondary">
                Verification badges remain unchanged
              </span>
            </div>

            {creditOptions.length === 0 ? (
              <div className="rounded-[12px] border border-rule bg-surface-muted p-4 text-xs text-ink-secondary">
                Add a project or connect IMDb credits first so you can pick them into a Slate.
              </div>
            ) : (
              <div className="max-h-60 divide-y divide-rule overflow-y-auto rounded-[12px] border border-rule bg-canvas">
                {creditOptions.map(({ credit, project }) => {
                  const defaultChecked = initialSelectedMap.has(credit.id);
                  const existingNote = initialSelectedMap.get(credit.id) ?? "";
                  const value = `${credit.id}::${project.id}`;
                  return (
                    <label
                      key={credit.id}
                      className="flex cursor-pointer items-start gap-3 p-3 transition-colors hover:bg-surface-muted/60"
                    >
                      <input
                        type="checkbox"
                        name="selectedCredit"
                        value={value}
                        defaultChecked={defaultChecked}
                        className="mt-1 size-4 rounded border-rule-strong accent-accent"
                      />
                      <Image
                        src={project.artworkUrl}
                        alt={project.title}
                        width={96}
                        height={54}
                        unoptimized
                        className="w-16 h-auto shrink-0 rounded-[4px] border border-rule bg-surface"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-ink">
                            {project.title}
                          </p>
                          <span className="font-mono text-[10px] text-ink-secondary">
                            {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-accent">
                          {credit.roleTitle}
                        </p>
                        <input
                          type="text"
                          name={`note_${credit.id}`}
                          defaultValue={existingNote}
                          placeholder="Optional slate-specific note (defaults to your credit statement)"
                          className="w-full rounded-[6px] border border-rule bg-surface px-2.5 py-1 text-[11px] text-ink placeholder:text-ink-secondary/80 focus:border-accent focus:outline-none"
                        />
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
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
              disabled={isPending || creditOptions.length === 0}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              {isPending
                ? "Saving Slate…"
                : existingSlate
                  ? "Save Slate"
                  : "Publish WIP Slate"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
