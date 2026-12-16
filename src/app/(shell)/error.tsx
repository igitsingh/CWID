"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { buttonClasses, Surface } from "@/components/ui";

export default function ShellError({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="py-10">
      <Surface className="mx-auto max-w-xl p-8 space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent-tint px-3 py-1 text-xs font-semibold text-accent">
          <AlertCircle aria-hidden="true" className="size-3.5" />
          <span>Something went wrong</span>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-2xl text-ink">
            Unable to load this WIP view
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary">
            An unexpected error occurred while rendering this page. You can retry
            loading the view or return to the main directory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={reset}
            className={buttonClasses({
              variant: "primary",
              size: "sm",
              className: "gap-1.5",
            })}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            <span>Try again</span>
          </button>
          <Link
            href="/"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Back to home
          </Link>
        </div>
      </Surface>
    </div>
  );
}
