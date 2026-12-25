"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, Clock, MapPin, Search, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  EXPERIENCE_CATEGORY_LABELS,
  EXPERIENCE_FORMAT_LABELS,
  EXPERIENCE_PRICING_LABELS,
} from "@/lib/labels";
import {
  computeRemainingSpots,
  EXPERIENCE_CATEGORIES,
  type ExperienceCategory,
  type ExperienceFormat,
  type ExperienceSummaryRecord,
} from "@/modules/experiences";
import { Badge, buttonClasses, StatusNotice, Surface } from "@/components/ui";

export interface ExperiencesDirectoryViewProps {
  readonly initialExperiences: readonly ExperienceSummaryRecord[];
  readonly schemaMissing: boolean;
  readonly errorMessage: string | null;
}

function formatSchedule(iso: string | null, timezone: string): string {
  if (!iso) return "Date & time TBD";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return date.toLocaleString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timezone || "UTC",
    });
  } catch {
    return date.toUTCString();
  }
}

export function ExperiencesDirectoryView({
  initialExperiences,
  schemaMissing,
  errorMessage,
}: ExperiencesDirectoryViewProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ExperienceCategory>("all");
  const [format, setFormat] = useState<"all" | ExperienceFormat>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialExperiences.filter((exp) => {
      if (category !== "all" && exp.category !== category) return false;
      if (format !== "all" && exp.format !== format) return false;
      if (!q) return true;
      return (
        exp.title.toLowerCase().includes(q) ||
        exp.description.toLowerCase().includes(q) ||
        exp.cityLabel.toLowerCase().includes(q) ||
        exp.host.name.toLowerCase().includes(q)
      );
    });
  }, [initialExperiences, category, format, query]);

  const featured =
    filtered.length > 0 && category === "all" && format === "all" && !query.trim()
      ? filtered[0]
      : null;
  const remaining = featured ? filtered.slice(1) : filtered;

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <StatusNotice title="Unable to load WIP Experiences">
          {errorMessage}
        </StatusNotice>
      ) : null}

      {schemaMissing ? (
        <StatusNotice title="WIP Experiences database setup pending">
          The Experiences database migration has not been applied to this
          environment yet. Apply migration{" "}
          <code className="font-mono text-xs">202612220010_wip_experiences.sql</code>{" "}
          to activate live listings.
        </StatusNotice>
      ) : null}

      {/* Concise Filter & Search Bar */}
      <Surface className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-secondary"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workshops, cities, or hosts…"
              aria-label="Search experiences"
              className="w-full rounded-[10px] border border-rule bg-canvas py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-secondary/65 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter by format"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(["all", "offline", "online", "hybrid"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFormat(item)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    format === item
                      ? "border-ink bg-ink text-canvas"
                      : "border-rule bg-surface text-ink-secondary hover:border-rule-strong hover:text-ink",
                  )}
                >
                  {item === "all" ? "All formats" : EXPERIENCE_FORMAT_LABELS[item]}
                </button>
              ))}
            </div>
            <Link
              href="/experiences/my"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              My Experiences
            </Link>
            <Link
              href="/experiences/host"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Hosted
            </Link>
            <Link
              href="/experiences/new"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Host an experience
            </Link>
          </div>
        </div>

        {/* Category Pills */}
        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap gap-1.5 border-t border-rule pt-3"
        >
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              category === "all"
                ? "border-accent bg-accent-tint text-accent"
                : "border-rule bg-canvas text-ink-secondary hover:text-ink",
            )}
          >
            All categories
          </button>
          {EXPERIENCE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                category === cat
                  ? "border-accent bg-accent-tint text-accent"
                  : "border-rule bg-canvas text-ink-secondary hover:text-ink",
              )}
            >
              {EXPERIENCE_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </Surface>

      {/* Featured Experience (only when real data exists) */}
      {featured ? (
        <article className="overflow-hidden rounded-[18px] border border-rule bg-surface shadow-[0_6px_22px_rgba(38,27,19,0.04)]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {featured.coverUrl ? (
              <Link
                href={`/experiences/${featured.slug}`}
                className="block lg:col-span-5 border-b lg:border-b-0 lg:border-r border-rule bg-surface-muted"
              >
                <Image
                  src={featured.coverUrl}
                  alt={featured.title}
                  width={960}
                  height={600}
                  unoptimized
                  className="aspect-[16/10] lg:aspect-auto lg:h-full w-full object-cover"
                />
              </Link>
            ) : null}

            <div
              className={cn(
                "p-6 sm:p-8 flex flex-col justify-between space-y-4",
                featured.coverUrl ? "lg:col-span-7" : "lg:col-span-12",
              )}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">Featured Experience</Badge>
                  <Badge tone="outline">
                    {EXPERIENCE_CATEGORY_LABELS[featured.category]}
                  </Badge>
                  <Badge tone="outline">
                    {EXPERIENCE_FORMAT_LABELS[featured.format]}
                  </Badge>
                </div>

                <h2 className="font-display text-2xl font-medium text-ink sm:text-3xl">
                  <Link
                    href={`/experiences/${featured.slug}`}
                    className="hover:text-accent"
                  >
                    {featured.title}
                  </Link>
                </h2>

                <p className="text-sm leading-relaxed text-ink-secondary line-clamp-3">
                  {featured.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-4 text-xs text-ink-secondary">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <CalendarDays aria-hidden="true" className="size-3.5 text-accent" />
                    <span>{formatSchedule(featured.startsAt, featured.timezone)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock aria-hidden="true" className="size-3.5" />
                    <span>{featured.durationMinutes} min</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="size-3.5" />
                    <span>
                      {featured.format === "online"
                        ? "Online"
                        : featured.cityLabel || featured.publicLocationSummary || "In-person"}
                    </span>
                  </span>
                </div>

                <Link
                  href={`/experiences/${featured.slug}`}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  View experience
                </Link>
              </div>
            </div>
          </div>
        </article>
      ) : null}

      {/* Upcoming Grid or Honest Empty State */}
      {!errorMessage && !schemaMissing && filtered.length === 0 ? (
        <Surface className="p-8 sm:p-10 text-center space-y-3">
          <p className="font-display text-xl font-medium text-ink">
            No upcoming experiences match your selection yet
          </p>
          <p className="mx-auto max-w-md text-sm text-ink-secondary">
            When hosts publish workshops, tastings, creative sessions, or
            community gatherings on WIP, they will appear here automatically.
          </p>
        </Surface>
      ) : remaining.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {remaining.map((exp) => {
            const spotsLeft = computeRemainingSpots(exp.capacity, exp.confirmedCount);
            return (
              <article
                key={exp.id}
                className="flex flex-col justify-between overflow-hidden rounded-[14px] border border-rule bg-surface shadow-[0_2px_10px_rgba(38,27,19,0.03)] transition-all hover:border-rule-strong"
              >
                <div>
                  {exp.coverUrl ? (
                    <Link href={`/experiences/${exp.slug}`} className="block">
                      <Image
                        src={exp.coverUrl}
                        alt={exp.title}
                        width={800}
                        height={450}
                        unoptimized
                        className="aspect-[16/9] w-full border-b border-rule object-cover"
                      />
                    </Link>
                  ) : null}

                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="outline">
                        {EXPERIENCE_CATEGORY_LABELS[exp.category]}
                      </Badge>
                      <span className="font-mono text-[11px] text-ink-secondary">
                        {EXPERIENCE_FORMAT_LABELS[exp.format]}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-medium text-ink">
                      <Link
                        href={`/experiences/${exp.slug}`}
                        className="hover:text-accent"
                      >
                        {exp.title}
                      </Link>
                    </h3>

                    <p className="text-xs font-medium text-ink-secondary">
                      Hosted by {exp.host.name}
                    </p>

                    <p className="text-sm leading-relaxed text-ink-secondary line-clamp-2">
                      {exp.description}
                    </p>
                  </div>
                </div>

                <div className="border-t border-rule bg-surface-muted/45 px-5 py-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays aria-hidden="true" className="size-3.5 text-accent" />
                      <span>{formatSchedule(exp.startsAt, exp.timezone)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Users aria-hidden="true" className="size-3.5" />
                      <span>{spotsLeft} spots</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">
                      {exp.pricingKind === "free"
                        ? EXPERIENCE_PRICING_LABELS.free
                        : exp.priceDisplay || EXPERIENCE_PRICING_LABELS.host_managed}
                    </span>
                    <Link
                      href={`/experiences/${exp.slug}`}
                      className="font-semibold text-accent hover:underline"
                    >
                      Details →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
