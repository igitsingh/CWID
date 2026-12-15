"use client";

import { useId, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SearchFieldProps {
  readonly label?: string;
  readonly placeholder?: string;
  readonly className?: string;
  readonly compact?: boolean;
}

/**
 * Accessible <search> landmark component for Milestone 1 shell.
 * Displays an honest structural notice rather than fabricating search results.
 */
export function SearchField({
  label = "Search CWID index",
  placeholder = "Search people, projects, credits, organisations…",
  className,
  compact = false,
}: SearchFieldProps) {
  const inputId = useId();
  const statusId = useId();
  const [query, setQuery] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSubmittedNotice("Enter a person, project, or organisation name to inspect search wiring.");
      return;
    }
    setSubmittedNotice(
      `Global index search for "${trimmed}" is wired as a UI shell only in Milestone 1.`,
    );
  }

  return (
    <search className={cn("relative", className)}>
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2"
        aria-describedby={submittedNotice ? statusId : undefined}
      >
        <label htmlFor={inputId} className="visually-hidden">
          {label}
        </label>
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 inset-inline-start-3 my-auto size-4 text-ink-muted"
            strokeWidth={1.5}
          />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (submittedNotice) setSubmittedNotice(null);
            }}
            placeholder={placeholder}
            className={cn(
              "w-full rounded-[2px] border border-rule bg-surface ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-rule-strong focus:border-accent",
              compact ? "min-block-size-[2.25rem] py-1.5" : "min-block-size-[2.5rem] py-2",
            )}
          />
        </div>
        {!compact ? (
          <button
            type="submit"
            className="touch-target min-block-size-[2.5rem] rounded-[2px] border border-rule-strong bg-surface-muted px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            Search
          </button>
        ) : null}
      </form>

      {submittedNotice ? (
        <p
          id={statusId}
          role="status"
          aria-live="polite"
          className={cn(
            "text-xs text-ink-secondary",
            compact
              ? "mt-1.5 border border-rule bg-surface px-2.5 py-1.5 rounded-[2px] lg:absolute lg:inset-inline-end-0 lg:top-full lg:z-30 lg:w-80"
              : "mt-2",
          )}
        >
          {submittedNotice}
        </p>
      ) : null}
    </search>
  );
}
