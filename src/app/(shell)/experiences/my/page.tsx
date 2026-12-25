import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, Lock } from "lucide-react";
import { EXPERIENCE_CATEGORY_LABELS, EXPERIENCE_FORMAT_LABELS } from "@/lib/labels";
import { getMyExperiencesForCurrentUser } from "@/modules/experiences/queries";
import type { MyExperienceBookingItem } from "@/modules/experiences";
import { Badge, buttonClasses, StatusNotice, Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "My Experiences",
  description: "Upcoming, past, and cancelled WIP Experiences you have joined.",
};

function bookingStatusBadge(item: MyExperienceBookingItem): string {
  if (item.bookingStatus === "cancelled_by_host") {
    return item.experience.status === "cancelled"
      ? "Experience cancelled by host"
      : "Cancelled by host";
  }
  if (item.bookingStatus === "cancelled_by_participant") {
    return "Cancelled by you";
  }
  if (item.experience.status === "cancelled") {
    return "Experience cancelled by host";
  }
  if (item.bucket === "needs_attention") {
    return "Needs attention";
  }
  return item.bookingStatus === "confirmed" ? "Confirmed" : "Unavailable";
}

function ExperienceBookingSection({
  title,
  items,
  emptyText,
}: {
  readonly title: string;
  readonly items: readonly MyExperienceBookingItem[];
  readonly emptyText: string;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-medium text-ink">{title}</h2>
        <span className="font-mono text-xs text-ink-secondary">{items.length}</span>
      </div>

      {items.length === 0 ? (
        <Surface className="p-6 text-sm text-ink-secondary">{emptyText}</Surface>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Surface key={item.bookingId} className="p-5 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={item.bucket === "upcoming" ? "accent" : "outline"}>
                      {bookingStatusBadge(item)}
                    </Badge>
                    <Badge tone="outline">
                      {EXPERIENCE_CATEGORY_LABELS[item.experience.category]}
                    </Badge>
                    <span className="font-mono text-xs text-ink-secondary">
                      {EXPERIENCE_FORMAT_LABELS[item.experience.format]}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-medium text-ink">
                    {item.experience.slug ? (
                      <Link
                        href={`/experiences/${item.experience.slug}`}
                        className="hover:text-accent"
                      >
                        {item.experience.title}
                      </Link>
                    ) : (
                      item.experience.title
                    )}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                    <span>Hosted by {item.experience.host.name}</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays aria-hidden="true" className="size-3.5" />
                      {item.experience.startsAt
                        ? new Date(item.experience.startsAt).toLocaleString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: item.experience.timezone || "UTC",
                          })
                        : "Date unavailable"}
                    </span>
                  </div>
                </div>

                {item.experience.slug ? (
                  <Link
                    href={`/experiences/${item.experience.slug}`}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    View details
                  </Link>
                ) : null}
              </div>

              {item.privateAccess && item.bucket === "upcoming" ? (
                <div className="rounded-[10px] border border-positive/30 bg-positive-tint/30 p-3.5 text-xs space-y-1">
                  {item.privateAccess.venueAddress ? (
                    <p className="text-ink">
                      <span className="font-semibold">Venue: </span>
                      {item.privateAccess.venueAddress}
                    </p>
                  ) : null}
                  {item.privateAccess.onlineJoiningUrl ? (
                    <p className="text-ink break-all">
                      <span className="font-semibold">Joining link: </span>
                      <a
                        href={item.privateAccess.onlineJoiningUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent underline"
                      >
                        {item.privateAccess.onlineJoiningUrl}
                      </a>
                    </p>
                  ) : null}
                  {item.privateAccess.accessNotes ? (
                    <p className="text-ink-secondary">{item.privateAccess.accessNotes}</p>
                  ) : null}
                </div>
              ) : item.bucket === "upcoming" ? (
                <p className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                  <Lock aria-hidden="true" className="size-3.5" />
                  <span>Host has not added private joining details yet.</span>
                </p>
              ) : null}
            </Surface>
          ))}
        </div>
      )}
    </section>
  );
}

async function MyExperiencesContent() {
  const dataset = await getMyExperiencesForCurrentUser();

  if (!dataset.authenticated) {
    return (
      <Surface className="p-8 space-y-4">
        <h1 className="font-display text-2xl font-medium text-ink">
          Sign in to view My Experiences
        </h1>
        <p className="text-sm text-ink-secondary">
          See your upcoming reservations, private joining details, and past sessions.
        </p>
        <Link
          href="/login?next=/experiences/my"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Sign in
        </Link>
      </Surface>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/experiences"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>Back to Experiences</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/experiences/host"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Hosted by you
          </Link>
          <Link
            href="/experiences"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            Discover experiences
          </Link>
        </div>
      </div>

      <div className="space-y-1">
        <h1 className="font-display text-3xl font-medium text-ink">
          My Experiences
        </h1>
        <p className="text-sm text-ink-secondary">
          Sessions you have reserved, attended, or cancelled on WIP.
        </p>
      </div>

      {dataset.errorMessage ? (
        <StatusNotice title="Unable to load My Experiences">
          {dataset.errorMessage}
        </StatusNotice>
      ) : null}

      {dataset.schemaMissing ? (
        <StatusNotice title="WIP Experiences database setup pending">
          Apply the Experiences migrations to view your reservations.
        </StatusNotice>
      ) : null}

      {!dataset.errorMessage && !dataset.schemaMissing ? (
        <div className="space-y-8">
          <ExperienceBookingSection
            title="Upcoming"
            items={dataset.upcoming}
            emptyText="No upcoming reservations yet."
          />
          <ExperienceBookingSection
            title="Past"
            items={dataset.past}
            emptyText="No past experiences yet."
          />
          <ExperienceBookingSection
            title="Cancelled"
            items={dataset.cancelled}
            emptyText="No cancelled reservations."
          />
          {dataset.needsAttention.length > 0 ? (
            <ExperienceBookingSection
              title="Needs attention"
              items={dataset.needsAttention}
              emptyText=""
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function MyExperiencesPage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading My Experiences…
        </Surface>
      }
    >
      <MyExperiencesContent />
    </Suspense>
  );
}
