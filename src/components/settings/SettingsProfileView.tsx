"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Shield,
  UserCheck,
  X,
} from "lucide-react";
import {
  updateIdentityPrivacyAction,
  updateSettingsContactAction,
  type SettingsActionState,
} from "@/app/settings/actions";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { buttonClasses } from "@/components/ui";
import { AVAILABILITY_LABELS, VISIBILITY_LABELS } from "@/lib/labels";
import type { AvailabilityStatus, VisibilityLevel } from "@/lib/supabase/database.types";
import type { UserSettingsSnapshot } from "@/modules/settings/types";

const INITIAL_ACTION_STATE: SettingsActionState = { error: null, saved: false };

const AVAILABILITY_OPTIONS: readonly {
  readonly value: AvailabilityStatus;
  readonly label: string;
}[] = [
  { value: "open_to_work", label: "Open to work" },
  { value: "selective", label: "Selective availability" },
  { value: "booked", label: "Booked" },
  { value: "unspecified", label: "Prefer not to display" },
];

const VISIBILITY_OPTIONS: readonly {
  readonly value: VisibilityLevel;
  readonly label: string;
  readonly note: string;
}[] = [
  { value: "public", label: "Public", note: "Discoverable in People & Search" },
  { value: "network_only", label: "Network only", note: "Visible to accepted connections" },
  { value: "private", label: "Private", note: "Hidden from public directories" },
];

export function SettingsProfileView({
  snapshot,
}: {
  readonly snapshot: UserSettingsSnapshot;
}) {
  const router = useRouter();
  const { user: sessionUser, profile: sessionProfile, refreshSession } = useAuthSession();
  const isAuthenticated = Boolean(sessionUser) || snapshot.isAuthenticated;
  const hasProfile = Boolean(sessionProfile) || snapshot.hasProfile;
  const displayName = sessionProfile?.display_name ?? snapshot.displayName;
  const handle = sessionProfile?.handle ?? snapshot.handle;
  const visibility = sessionProfile?.visibility ?? snapshot.visibility;
  const availability = sessionProfile?.availability ?? snapshot.availability;
  const authEmail = sessionUser?.email ?? snapshot.email;
  const metaContactEmail =
    typeof sessionUser?.user_metadata?.contact_email === "string" &&
    sessionUser.user_metadata.contact_email.trim().length > 0
      ? sessionUser.user_metadata.contact_email.trim()
      : null;
  const metaPhone =
    typeof sessionUser?.user_metadata?.phone_number === "string" &&
    sessionUser.user_metadata.phone_number.trim().length > 0
      ? sessionUser.user_metadata.phone_number.trim()
      : null;
  const metaLocation =
    typeof sessionUser?.user_metadata?.location_label === "string" &&
    sessionUser.user_metadata.location_label.trim().length > 0
      ? sessionUser.user_metadata.location_label.trim()
      : null;
  const displayedEmail = metaContactEmail ?? snapshot.contactEmail ?? authEmail;
  const phoneNumber = metaPhone ?? snapshot.phoneNumber;
  const locationLabel = metaLocation ?? snapshot.locationLabel;
  const emailVerified = Boolean(sessionUser?.email_confirmed_at) || snapshot.emailVerified;
  const phoneVerified =
    Boolean(sessionUser?.phone_confirmed_at || sessionUser?.user_metadata?.phone_verified === true) ||
    snapshot.phoneVerified;

  const contactDialogRef = useRef<HTMLDialogElement>(null);
  const identityDialogRef = useRef<HTMLDialogElement>(null);
  const contactHeadingId = useId();
  const identityHeadingId = useId();

  const [contactState, contactAction, isContactPending] = useActionState(
    updateSettingsContactAction,
    INITIAL_ACTION_STATE,
  );
  const [identityState, identityAction, isIdentityPending] = useActionState(
    updateIdentityPrivacyAction,
    INITIAL_ACTION_STATE,
  );

  useEffect(() => {
    if (contactState.saved) {
      void refreshSession();
      router.refresh();
      const timer = window.setTimeout(() => {
        contactDialogRef.current?.close();
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [contactState.saved, refreshSession, router]);

  useEffect(() => {
    if (identityState.saved) {
      void refreshSession();
      router.refresh();
      const timer = window.setTimeout(() => {
        identityDialogRef.current?.close();
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [identityState.saved, refreshSession, router]);

  const isPrimaryAuthEmail =
    Boolean(authEmail) &&
    (!displayedEmail || displayedEmail === authEmail);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1
          id="main-heading"
          tabIndex={-1}
          className="text-[1.65rem] font-bold tracking-tight text-ink focus:outline-none"
        >
          Profile
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage your personal information and contact details.
        </p>
      </div>

      {/* Guest or Onboarding Callout */}
      {!isAuthenticated ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-rule bg-surface px-5 py-3.5 text-xs">
          <p className="text-ink-secondary">
            Viewing guest settings preview. Sign in or create a WIP ID to manage and persist your own profile settings.
          </p>
          <div className="flex items-center gap-2">
            <Link href="/login?next=/settings/profile" className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Sign in
            </Link>
            <Link href="/signup" className={buttonClasses({ variant: "primary", size: "sm" })}>
              Create ID
            </Link>
          </div>
        </div>
      ) : !hasProfile ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-accent/30 bg-accent-tint/40 px-5 py-3.5 text-xs">
          <p className="text-ink">
            Your account is signed in, but your public <code className="font-mono">@handle</code> is not claimed yet.
          </p>
          <Link href="/onboarding" className={buttonClasses({ variant: "primary", size: "sm" })}>
            Finish Onboarding
          </Link>
        </div>
      ) : null}

      {/* Personal Information Card */}
      <section
        aria-label="Personal Information"
        className="overflow-hidden rounded-[16px] border border-rule bg-surface shadow-[0_1px_2px_rgba(38,27,19,0.03)]"
      >
        <div className="flex items-center justify-between border-b border-rule px-6 py-4">
          <h2 className="text-sm font-semibold text-ink">Personal Information</h2>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => contactDialogRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-rule-strong hover:bg-surface-muted"
            >
              <Pencil aria-hidden="true" className="size-3.5 text-ink-secondary" />
              <span>Edit</span>
            </button>
          ) : (
            <Link
              href="/login?next=/settings/profile"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-rule-strong hover:bg-surface-muted"
            >
              <Pencil aria-hidden="true" className="size-3.5 text-ink-secondary" />
              <span>Sign in to edit</span>
            </Link>
          )}
        </div>

        <div className="divide-y divide-rule">
          {/* Email */}
          <div className="flex items-start gap-4 px-6 py-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-surface-muted/65 text-ink-secondary">
              <Mail aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Email</p>
              <p className="mt-0.5 truncate text-sm text-ink-secondary">
                {displayedEmail ?? "Not provided"}
              </p>
              {emailVerified && isPrimaryAuthEmail ? (
                <p className="mt-1 text-xs font-medium text-positive">Verified</p>
              ) : null}
            </div>
          </div>

          {/* Mobile Number */}
          <div className="flex items-start gap-4 px-6 py-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-surface-muted/65 text-ink-secondary">
              <Phone aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Mobile Number</p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {phoneNumber ?? "Not provided"}
              </p>
              {phoneNumber && phoneVerified ? (
                <p className="mt-1 text-xs font-medium text-positive">Verified</p>
              ) : null}
            </div>
          </div>

          {/* Location */}
          <div className="flex items-start gap-4 px-6 py-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-surface-muted/65 text-ink-secondary">
              <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Location</p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {locationLabel ?? "Not provided"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* WIP Identity & Privacy Card */}
      <section
        aria-label="Identity and Privacy"
        className="overflow-hidden rounded-[16px] border border-rule bg-surface shadow-[0_1px_2px_rgba(38,27,19,0.03)]"
      >
        <div className="flex items-center justify-between border-b border-rule px-6 py-4">
          <h2 className="text-sm font-semibold text-ink">WIP Identity &amp; Privacy</h2>
          {isAuthenticated && hasProfile ? (
            <button
              type="button"
              onClick={() => identityDialogRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-rule-strong hover:bg-surface-muted"
            >
              <Pencil aria-hidden="true" className="size-3.5 text-ink-secondary" />
              <span>Edit</span>
            </button>
          ) : null}
        </div>

        <div className="divide-y divide-rule">
          <div className="flex items-start justify-between gap-4 px-6 py-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-surface-muted/65 text-ink-secondary">
                <UserCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">WIP Identity</p>
                <p className="mt-0.5 truncate text-sm text-ink-secondary">
                  {displayName}
                  {handle ? (
                    <span className="ml-2 font-mono text-xs text-ink-secondary">
                      @{handle}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>
            {handle ? (
              <Link
                href={`/people/${handle}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <span>Public page</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            ) : null}
          </div>

          <div className="flex items-start gap-4 px-6 py-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-surface-muted/65 text-ink-secondary">
              <Shield aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Profile Visibility</p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {VISIBILITY_LABELS[visibility]}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 px-6 py-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-rule bg-surface-muted/65 text-ink-secondary">
              <Clock aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Availability</p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {AVAILABILITY_LABELS[availability]}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Edit Personal Information Dialog */}
      <dialog
        ref={contactDialogRef}
        aria-labelledby={contactHeadingId}
        onClick={(event) => {
          const dialog = contactDialogRef.current;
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
        className="m-auto w-[min(32rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <h2 id={contactHeadingId} className="font-serif text-xl text-ink">
            Edit Personal Information
          </h2>
          <button
            type="button"
            onClick={() => contactDialogRef.current?.close()}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <form action={contactAction} className="space-y-4 p-6">
          {contactState.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{contactState.error}</span>
            </div>
          ) : null}

          {contactState.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>{contactState.message ?? "Saved!"}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="settings-email" className="block text-xs font-semibold text-ink">
              Contact Email
            </label>
            <input
              id="settings-email"
              name="contactEmail"
              type="email"
              defaultValue={displayedEmail ?? ""}
              placeholder="you@studio.com"
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-phone" className="block text-xs font-semibold text-ink">
              Mobile Number
            </label>
            <input
              id="settings-phone"
              name="phoneNumber"
              type="tel"
              defaultValue={phoneNumber ?? ""}
              placeholder="+91 98765 43210"
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-location" className="block text-xs font-semibold text-ink">
              Location
            </label>
            <input
              id="settings-location"
              name="locationLabel"
              type="text"
              maxLength={120}
              defaultValue={locationLabel ?? ""}
              placeholder="Noida, Mumbai, Gurugram"
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
            <p className="text-[11px] text-ink-secondary">
              Synced with your public WIP profile location.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => contactDialogRef.current?.close()}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isContactPending}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              {isContactPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Edit Identity & Privacy Dialog */}
      <dialog
        ref={identityDialogRef}
        aria-labelledby={identityHeadingId}
        onClick={(event) => {
          const dialog = identityDialogRef.current;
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
        className="m-auto w-[min(32rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <h2 id={identityHeadingId} className="font-serif text-xl text-ink">
            Edit Identity &amp; Privacy
          </h2>
          <button
            type="button"
            onClick={() => identityDialogRef.current?.close()}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <form action={identityAction} className="space-y-4 p-6">
          {identityState.error ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{identityState.error}</span>
            </div>
          ) : null}

          {identityState.saved ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>{identityState.message ?? "Saved!"}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="settings-display-name" className="block text-xs font-semibold text-ink">
              Display name
            </label>
            <input
              id="settings-display-name"
              name="displayName"
              type="text"
              required
              minLength={2}
              maxLength={120}
              defaultValue={displayName}
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-visibility" className="block text-xs font-semibold text-ink">
              Profile visibility
            </label>
            <select
              id="settings-visibility"
              name="visibility"
              defaultValue={visibility}
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
            >
              {VISIBILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} — {opt.note}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-availability" className="block text-xs font-semibold text-ink">
              Availability
            </label>
            <select
              id="settings-availability"
              name="availability"
              defaultValue={availability}
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => identityDialogRef.current?.close()}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isIdentityPending}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              {isIdentityPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
