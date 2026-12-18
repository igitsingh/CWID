"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AlertCircle, CheckCircle2, Plus, X } from "lucide-react";
import {
  proposeProjectCreditAction,
  type ActionSaveState,
} from "@/app/profile/actions";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { EditCreditModal } from "@/components/domain/EditCreditModal";
import { EditProjectModal } from "@/components/domain/EditProjectModal";
import { AuthActionButton, buttonClasses } from "@/components/ui";
import type { CreditVisibility, ProjectMedium, ProjectReleaseStatus } from "@/modules/projects";

export interface ProjectHeroManagementControlsProps {
  readonly isDemo: boolean;
  readonly projectId: string;
  readonly projectSlug: string;
  readonly createdBy?: string;
  readonly title: string;
  readonly medium: ProjectMedium;
  readonly releaseYear: number;
  readonly releaseStatus: ProjectReleaseStatus;
  readonly visibility?: "public" | "unlisted" | "confidential";
  readonly logline: string;
  readonly description: string;
  readonly runtimeOrFormat: string;
  readonly primaryLinkLabel?: string;
  readonly primaryLinkUrl?: string;
}

const INITIAL_STATE: ActionSaveState = { error: null, saved: false };

function ProposeCreditModal({
  projectId,
  projectSlug,
  mode,
}: {
  readonly projectId: string;
  readonly projectSlug: string;
  readonly mode: "manager" | "claim";
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [state, formAction, isPending] = useActionState(
    proposeProjectCreditAction,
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
  }, [router, state.saved]);

  const buttonLabel = mode === "manager" ? "Add Collaborator Credit" : "Claim Your Credit";

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={buttonClasses({ variant: "primary", size: "sm" })}
      >
        <Plus aria-hidden="true" className="size-3.5" />
        <span>{buttonLabel}</span>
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
              {mode === "manager" ? "Add Collaborator Credit" : "Claim Credit on Project"}
            </h2>
            <p className="text-xs text-ink-secondary">
              {mode === "manager"
                ? "Adds a proposed crew credit without altering existing contributors' accepted records."
                : "Submits a self-attested credit linked to your signed-in WIP profile."}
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
          <input type="hidden" name="projectId" value={projectId} />
          <input type="hidden" name="projectSlug" value={projectSlug} />
          <input type="hidden" name="mode" value={mode} />

          {state.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>Credit added to project!</span>
            </div>
          ) : null}

          {mode === "manager" ? (
            <div className="space-y-1.5">
              <label htmlFor={`collab-name-${projectId}`} className="block text-xs font-semibold text-ink">
                Collaborator name
              </label>
              <input
                id={`collab-name-${projectId}`}
                name="contributorName"
                type="text"
                required
                minLength={2}
                maxLength={120}
                placeholder="e.g. Vaibhav Ramchandani"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`propose-role-${projectId}`} className="block text-xs font-semibold text-ink">
                Role title
              </label>
              <input
                id={`propose-role-${projectId}`}
                name="roleTitle"
                type="text"
                required
                minLength={2}
                maxLength={140}
                placeholder="e.g. Cinematographer"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`propose-dept-${projectId}`} className="block text-xs font-semibold text-ink">
                Department
              </label>
              <input
                id={`propose-dept-${projectId}`}
                name="department"
                type="text"
                required
                minLength={2}
                maxLength={100}
                placeholder="e.g. Camera & Lighting"
                className="w-full rounded-[10px] border border-rule-strong bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`propose-note-${projectId}`} className="block text-xs font-semibold text-ink">
              Credit description
            </label>
            <textarea
              id={`propose-note-${projectId}`}
              name="contributionNote"
              rows={2}
              maxLength={1800}
              placeholder="Role summary or episode scope…"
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
              {isPending ? "Saving…" : buttonLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function ProjectHeroManagementControls(props: ProjectHeroManagementControlsProps) {
  const { user } = useAuthSession();

  if (props.isDemo || !user) {
    return (
      <AuthActionButton
        label="Propose Credit or Edit Project"
        variant="primary"
        className="w-full sm:w-auto"
        actionTitle="Sign in to Manage or Claim Credits"
        actionSummary="Signed-in project creators can edit project details and add crew credits; contributors can claim and edit their own credits."
      />
    );
  }

  const isCreator = Boolean(props.createdBy && props.createdBy === user.id);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {isCreator ? (
        <EditProjectModal
          projectId={props.projectId}
          projectSlug={props.projectSlug}
          initialTitle={props.title}
          initialMedium={props.medium}
          initialReleaseYear={props.releaseYear}
          initialReleaseStatus={props.releaseStatus}
          initialVisibility={props.visibility}
          initialLogline={props.logline}
          initialDescription={props.description}
          initialRuntimeOrFormat={props.runtimeOrFormat}
          initialLinkLabel={props.primaryLinkLabel}
          initialLinkUrl={props.primaryLinkUrl}
        />
      ) : null}
      <ProposeCreditModal
        projectId={props.projectId}
        projectSlug={props.projectSlug}
        mode={isCreator ? "manager" : "claim"}
      />
    </div>
  );
}

export function CreditRowEditControl({
  isDemo,
  creditId,
  contributorId,
  projectSlug,
  projectTitle,
  roleTitle,
  department,
  contributionNote,
  visibility,
  isConfirmed,
}: {
  readonly isDemo: boolean;
  readonly creditId: string;
  readonly contributorId: string;
  readonly projectSlug: string;
  readonly projectTitle: string;
  readonly roleTitle: string;
  readonly department: string;
  readonly contributionNote: string;
  readonly visibility: CreditVisibility;
  readonly isConfirmed: boolean;
}) {
  const { user } = useAuthSession();
  if (isDemo || !user || contributorId !== user.id) {
    return null;
  }

  return (
    <EditCreditModal
      creditId={creditId}
      projectSlug={projectSlug}
      projectTitle={projectTitle}
      initialRoleTitle={roleTitle}
      initialDepartment={department}
      initialContributionNote={contributionNote}
      initialVisibility={visibility}
      isConfirmed={isConfirmed}
      compact
    />
  );
}
