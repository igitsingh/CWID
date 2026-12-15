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

export function SearchField({
  label = "Search CWID",
  placeholder = "Search people, projects, organisations…",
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
            className="pointer-events-none absolute inset-y-0 inset-inline-start-3.5 my-auto size-4 text-ink-secondary"
            strokeWidth={1.6}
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
              "w-full rounded-[6px] border border-rule bg-surface ps-10 pe-3.5 text-sm text-ink placeholder:text-ink-secondary transition-colors hover:border-rule-strong focus:border-accent",
              compact
                ? "min-block-size-[2.375rem] py-1.5 bg-canvas focus:bg-surface"
                : "min-block-size-[2.75rem] py-2.5",
            )}
          />
        </div>
        {!compact ? (
          <button
            type="submit"
            className="touch-target min-block-size-[2.75rem] rounded-[6px] bg-ink px-5 py-2.5 text-sm font-medium text-surface transition-colors hover:bg-ink/90"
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
