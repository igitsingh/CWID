"use client";

import { useActionState, useState } from "react";
import { AlertCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import type { AvailabilityStatus } from "@/lib/supabase/database.types";
import {
  completeOnboardingAction,
  type OnboardingActionState,
} from "@/app/onboarding/actions";

export interface OnboardingRoleOption {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly category: string;
}

export interface OnboardingFormProps {
  readonly initialDisplayName: string;
  readonly initialEmail: string;
  readonly roles: readonly OnboardingRoleOption[];
}

const INITIAL_STATE: OnboardingActionState = { error: null };

function slugifySuggestion(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

const AVAILABILITY_CHOICES: readonly {
  readonly value: AvailabilityStatus;
  readonly label: string;
}[] = [
  { value: "open_to_work", label: "Open to work" },
  { value: "selective", label: "Selective availability" },
  { value: "booked", label: "Booked" },
  { value: "unspecified", label: "Prefer not to display" },
];

export function OnboardingForm({
  initialDisplayName,
  initialEmail,
  roles,
}: OnboardingFormProps) {
  const suggestedBase = initialDisplayName || initialEmail.split("@")[0] || "creator";
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [handle, setHandle] = useState(() => slugifySuggestion(suggestedBase));
  const [handleTouched, setHandleTouched] = useState(false);

  const [state, formAction, isPending] = useActionState(
    completeOnboardingAction,
    INITIAL_STATE,
  );

  function handleNameChange(value: string) {
    setDisplayName(value);
    if (!handleTouched) {
      setHandle(slugifySuggestion(value));
    }
  }

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-1.5">
        <h2 className="type-h2 text-ink">Complete your WIP Profile</h2>
        <p className="text-sm text-ink-secondary">
          Signed in as <span className="font-medium text-ink">{initialEmail}</span>. Set your public
          handle and primary creative role.
        </p>
      </div>

      {roles.length === 0 ? (
        <div className="rounded-[12px] border border-accent/40 bg-accent-tint/50 px-4 py-3 text-xs text-ink">
          No roles found in <code className="font-mono">public.professional_roles</code>. Run{" "}
          <code className="font-mono">supabase/seed_taxonomies.sql</code> in Supabase SQL Editor first.
        </div>
      ) : null}

      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-accent/40 bg-accent-tint/50 px-4 py-3 text-xs text-ink"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="onb-name" className="block text-xs font-semibold text-ink">
            Display name
          </label>
          <input
            id="onb-name"
            name="displayName"
            type="text"
            required
            minLength={2}
            value={displayName}
            onChange={(event) => handleNameChange(event.target.value)}
            placeholder="Sachin Singh"
            className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="onb-handle" className="block text-xs font-semibold text-ink">
            WIP Handle
          </label>
          <div className="flex items-center rounded-[10px] border border-rule bg-surface px-3 focus-within:border-ink">
            <span className="font-mono text-xs text-ink-secondary">@</span>
            <input
              id="onb-handle"
              name="handle"
              type="text"
              required
              minLength={3}
              maxLength={64}
              value={handle}
              onChange={(event) => {
                setHandleTouched(true);
                setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
              }}
              placeholder="sachin-singh"
              className="w-full bg-transparent py-2.5 pl-1 font-mono text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="onb-role" className="block text-xs font-semibold text-ink">
            Primary discipline
          </label>
          <select
            id="onb-role"
            name="roleId"
            required
            defaultValue=""
            disabled={roles.length === 0}
            className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:outline-none disabled:opacity-60"
          >
            <option value="" disabled>
              Select primary craft…
            </option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="onb-availability" className="block text-xs font-semibold text-ink">
            Availability
          </label>
          <select
            id="onb-availability"
            name="availability"
            defaultValue="selective"
            className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:outline-none"
          >
            {AVAILABILITY_CHOICES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="onb-headline" className="block text-xs font-semibold text-ink">
          Professional headline
        </label>
        <input
          id="onb-headline"
          name="headline"
          type="text"
          maxLength={140}
          placeholder="e.g. Video Editor & Storyteller · Brand Films & Documentary"
          className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="onb-location" className="block text-xs font-semibold text-ink">
          Primary base / location <span className="font-normal text-ink-secondary">(optional)</span>
        </label>
        <input
          id="onb-location"
          name="locationLabel"
          type="text"
          maxLength={80}
          placeholder="e.g. Bengaluru · Mumbai · Remote"
          className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending || roles.length === 0}
        className={buttonClasses({
          variant: "primary",
          size: "md",
          className: "w-full justify-center rounded-[12px] disabled:opacity-60",
        })}
      >
        {isPending ? "saving profile..." : "launch my wip profile"}
      </button>
    </form>
  );
}
