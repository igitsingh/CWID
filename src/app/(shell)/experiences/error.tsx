"use client";

import Link from "next/link";
import { Button, buttonClasses, Surface } from "@/components/ui";

export default function ExperiencesError({
  reset,
}: {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}) {
  return (
    <Surface className="p-8 sm:p-10 space-y-4">
      <div className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">
          WIP Experiences
        </p>
        <h1 className="font-display text-2xl font-medium text-ink">
          We couldn&apos;t load this experience right now
        </h1>
        <p className="max-w-lg text-sm text-ink-secondary">
          Something interrupted loading this page. Your reservations and drafts are safe—please try again.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="primary" size="md" onClick={() => reset()}>
          Try again
        </Button>
        <Link
          href="/experiences"
          className={buttonClasses({ variant: "secondary", size: "md" })}
        >
          Back to Experiences
        </Link>
      </div>
    </Surface>
  );
}
