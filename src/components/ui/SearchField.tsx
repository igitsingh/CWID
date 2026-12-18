"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import type { HeaderSearchPersonSummary } from "@/modules/search/queries";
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
  label = "Search WIP",
  placeholder = "Search people, projects, organisations…",
  initialQuery = "",
  className,
  compact = false,
  onQuerySubmit,
}: SearchFieldProps) {
  const router = useRouter();
  const inputId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [peopleIndex, setPeopleIndex] = useState<readonly HeaderSearchPersonSummary[]>([]);
  const hasLoadedPeople = useRef(false);

  function ensurePeopleLoaded() {
    if (hasLoadedPeople.current) return;
    hasLoadedPeople.current = true;
    void fetch("/api/search/people")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { people?: HeaderSearchPersonSummary[] } | null) => {
        if (data?.people) {
          setPeopleIndex(data.people);
        }
      })
      .catch(() => {
        hasLoadedPeople.current = false;
      });
  }

  const matchedPeople = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || peopleIndex.length === 0) return [];
    const startsWith = peopleIndex.filter(
      (p) =>
        p.displayName.toLowerCase().startsWith(q) ||
        p.handle.toLowerCase().startsWith(q),
    );
    const wordStartsWith = peopleIndex.filter(
      (p) =>
        !startsWith.includes(p) &&
        p.displayName
          .toLowerCase()
          .split(/\s+/)
          .some((part) => part.startsWith(q)),
    );
    return [...startsWith, ...wordStartsWith].slice(0, 6);
  }, [peopleIndex, query]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpen(false);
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
    <search ref={containerRef} className={cn("relative", className)}>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor={inputId} className="visually-hidden">
          {label}
        </label>
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-4 text-ink-secondary"
            strokeWidth={1.6}
          />
          <input
            id={inputId}
            name="q"
            type="search"
            value={query}
            onFocus={() => {
              ensurePeopleLoaded();
              setOpen(true);
            }}
            onChange={(event) => {
              ensurePeopleLoaded();
              setQuery(event.target.value);
              setOpen(true);
            }}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className={cn(
              "w-full rounded-[6px] border border-rule bg-surface pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-secondary transition-colors hover:border-rule-strong focus:border-accent",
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

      {open && matchedPeople.length > 0 ? (
        <div
          role="listbox"
          aria-label="Matching people"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-[12px] border border-rule-strong bg-surface p-1.5 shadow-[0_16px_40px_rgba(38,27,19,0.14)]"
        >
          {matchedPeople.map((person) => (
            <Link
              key={person.id}
              href={`/people/${person.handle}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-[8px] px-2.5 py-2 transition-colors hover:bg-surface-muted"
            >
              <Image
                src={person.avatarUrl}
                alt={person.displayName}
                width={30}
                height={30}
                unoptimized
                className="size-7.5 shrink-0 rounded-[6px] border border-rule object-cover object-top"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">
                  {person.displayName}
                </p>
                <p className="truncate text-[11px] text-ink-secondary">
                  {person.primaryDiscipline} · @{person.handle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </search>
  );
}
