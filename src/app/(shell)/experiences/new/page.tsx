import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getHostedExperiencesForCurrentUser } from "@/modules/experiences/queries";
import { ExperienceForm } from "@/components/domain/ExperienceForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buttonClasses, StatusNotice, Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "Host an Experience",
  description: "Create and publish a curated experience or workshop on WIP.",
};

async function NewExperienceContent() {
  const hosted = await getHostedExperiencesForCurrentUser();

  if (!hosted.authenticated) {
    return (
      <Surface className="p-8 space-y-4">
        <h1 className="font-display text-2xl font-medium text-ink">
          Sign in to host an experience
        </h1>
        <p className="text-sm text-ink-secondary">
          You need an authenticated WIP account to save drafts or publish experiences.
        </p>
        <Link
          href="/login?next=/experiences/new"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Sign in
        </Link>
      </Surface>
    );
  }

  if (!hosted.profileCompleted) {
    return (
      <Surface className="p-8 space-y-4">
        <h1 className="font-display text-2xl font-medium text-ink">
          Complete your WIP profile first
        </h1>
        <p className="text-sm text-ink-secondary">
          Every experience on WIP is hosted by a real person or organisation profile.
        </p>
        <Link
          href="/onboarding"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Complete profile
        </Link>
      </Surface>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <StatusNotice title="Session expired">
        Please sign in again to host an experience.
      </StatusNotice>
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
      </div>

      <div className="space-y-1">
        <h1 className="font-display text-3xl font-medium text-ink">
          Host an Experience
        </h1>
        <p className="text-sm text-ink-secondary">
          Save a rough draft anytime, or complete the schedule and joining details to publish.
        </p>
      </div>

      <ExperienceForm
        userId={user.id}
        eligibleOrganisations={hosted.eligibleOrganisations}
      />
    </div>
  );
}

export default function NewExperiencePage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading hosting form…
        </Surface>
      }
    >
      <NewExperienceContent />
    </Suspense>
  );
}
