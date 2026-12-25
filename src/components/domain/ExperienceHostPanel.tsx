"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Users } from "lucide-react";
import type {
  ExperienceParticipantRecord,
  ExperienceStatus,
} from "@/modules/experiences";
import { Badge, Button, StatusNotice, Surface } from "@/components/ui";
import {
  cancelExperienceByHostAction,
  hostCancelBookingAction,
} from "@/app/(shell)/experiences/actions";

export interface ExperienceHostPanelProps {
  readonly experienceId: string;
  readonly slug: string;
  readonly status: ExperienceStatus;
  readonly participants: readonly ExperienceParticipantRecord[];
  readonly participantsError: string | null;
}

const BOOKING_STATUS_LABEL: Record<ExperienceParticipantRecord["status"], string> = {
  confirmed: "Confirmed",
  cancelled_by_participant: "Cancelled by participant",
  cancelled_by_host: "Cancelled by host",
};

export function ExperienceHostPanel({
  experienceId,
  slug,
  status,
  participants,
  participantsError,
}: ExperienceHostPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [confirmCancelExp, setConfirmCancelExp] = useState(false);

  const confirmedCount = participants.filter((p) => p.status === "confirmed").length;
  const canCancelExperience = status === "draft" || status === "published";

  function handleHostCancelBooking(bookingId: string, displayName: string) {
    setActionError(null);
    setActionNotice(null);
    startTransition(async () => {
      const res = await hostCancelBookingAction(bookingId, slug, "");
      if (!res.ok) {
        setActionError(res.error || "Unable to cancel booking.");
        return;
      }
      setActionNotice(`Cancelled reservation for ${displayName}.`);
      router.refresh();
    });
  }

  function handleCancelExperience() {
    setActionError(null);
    setActionNotice(null);
    startTransition(async () => {
      const res = await cancelExperienceByHostAction(experienceId, slug, cancelReason);
      if (!res.ok) {
        setActionError(res.error || "Unable to cancel experience.");
        return;
      }
      setConfirmCancelExp(false);
      setActionNotice("Experience cancelled. Confirmed participants have been notified.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div aria-live="polite" className="space-y-3">
        {actionError ? (
          <StatusNotice title="Action could not be completed">{actionError}</StatusNotice>
        ) : null}
        {actionNotice ? (
          <StatusNotice title="Updated">{actionNotice}</StatusNotice>
        ) : null}
      </div>

      {/* Participant List */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users aria-hidden="true" className="size-4 text-accent" />
            <h2 className="font-display text-xl font-medium text-ink">
              Participants ({confirmedCount} confirmed)
            </h2>
          </div>
          <span className="font-mono text-xs text-ink-secondary">
            {participants.length} total record{participants.length === 1 ? "" : "s"}
          </span>
        </div>

        {participantsError ? (
          <StatusNotice title="Unable to load participants">{participantsError}</StatusNotice>
        ) : participants.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            No reservations yet. Confirmed participants will appear here.
          </p>
        ) : (
          <ul className="divide-y divide-rule">
            {participants.map((p) => (
              <li
                key={p.bookingId}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {p.displayName}
                    </span>
                    {p.handle ? (
                      <Link
                        href={`/people/${p.handle}`}
                        className="font-mono text-xs text-ink-secondary hover:text-accent"
                      >
                        @{p.handle}
                      </Link>
                    ) : null}
                    <Badge tone={p.status === "confirmed" ? "accent" : "outline"}>
                      {BOOKING_STATUS_LABEL[p.status]}
                    </Badge>
                  </div>
                  {p.note ? (
                    <p className="text-xs text-ink-secondary">Note: {p.note}</p>
                  ) : null}
                  <p className="font-mono text-[11px] text-ink-secondary">
                    Reserved {new Date(p.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                {p.status === "confirmed" && status !== "cancelled" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleHostCancelBooking(p.bookingId, p.displayName)}
                  >
                    Remove reservation
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Surface>

      {/* Cancel Entire Experience */}
      {canCancelExperience ? (
        <Surface className="p-5 sm:p-6 space-y-4 border-rule-strong">
          <div className="flex items-center gap-2">
            <AlertTriangle aria-hidden="true" className="size-4 text-accent" />
            <h2 className="font-display text-xl font-medium text-ink">
              Cancel Experience
            </h2>
          </div>
          <p className="text-sm text-ink-secondary">
            Cancelling stops new bookings, transitions all confirmed reservations to cancelled, and notifies participants.
          </p>

          {!confirmCancelExp ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setConfirmCancelExp(true)}
            >
              Cancel this experience
            </Button>
          ) : (
            <div className="space-y-3 rounded-[12px] border border-rule bg-paper p-4">
              <label htmlFor="exp-cancel-reason" className="block text-sm font-medium text-ink">
                Reason for participants (optional)
              </label>
              <input
                id="exp-cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                maxLength={300}
                placeholder="e.g. Rescheduling due to studio maintenance"
                className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-base text-ink focus:border-accent focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isPending}
                  onClick={handleCancelExperience}
                >
                  {isPending ? "Cancelling..." : "Confirm cancellation"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setConfirmCancelExp(false)}
                >
                  Keep experience
                </Button>
              </div>
            </div>
          )}
        </Surface>
      ) : null}
    </div>
  );
}
