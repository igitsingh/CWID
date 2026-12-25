"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  EXPERIENCE_PRICING_LABELS,
} from "@/lib/labels";
import type {
  ExperienceBookingStatus,
  ExperiencePricingKind,
  ExperienceStatus,
} from "@/modules/experiences";
import { Button, buttonClasses, StatusNotice } from "@/components/ui";
import {
  cancelOwnBookingAction,
  reserveExperienceSpotAction,
} from "@/app/(shell)/experiences/actions";

export interface ExperienceParticipationCardProps {
  readonly experienceId: string;
  readonly slug: string;
  readonly status: ExperienceStatus;
  readonly isPast: boolean;
  readonly spotsLeft: number;
  readonly pricingKind: ExperiencePricingKind;
  readonly priceDisplay: string;
  readonly isHost: boolean;
  readonly viewerBookingId: string | null;
  readonly viewerBookingStatus: ExperienceBookingStatus | null;
}

export function ExperienceParticipationCard({
  experienceId,
  slug,
  status,
  isPast,
  spotsLeft,
  pricingKind,
  priceDisplay,
  isHost,
  viewerBookingId,
  viewerBookingStatus,
}: ExperienceParticipationCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [requiresOnboarding, setRequiresOnboarding] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  function handleReserve(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setRequiresOnboarding(false);

    startTransition(async () => {
      const res = await reserveExperienceSpotAction(experienceId, slug, note);
      if (!res.ok) {
        setError(res.error || "Unable to reserve a spot.");
        setRequiresOnboarding(Boolean(res.requiresOnboarding));
        return;
      }
      setNotice("Spot confirmed. Private joining details are now unlocked.");
      setNote("");
      router.refresh();
    });
  }

  function handleCancelOwn() {
    if (!viewerBookingId) return;
    setError(null);
    setNotice(null);

    startTransition(async () => {
      const res = await cancelOwnBookingAction(viewerBookingId, slug);
      if (!res.ok) {
        setError(res.error || "Unable to cancel reservation.");
        return;
      }
      setConfirmCancel(false);
      setNotice("Your reservation has been cancelled.");
      router.refresh();
    });
  }

  return (
    <div className="border-t border-rule pt-3.5 text-sm space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          Participation
        </p>
        <p className="mt-1 font-medium text-ink">
          {pricingKind === "free"
            ? EXPERIENCE_PRICING_LABELS.free
            : priceDisplay || EXPERIENCE_PRICING_LABELS.host_managed}
        </p>
      </div>

      <div aria-live="polite" className="space-y-2">
        {error ? (
          <StatusNotice title="Could not update reservation">
            {error}{" "}
            {error.toLowerCase().includes("sign in") ? (
              <Link
                href={`/login?next=/experiences/${slug}`}
                className="font-semibold underline hover:text-accent"
              >
                Sign in
              </Link>
            ) : null}
            {requiresOnboarding ? (
              <Link
                href="/onboarding"
                className="font-semibold underline hover:text-accent"
              >
                Complete profile
              </Link>
            ) : null}
          </StatusNotice>
        ) : null}
        {notice ? <StatusNotice title="Updated">{notice}</StatusNotice> : null}
      </div>

      {isHost ? (
        <div className="space-y-2">
          <p className="text-xs text-ink-secondary">
            You host this experience. Manage participants or details from the host panel.
          </p>
          <Link
            href={`/experiences/${slug}/edit`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Edit &amp; Manage
          </Link>
        </div>
      ) : viewerBookingStatus === "confirmed" ? (
        <div className="space-y-3">
          <p className="rounded-lg bg-positive-tint px-3 py-2 text-xs font-semibold text-positive">
            Your spot is confirmed.
          </p>
          {viewerBookingId && status === "published" && !isPast ? (
            !confirmCancel ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmCancel(true)}
              >
                Cancel reservation
              </Button>
            ) : (
              <div className="space-y-2 rounded-[10px] border border-rule bg-paper p-3">
                <p className="text-xs text-ink-secondary">
                  Cancelling will free your spot and revoke private joining details.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isPending}
                    onClick={handleCancelOwn}
                  >
                    {isPending ? "Cancelling..." : "Confirm cancel"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isPending}
                    onClick={() => setConfirmCancel(false)}
                  >
                    Keep spot
                  </Button>
                </div>
              </div>
            )
          ) : null}
          <Link
            href="/experiences/my"
            className="inline-block text-xs font-semibold text-ink-secondary hover:text-accent"
          >
            View in My Experiences →
          </Link>
        </div>
      ) : status === "cancelled" ? (
        <p className="text-xs text-ink-secondary">
          This experience has been cancelled by the host.
        </p>
      ) : status !== "published" ? (
        <p className="text-xs text-ink-secondary">
          Reservations are not open for this experience.
        </p>
      ) : isPast ? (
        <p className="text-xs text-ink-secondary">
          Reservations are closed because this session has already started or ended.
        </p>
      ) : viewerBookingStatus === "cancelled_by_host" ? (
        <p className="text-xs text-ink-secondary">
          Your previous reservation for this session was cancelled by the host.
        </p>
      ) : spotsLeft <= 0 ? (
        <p className="text-xs font-medium text-ink-secondary">
          This experience is currently at full capacity.
        </p>
      ) : (
        <form onSubmit={handleReserve} className="space-y-3">
          {viewerBookingStatus === "cancelled_by_participant" ? (
            <p className="text-xs text-ink-secondary">
              You previously cancelled your reservation. You can reserve again if spots are open.
            </p>
          ) : null}
          <div className="space-y-1">
            <label htmlFor="exp-reserve-note" className="block text-xs font-medium text-ink-secondary">
              Optional note for the host
            </label>
            <input
              id="exp-reserve-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="e.g. Looking forward to joining"
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3 py-2 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isPending}
            className="w-full"
          >
            {isPending ? "Reserving..." : "Reserve a spot"}
          </Button>
        </form>
      )}
    </div>
  );
}
