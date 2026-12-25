"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { EXPERIENCE_REPORT_REASONS } from "@/modules/experiences";
import { Button, StatusNotice } from "@/components/ui";
import { reportExperienceAction } from "@/app/(shell)/experiences/actions";

export function ExperienceReportControl({
  experienceId,
}: {
  readonly experienceId: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(EXPERIENCE_REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await reportExperienceAction(experienceId, reason, details);
      if (!res.ok) {
        setError(res.error || "Unable to submit report.");
        return;
      }
      setSubmitted(true);
      setOpen(false);
      setDetails("");
    });
  }

  if (submitted) {
    return (
      <StatusNotice title="Report submitted">
        Thank you. Our moderation team will review this experience.
      </StatusNotice>
    );
  }

  if (!open) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-accent"
        >
          <Flag aria-hidden="true" className="size-3.5" />
          <span>Report experience</span>
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[12px] border border-rule bg-surface p-4 space-y-3"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
        Report experience
      </p>

      {error ? <StatusNotice title="Could not submit report">{error}</StatusNotice> : null}

      <div className="space-y-1">
        <label htmlFor="exp-report-reason" className="block text-xs font-medium text-ink">
          Reason
        </label>
        <select
          id="exp-report-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full min-h-[40px] rounded-[8px] border border-rule bg-canvas px-3 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
        >
          {EXPERIENCE_REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="exp-report-details" className="block text-xs font-medium text-ink">
          Additional context (optional)
        </label>
        <textarea
          id="exp-report-details"
          rows={2}
          maxLength={2000}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Share any relevant details for the review team."
          className="w-full rounded-[8px] border border-rule bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          {isPending ? "Submitting..." : "Submit report"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={isPending}
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
