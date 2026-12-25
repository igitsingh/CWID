import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  EXPERIENCE_CATEGORY_LABELS,
  EXPERIENCE_FORMAT_LABELS,
} from "@/lib/labels";
import {
  computeRemainingSpots,
  type ExperienceDetailDataset,
} from "@/modules/experiences";
import { Badge, buttonClasses, Surface } from "@/components/ui";
import { ExperienceParticipationCard } from "@/components/domain/ExperienceParticipationCard";
import { ExperienceReportControl } from "@/components/domain/ExperienceReportControl";

function formatFullSchedule(iso: string | null, timezone: string): string {
  if (!iso) return "Date & time TBD";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return date.toLocaleString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timezone || "UTC",
    });
  } catch {
    return date.toUTCString();
  }
}

export function ExperienceDetailView({
  dataset,
}: {
  readonly dataset: ExperienceDetailDataset;
}) {
  const { experience, privateAccess, isHost, isPast, viewerBookingId, viewerBookingStatus } = dataset;
  const spotsLeft = computeRemainingSpots(
    experience.capacity,
    experience.confirmedCount,
  );
  const hostHref = experience.host.slugOrHandle
    ? experience.host.kind === "organisation"
      ? `/organisations/${experience.host.slugOrHandle}`
      : `/people/${experience.host.slugOrHandle}`
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/experiences"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>Back to Experiences</span>
        </Link>
        {isHost ? (
          <Link
            href={`/experiences/${experience.slug}/edit`}
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            Edit &amp; Manage
          </Link>
        ) : null}
      </div>

      <article className="overflow-hidden rounded-[20px] border border-rule bg-surface shadow-[0_6px_24px_rgba(38,27,19,0.04)]">
        {experience.coverUrl ? (
          <Image
            src={experience.coverUrl}
            alt={experience.title}
            width={1400}
            height={680}
            unoptimized
            className="aspect-[21/9] w-full border-b border-rule object-cover"
          />
        ) : null}

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
          {/* Main Editorial Description */}
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">
                  {EXPERIENCE_CATEGORY_LABELS[experience.category]}
                </Badge>
                <Badge tone="outline">
                  {EXPERIENCE_FORMAT_LABELS[experience.format]}
                </Badge>
                {experience.status !== "published" ? (
                  <Badge tone="editorial">{experience.status}</Badge>
                ) : null}
              </div>

              <h1 className="type-display text-ink">{experience.title}</h1>
            </div>

            <div className="space-y-2">
              <h2 className="type-h3 text-ink">About this experience</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary sm:text-base">
                {experience.description}
              </p>
            </div>

            {experience.requirements ? (
              <div className="space-y-2 border-t border-rule pt-5">
                <h2 className="type-h3 text-ink">Participation requirements</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {experience.requirements}
                </p>
              </div>
            ) : null}

            {experience.cancellationPolicy ? (
              <div className="space-y-2 border-t border-rule pt-5">
                <h2 className="type-h3 text-ink">Cancellation &amp; changes</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {experience.cancellationPolicy}
                </p>
              </div>
            ) : null}

            {/* Strictly Gated Private Access Details */}
            {privateAccess ? (
              <Surface className="border-positive/35 bg-positive-tint/35 p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-positive">
                  <ShieldCheck aria-hidden="true" className="size-4" />
                  <span>
                    {isHost
                      ? "Host Access Details"
                      : "Confirmed Participant Access Details"}
                  </span>
                </div>
                {privateAccess.venueAddress ? (
                  <p className="text-sm text-ink">
                    <span className="font-semibold">Venue address: </span>
                    {privateAccess.venueAddress}
                  </p>
                ) : null}
                {privateAccess.onlineJoiningUrl ? (
                  <p className="text-sm text-ink break-all">
                    <span className="font-semibold">Joining link: </span>
                    <a
                      href={privateAccess.onlineJoiningUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent underline"
                    >
                      {privateAccess.onlineJoiningUrl}
                    </a>
                  </p>
                ) : null}
                {privateAccess.accessNotes ? (
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {privateAccess.accessNotes}
                  </p>
                ) : null}
              </Surface>
            ) : (
              <Surface className="p-4 flex items-start gap-3 text-xs text-ink-secondary">
                <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
                <p>
                  Exact venue address and online joining links are visible only to
                  the host and confirmed participants.
                </p>
              </Surface>
            )}
          </div>

          {/* Right Schedule & Host Sidebar */}
          <aside className="space-y-4 lg:col-span-4">
            <Surface className="p-5 space-y-4">
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <CalendarDays
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-accent"
                  />
                  <div>
                    <p className="font-semibold text-ink">
                      {formatFullSchedule(experience.startsAt, experience.timezone)}
                    </p>
                    <p className="font-mono text-xs text-ink-secondary">
                      {experience.timezone}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Clock
                    aria-hidden="true"
                    className="size-4 shrink-0 text-ink-secondary"
                  />
                  <span className="text-ink-secondary">
                    {experience.durationMinutes} minutes
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-ink-secondary"
                  />
                  <div className="text-ink-secondary">
                    <p className="font-medium text-ink">
                      {EXPERIENCE_FORMAT_LABELS[experience.format]}
                    </p>
                    {experience.cityLabel || experience.publicLocationSummary ? (
                      <p className="text-xs">
                        {experience.publicLocationSummary || experience.cityLabel}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Users
                    aria-hidden="true"
                    className="size-4 shrink-0 text-ink-secondary"
                  />
                  <span className="text-ink-secondary">
                    {spotsLeft} of {experience.capacity} spots available
                  </span>
                </div>
              </div>

              <ExperienceParticipationCard
                experienceId={experience.id}
                slug={experience.slug}
                status={experience.status}
                isPast={isPast}
                spotsLeft={spotsLeft}
                pricingKind={experience.pricingKind}
                priceDisplay={experience.priceDisplay}
                isHost={isHost}
                viewerBookingId={viewerBookingId}
                viewerBookingStatus={viewerBookingStatus}
              />
            </Surface>

            <Surface className="p-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Hosted by
              </p>
              {hostHref ? (
                <Link
                  href={hostHref}
                  className="block font-display text-lg font-medium text-ink hover:text-accent"
                >
                  {experience.host.name}
                </Link>
              ) : (
                <p className="font-display text-lg font-medium text-ink">
                  {experience.host.name}
                </p>
              )}
              <p className="text-xs text-ink-secondary">
                {experience.host.subtitle}
              </p>
            </Surface>

            {!isHost ? (
              <ExperienceReportControl experienceId={experience.id} />
            ) : null}
          </aside>
        </div>
      </article>
    </div>
  );
}
