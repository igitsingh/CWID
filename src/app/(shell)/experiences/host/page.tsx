import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, Plus } from "lucide-react";
import { EXPERIENCE_CATEGORY_LABELS, EXPERIENCE_FORMAT_LABELS } from "@/lib/labels";
import { getHostedExperiencesForCurrentUser } from "@/modules/experiences/queries";
import { Badge, buttonClasses, StatusNotice, Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "Hosted Experiences",
  description: "Manage your draft, published, and past WIP Experiences.",
};

async function HostedExperiencesContent() {
  const dataset = await getHostedExperiencesForCurrentUser();

  if (!dataset.authenticated) {
    return (
      <Surface className="p-8 space-y-4">
        <h1 className="font-display text-2xl font-medium text-ink">
          Sign in to manage hosted experiences
        </h1>
        <Link
          href="/login?next=/experiences/host"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Sign in
        </Link>
      </Surface>
    );
  }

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
        <Link
          href="/experiences/new"
          className={buttonClasses({ variant: "primary", size: "sm" })}
        >
          <Plus aria-hidden="true" className="size-3.5" />
          <span>Host an experience</span>
        </Link>
      </div>

      <div className="space-y-1">
        <h1 className="font-display text-3xl font-medium text-ink">
          Hosted Experiences
        </h1>
        <p className="text-sm text-ink-secondary">
          Drafts, published sessions, and participant rosters you manage.
        </p>
      </div>

      {dataset.errorMessage ? (
        <StatusNotice title="Unable to load hosted experiences">
          {dataset.errorMessage}
        </StatusNotice>
      ) : null}

      {dataset.schemaMissing ? (
        <StatusNotice title="WIP Experiences database setup pending">
          Apply the Experiences migrations to manage hosted sessions.
        </StatusNotice>
      ) : null}

      {!dataset.errorMessage && !dataset.schemaMissing && dataset.experiences.length === 0 ? (
        <Surface className="p-8 text-center space-y-3">
          <p className="font-display text-xl font-medium text-ink">
            You haven&apos;t created any experiences yet
          </p>
          <p className="mx-auto max-w-md text-sm text-ink-secondary">
            Start with a draft or publish a workshop, tasting, or creative gathering.
          </p>
          <div>
            <Link
              href="/experiences/new"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              Create your first experience
            </Link>
          </div>
        </Surface>
      ) : (
        <div className="space-y-3">
          {dataset.experiences.map((exp) => (
            <Surface
              key={exp.id}
              className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={exp.status === "published" ? "accent" : "outline"}>
                    {exp.status}
                  </Badge>
                  <Badge tone="outline">
                    {EXPERIENCE_CATEGORY_LABELS[exp.category]}
                  </Badge>
                  <span className="font-mono text-xs text-ink-secondary">
                    {EXPERIENCE_FORMAT_LABELS[exp.format]}
                  </span>
                </div>
                <h2 className="font-display text-xl font-medium text-ink">
                  {exp.title}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                  <span>Hosted by {exp.host.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays aria-hidden="true" className="size-3.5" />
                    {exp.startsAt
                      ? new Date(exp.startsAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Date TBD"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/experiences/${exp.slug}`}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  View
                </Link>
                <Link
                  href={`/experiences/${exp.slug}/edit`}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  Edit &amp; Manage
                </Link>
              </div>
            </Surface>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HostedExperiencesPage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading hosted experiences…
        </Surface>
      }
    >
      <HostedExperiencesContent />
    </Suspense>
  );
}
