import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getExperienceBySlug,
  getExperienceParticipantsForHost,
  getHostedExperiencesForCurrentUser,
} from "@/modules/experiences/queries";
import { ExperienceForm } from "@/components/domain/ExperienceForm";
import { ExperienceHostPanel } from "@/components/domain/ExperienceHostPanel";
import { Badge, buttonClasses, Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "Manage Experience",
  description: "Edit experience details, private access info, and participants.",
};

async function EditExperienceContent({ slug }: { readonly slug: string }) {
  const dataset = await getExperienceBySlug(slug);
  if (!dataset || !dataset.isHost) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    notFound();
  }

  const [hosted, participantsRes, rawExpRes] = await Promise.all([
    getHostedExperiencesForCurrentUser(),
    getExperienceParticipantsForHost(dataset.experience.id),
    supabase
      .from("experiences")
      .select("cover_storage_path")
      .eq("id", dataset.experience.id)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/experiences/host"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>Back to Hosted Experiences</span>
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone={dataset.experience.status === "published" ? "accent" : "outline"}>
            {dataset.experience.status}
          </Badge>
          <Link
            href={`/experiences/${dataset.experience.slug}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            View public page
          </Link>
        </div>
      </div>

      <div className="space-y-1">
        <h1 className="font-display text-3xl font-medium text-ink">
          Edit &amp; Manage Experience
        </h1>
        <p className="text-sm text-ink-secondary">
          {dataset.experience.title}
        </p>
      </div>

      <ExperienceForm
        userId={user.id}
        eligibleOrganisations={hosted.eligibleOrganisations}
        initialExperience={dataset.experience}
        initialPrivateAccess={dataset.privateAccess}
        initialCoverStoragePath={rawExpRes.data?.cover_storage_path ?? ""}
      />

      <ExperienceHostPanel
        experienceId={dataset.experience.id}
        slug={dataset.experience.slug}
        status={dataset.experience.status}
        participants={participantsRes.participants}
        participantsError={participantsRes.errorMessage}
      />
    </div>
  );
}

export default async function EditExperiencePage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading experience manager…
        </Surface>
      }
    >
      <EditExperienceContent slug={slug} />
    </Suspense>
  );
}
