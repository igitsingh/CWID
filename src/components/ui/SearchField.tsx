"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SearchFieldProps {
  readonly label?: string;
  readonly placeholder?: string;
  readonly initialQuery?: string;
  readonly className?: string;
  readonly compact?: boolean;
  readonly onQuerySubmit?: (query: string) => void;
}

/**
 * Accessible <search> landmark component wired to CWID's /search route.
 * Accepts optional onQuerySubmit for in-page filtering or defaults to routing to /search?q=...
 */
export function SearchField({
  label = "Search CWID index",
  placeholder = "Search people, projects, credits, organisations…",
  initialQuery = "",
  className,
  compact = false,
  onQuerySubmit,
}: SearchFieldProps) {
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState(initialQuery);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (onQuerySubmit) {
      onQuerySubmit(trimmed);
      return;
    }
    const target = trimmed
      ? `/search?q=${encodeURIComponent(trimmed)}`
      : "/search";
    router.push(target);
  }

  return (
    <search className={cn("relative", className)}>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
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
            name="q"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className={cn(
              "w-full rounded-[2px] border border-rule bg-surface ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-rule-strong focus:border-accent",
              compact
                ? "min-block-size-[2.25rem] py-1.5"
                : "min-block-size-[2.625rem] py-2",
            )}
          />
        </div>
        {!compact ? (
          <button
            type="submit"
            className="touch-target min-block-size-[2.625rem] rounded-[2px] border border-rule-strong bg-surface-muted px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle"
          >
            Search
          </button>
        ) : (
          <button type="submit" className="visually-hidden">
            Submit search
          </button>
        )}
      </form>
    </search>
  );
}
